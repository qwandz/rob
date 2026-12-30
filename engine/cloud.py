"""Deploy from the repo root with python -m modal deploy -m engine.cloud."""
import modal

app = modal.App("folio")
jobs = modal.Dict.from_name("folio-status", create_if_missing=True)
disk = modal.Volume.from_name("folio-projects", create_if_missing=True)
weights = modal.Volume.from_name("folio-weights", create_if_missing=True)
base = modal.Image.debian_slim(python_version="3.11").pip_install(
    "fastapi>=0.115,<1", "pydantic>=2,<3", "python-multipart", "pillow", "httpx")
gpu = (base.apt_install("ffmpeg", "curl", "zstd", "libgl1", "libglib2.0-0")
       .run_commands("curl -fsSL https://ollama.com/install.sh -o /tmp/install.sh && sh /tmp/install.sh")
       .pip_install("torch", "torchvision", "torchaudio")
       .pip_install_from_requirements("engine/requirements.txt")
       .env({"HF_HOME":"/weights/hf", "OLLAMA_MODELS":"/weights/ollama",
             "FOLIO_DATA":"/films", "OLLAMA_HOST":"127.0.0.1:11434"})
       .add_local_python_source("engine"))


@app.function(image=gpu, gpu="A100-80GB", memory=98304, cpu=4, timeout=1800,
              max_containers=1, scaledown_window=2, retries=0,
              volumes={"/films":disk, "/weights":weights})
def render(job: str, idea: str, count: int, reference: bytes):
    import json
    import subprocess
    import time
    import httpx
    from engine import server
    folder = server.ROOT / job
    process = None

    def report(message, state="running"):
        jobs[job] = dict(message=message, state=state)

    try:
        disk.reload()
        folder.mkdir(exist_ok=True)
        sheet = folder / "cast.png"
        if idea:
            (folder / "input.json").write_text(json.dumps(dict(idea=idea, count=count)))
            if reference:
                sheet.write_bytes(reference)
            disk.commit()
        script_file = folder / "script.json"
        if not script_file.exists():
            report("Preparing story model")
            process = subprocess.Popen(["ollama", "serve"])
            for _ in range(60):
                try:
                    if httpx.get("http://127.0.0.1:11434/").is_success:
                        break
                except httpx.TransportError:
                    pass
                time.sleep(1)
            subprocess.run(["ollama", "pull", "qwen3-vl:8b"], check=True, timeout=420)
            report("Writing screenplay")
            spec = json.loads((folder / "input.json").read_text())
            script = server.plan(**spec, ref=sheet)
            script_file.write_text(script.model_dump_json())
            process.terminate()
            process.wait(timeout=20)
            disk.commit()
        script = server.Script.model_validate_json(script_file.read_text())
        report("Loading animation models")
        server.generate(folder, script, report)
        report("Checking film")
        server.join(folder, len(script.shots))
        disk.commit()
        report("Film ready", "done")
    except Exception:
        report("Render stopped. Check the Folio logs in Modal.", "failed")
        raise
    finally:
        if process and process.poll() is None:
            process.kill()
        disk.commit()
        weights.commit()


@app.function(image=base.add_local_python_source("engine"), timeout=240,
              secrets=[modal.Secret.from_name("folio-access")], max_containers=1,
              scaledown_window=5)
@modal.asgi_app(label="folio")
def gateway():
    import os
    import uuid
    from fastapi import FastAPI, Depends, HTTPException, UploadFile, Form
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import StreamingResponse
    from engine import server
    api = FastAPI(dependencies=[Depends(server.authorize)], docs_url=None, redoc_url=None, openapi_url=None)
    api.add_middleware(CORSMiddleware, allow_origins=["https://rob-theta-one.vercel.app",
                       "http://localhost:3000"], allow_methods=["POST","GET"],
                       allow_headers=["Authorization","Content-Type"])

    def lookup(job):
        info = jobs.get(job)
        if not info:
            raise HTTPException(404, "Unknown film")
        if info["state"] == "running":
            call_id = jobs.get("call:" + job)
            if call_id:
                try:
                    modal.FunctionCall.from_id(call_id).get(timeout=0)
                except modal.exception.FunctionTimeoutError:
                    info = dict(state="failed", message="GPU time limit reached")
                    jobs[job] = info
                except TimeoutError:
                    pass
                except Exception:
                    info = dict(state="failed", message="Worker stopped or timed out")
                    jobs[job] = info
        return info

    def submit(job, idea="", count=0, reference=b""):
        if os.getenv("FOLIO_ENABLE") != "1":
            raise HTTPException(403, "Rendering locked. Verify your Modal spending limit first.")
        active = jobs.get("active")
        if active and lookup(active)["state"] == "running":
            raise HTTPException(409, "One film is already running")
        jobs[job] = dict(state="running", message="Waiting for GPU")
        try:
            call = render.spawn(job, idea, count, reference)
            jobs["call:" + job] = call.object_id
            jobs["active"] = job
        except Exception:
            jobs[job] = dict(state="failed", message="Could not schedule GPU")
            raise
        return {"id":job}

    @api.get("/health")
    def health():
        return {"enabled":os.getenv("FOLIO_ENABLE") == "1"}

    @api.post("/films")
    def create(idea: str = Form(min_length=1, max_length=5000), count: int = Form(ge=1, le=9),
               image: UploadFile | None = None):
        import io
        from PIL import Image, ImageOps
        buf = io.BytesIO()
        if image:
            try:
                if image.size and image.size > 12000000:
                    raise ValueError()
                pic = Image.open(image.file, formats=["PNG","JPEG","WEBP"])
                if pic.width * pic.height > 16000000:
                    raise ValueError()
                pic = ImageOps.exif_transpose(pic).convert("RGB")
                pic.thumbnail((1536,1536))
                pic.save(buf, "PNG")
            except (ValueError, OSError, Image.DecompressionBombError):
                raise HTTPException(422, "Choose a smaller JPEG, WebP or PNG")
        return submit(uuid.uuid4().hex, idea, count, buf.getvalue())

    @api.get("/films/{job}")
    def status(job: uuid.UUID):
        return lookup(job.hex)

    @api.post("/films/{job}/resume")
    def resume(job: uuid.UUID):
        if lookup(job.hex)["state"] != "failed":
            raise HTTPException(409, "Only stopped films can be resumed")
        return submit(job.hex)

    @api.get("/films/{job}/video")
    def video(job: uuid.UUID):
        if lookup(job.hex)["state"] != "done":
            raise HTTPException(409, "Still rendering")
        return StreamingResponse(disk.read_file(job.hex + "/film.mp4"), media_type="video/mp4")
    return api
