"""Single operator, single process. Keep behind HTTPS or on loopback."""
import gc
import hmac
import json
import os
import subprocess
import threading
import traceback
import uuid
from pathlib import Path

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

ROOT = Path(os.getenv("FOLIO_DATA", "productions"))
LOCK = threading.Lock()
STYLE = "Original cinematic stylized 3D family cartoon, dimensional materials, expressive eyes, soft global illumination, vivid colors. No typography or subtitles. "


class Scene(BaseModel):
    frame: str = Field(min_length=5, max_length=1500)
    action: str = Field(min_length=5, max_length=1500)
    voice: str = Field(max_length=250)
    effects: str = Field(max_length=300)


class Script(BaseModel):
    cast: str = Field(min_length=5, max_length=2000)
    shots: list[Scene] = Field(min_length=1, max_length=9)


def authorize(authorization: str = Header(default="")):
    key = os.environ.get("FOLIO_TOKEN", "")
    if len(key) < 32 or not hmac.compare_digest(authorization.encode(), ("Bearer " + key).encode()):
        raise HTTPException(401, "Check worker token")


app = FastAPI(dependencies=[Depends(authorize)], docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(CORSMiddleware, allow_origins=os.getenv(
    "FOLIO_ORIGINS", "https://rob-theta-one.vercel.app,http://localhost:3000").split(","),
    allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])


def plan(idea, count, ref):
    import base64
    prompt = f"""Write an original {count}-shot vertical cartoon. Each shot lasts five seconds.
    Preserve requested events and any attached character designs. Give each character a fixed
    appearance, wardrobe and voice in cast. Frame describes an opening picture with location,
    blocking and facial acting. Action describes physical motion, camera, reaction and end pose.
    Voice specifies one speaker, tone and quoted line under eight words or silence.
    Effects describes timed ambience and sound effects, no music. Maintain prop ownership.
    Start with a visible problem. End on a visual payoff. No text overlays. Brief: {idea}"""
    payload = dict(model=os.getenv("FOLIO_PLANNER", "qwen3-vl:8b"), prompt=prompt,
                   stream=False, keep_alive=0, format=Script.model_json_schema())
    if ref.exists():
        payload["images"] = [base64.b64encode(ref.read_bytes()).decode()]
    reply = httpx.post("http://127.0.0.1:11434/api/generate", json=payload, timeout=600)
    reply.raise_for_status()
    script = Script.model_validate_json(reply.json()["response"])
    if len(script.shots) != count:
        raise ValueError("Planner returned the wrong scene count. Retry planning.")
    return script


def model(cls, name):
    import torch
    pipe = cls.from_pretrained(name, torch_dtype=torch.bfloat16)
    pipe.enable_model_cpu_offload()
    return pipe


def generate(folder, script, report):
    import torch
    from diffusers import QwenImagePipeline, QwenImageEditPipeline, LTX2ImageToVideoPipeline
    from diffusers.utils import encode_video
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA GPU required")
    ref = folder / "cast.png"
    if not ref.exists():
        report("Designing cast")
        pipe = model(QwenImagePipeline, "Qwen/Qwen-Image")
        sheet = pipe(prompt=STYLE + "Full body cast lineup, neutral background. " + script.cast,
                     width=1024, height=1024, negative_prompt="text, labels").images[0]
        sheet.save(folder / "tmp.png")
        (folder / "tmp.png").replace(ref)
        del pipe
        gc.collect()
        torch.cuda.empty_cache()

    def missing(ext):
        for i, scene in enumerate(script.shots):
            path = folder / f"{i}.{ext}"
            if not path.exists():
                yield i, scene, path

    if any(missing("png")):
        pipe = model(QwenImageEditPipeline, "Qwen/Qwen-Image-Edit")
        sheet = Image.open(ref).convert("RGB")
        for i, scene, path in missing("png"):
            report(f"Staging scene {i+1}")
            image = pipe(image=sheet, width=576, height=1024, negative_prompt="collage, text",
                         prompt=STYLE + "Keep the reference identities. Replace the backdrop and pose. "
                         + scene.frame).images[0]
            ImageOps.fit(image, (576, 1024)).save(folder / "tmp.png")
            (folder / "tmp.png").replace(path)
        del pipe
        gc.collect()
        torch.cuda.empty_cache()

    if any(missing("mp4")):
        pipe = model(LTX2ImageToVideoPipeline, os.getenv("FOLIO_VIDEO", "Lightricks/LTX-2"))
        pipe.vae.enable_tiling()
        for i, scene, path in missing("mp4"):
            report(f"Animating scene {i+1} of {len(script.shots)}")
            prompt = " ".join([STYLE, scene.frame, scene.action, scene.voice, scene.effects,
                               "No music.", script.cast])
            frames, audio = pipe(image=Image.open(folder / f"{i}.png").convert("RGB"),
                                 prompt=prompt, width=576, height=1024, frame_rate=24,
                                 num_frames=121, output_type="np", return_dict=False)
            encode_video(frames[0], fps=24, audio=audio[0].float().cpu(),
                         audio_sample_rate=pipe.vocoder.config.output_sampling_rate,
                         output_path=str(folder / "raw.mp4"))
            normalize(folder / "raw.mp4", path)


