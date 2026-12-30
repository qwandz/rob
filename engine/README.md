# Folio GPU worker · experimental

This is a private single-user renderer. The web app and Vercel do not supply compute. A phone or Chromebook can control a separate NVIDIA machine. GPU inference has not been validated yet. Test five seconds first. CPU offload still requires a high-memory machine, substantial disk space for weights and temporary files, and a CUDA GPU supporting bfloat16. Confirm model access, terms and hosting charges before downloading anything.

## On the GPU host

Install Python 3.11 or 3.12, FFmpeg with libx264, Ollama and a matching NVIDIA driver. Clone this repository. In the repository root run:

```sh
python3 -m venv .venv
. .venv/bin/activate
# Install CUDA PyTorch, torchvision and torchaudio using the command for your driver at pytorch.org
python -c 'import torch; assert torch.cuda.is_available() and torch.cuda.is_bf16_supported()'
pip install -r engine/requirements.txt
ollama pull qwen3-vl:8b
python -m unittest engine.test_worker
export FOLIO_TOKEN="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
echo "$FOLIO_TOKEN"
uvicorn engine.server:app --host 127.0.0.1 --port 8090 --workers 1
```

Keep the printed secret private and store it securely for restarts. Keep Ollama running on localhost. First generation downloads Qwen/Qwen-Image (if no sheet), Qwen/Qwen-Image-Edit and Lightricks/LTX-2 from Hugging Face. Configure HF_TOKEN on the worker if needed. FOLIO_PLANNER and FOLIO_VIDEO override the planner and video checkpoint. Checkpoints must match the respective pipelines.

## On your phone

Use a trusted HTTPS reverse proxy to port 8090 with an upload limit of 13 MB and rate limiting. Keep the worker and Ollama ports private. Set FOLIO_ORIGINS before starting for a different frontend origin. Default origins are https://rob-theta-one.vercel.app and http://localhost:3000.

Open /generate, enter the HTTPS origin and worker token, describe a story and optionally upload a character reference you can use. The browser saves only the worker origin and latest job ID for this feature. Reenter the token after refreshing. Check last film retrieves progress and the result. Resume reuses completed scene images and clips after a failure or server restart. The server retains all project material under productions/<job> until you remove it. Stop monitoring does not stop inference.

The worker stages stills using the shared cast, then generates five-second audiovisual clips and assembles them with FFmpeg. Output is upscaled from 576×1024 to 720×1280. Voice and identity can drift. Music is excluded. No Pollo calls. The automated test substitutes generated colour clips for model output, runs the actual HTTP handlers, normalization, assembly and decode, and checks runtime and resumption.
