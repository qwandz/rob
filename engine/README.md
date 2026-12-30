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

## Modal alternative

Use the Modal CLI (tested locally with 1.7.1) from the repository root. Confirm the current workspace and main environment. Set the workspace spend limit to zero and verify available compute credits in Usage & Billing before enabling any renders.

1. Run `python -m engine.pair YOUR-WORKSPACE-SLUG` once. This creates a private pairing volume and a locked gateway secret. Keep folio.json private. It grants access to this studio worker only.
2. Run `python -m modal deploy -m engine.cloud`. Check that the resulting gateway URL matches the origin in the connection file.
3. Download folio.json from the folio-pairing volume and select it at /generate on a trusted device. Disconnect clears the local key. To revoke a copied file, rotate the worker secret and redeploy.
4. Once the billing limits are verified, set FOLIO_ENABLE to 1 in folio-access while preserving FOLIO_TOKEN. Redeploy. Start with five seconds. Each render can request one A100-80GB for up to 30 minutes, plus startup, storage and CPU usage. The container can scale down after two seconds idle. This is not a spending guarantee. Watch the first run. No GPU is requested for status polling.

The API uses a Modal Dict for job state. Project and weight volumes survive restarts. Delete unwanted data from Modal when finished. To suspend GPU submissions, restore FOLIO_ENABLE to 0 and redeploy. Stop existing jobs separately.