def ff(*args):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args], check=True)


def normalize(src, dest):
    tmp = dest.with_suffix(".tmp.mp4")
    ff("-i", src, "-map", "0:v:0", "-map", "0:a:0", "-t", "5",
       "-vf", "fps=24,scale=720:1280:flags=lanczos,setsar=1", "-c:v", "libx264",
       "-pix_fmt", "yuv420p", "-crf", "17", "-af", "apad", "-ar", "48000",
       "-ac", "2", "-c:a", "aac", tmp)
    tmp.replace(dest)


def join(folder, count):
    listing = folder / "clips.txt"
    listing.write_text("".join(f"file '{i}.mp4'\n" for i in range(count)))
    tmp = folder / "assembly.mp4"
    ff("-f", "concat", "-i", listing, "-c", "copy", "-movflags", "+faststart", tmp)
    ff("-xerror", "-i", tmp, "-f", "null", "-")
    tmp.replace(folder / "film.mp4")


def run(folder):
    def report(message, state="running"):
        temp = folder / "status.tmp"
        temp.write_text(json.dumps(dict(state=state, message=message)))
        temp.replace(folder / "status.json")
    try:
        report("Writing screenplay")
        file = folder / "script.json"
        if not file.exists():
            info = json.loads((folder / "input.json").read_text())
            script = plan(**info, ref=folder / "cast.png")
            file.write_text(script.model_dump_json())
        script = Script.model_validate_json(file.read_text())
        generate(folder, script, report)
        report("Checking assembled video")
        join(folder, len(script.shots))
        report("Film ready", "done")
    except Exception as exc:
        traceback.print_exc()
        report(f"{type(exc).__name__} during {json.loads((folder/'status.json').read_text())['message']}. Check worker logs.", "failed")
    finally:
        LOCK.release()


def start(folder):
    if not LOCK.acquire(blocking=False):
        raise HTTPException(409, "Worker busy")
    threading.Thread(target=run, args=(folder,), daemon=True).start()
    return {"id": folder.name}


@app.post("/films")
async def create(idea: str = Form(min_length=1, max_length=5000),
                 count: int = Form(ge=1, le=9), image: UploadFile | None = None):
    folder = ROOT / uuid.uuid4().hex
    folder.mkdir(parents=True)
    if image:
        try:
            if image.size and image.size > 12_000_000:
                raise ValueError()
            pic = Image.open(image.file, formats=["PNG", "JPEG", "WEBP"])
            if pic.width * pic.height > 16000000:
                raise ValueError()
            pic = ImageOps.exif_transpose(pic).convert("RGB")
            pic.thumbnail((1536,1536))
            pic.save(folder / "cast.png")
        except (OSError, ValueError, Image.DecompressionBombError):
            raise HTTPException(422, "Use a smaller PNG, JPEG or WebP")
    (folder / "input.json").write_text(json.dumps(dict(idea=idea, count=count)))
    return start(folder)


def find(job):
    folder = ROOT / job.hex
    if not folder.is_dir():
        raise HTTPException(404, "Film not found")
    return folder


@app.post("/films/{job}/resume")
def resume(job: uuid.UUID):
    return start(find(job))


@app.get("/films/{job}")
def status(job: uuid.UUID):
    folder = find(job)
    file = folder / "status.json"
    result = json.loads(file.read_text()) if file.exists() else dict(state="running", message="Starting")
    if result["state"] == "running" and not LOCK.locked():
        result.update(state="failed", message="Worker interrupted")
    return result


@app.get("/films/{job}/video")
def video(job: uuid.UUID):
    folder = find(job)
    if status(job)["state"] != "done":
        raise HTTPException(409, "Still rendering")
    return FileResponse(folder / "film.mp4", media_type="video/mp4")
