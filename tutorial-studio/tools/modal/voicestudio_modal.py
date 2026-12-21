"""
VoiceStudio (debpalash/VoiceStudio, aka OmniVoice Studio) on Modal.

Runs the official server image on an L4 GPU. Starts when you open the URL or
call the API, and shuts down after SCALEDOWN seconds with no requests.

  Web UI : https://<your-url>/#api_key=<key>   (or open the URL and paste the key)
  API    : Authorization: Bearer <key>
  MCP    : https://<your-url>/mcp/

One-time setup:
  python -m modal secret create voicestudio OMNIVOICE_API_KEY=<long random key>
Deploy:
  python -m modal deploy voicestudio_modal.py
  (the first deploy after adding IndexTTS 2.5 builds for ~15-30 min: source, venv and weights)
Then pick "IndexTTS 2.5" in the Model Catalogue, or POST /engines/select.
"""

import os
import subprocess

import modal

IMAGE = "ghcr.io/debpalash/voicestudio:stable"   # NVIDIA CUDA x86-64 image
GPU = "L4"                 # 24 GB. "T4" is cheaper; the default engine needs ~2.5 GB
SCALEDOWN = 600            # seconds idle before the GPU shuts down (10 min)
PUBLIC_URL = "https://v-anojan1991--voicestudio-studio.us-east.modal.run"

DATA = "/app/omnivoice_data"
data_vol = modal.Volume.from_name("voicestudio-data", create_if_missing=True)

env = {
    # same settings the official Dockerfile uses
    "PYTHONUNBUFFERED": "1",
    "PYTHONDONTWRITEBYTECODE": "1",
    "PYTHONPATH": "/app/backend",
    "HF_HOME": f"{DATA}/huggingface",
    "OMNIVOICE_DATA_DIR": DATA,
    "OMNIVOICE_SERVER_MODE": "1",
    "OMNIVOICE_BIND_HOST": "0.0.0.0",
    # our additions
    "OMNIVOICE_ANALYTICS_DISABLED": "1",
    "OMNIVOICE_GENERATE_TIMEOUT_S": "900",   # first generate also downloads ~2.3 GB of weights
}
if PUBLIC_URL:
    url = PUBLIC_URL.rstrip("/")
    env.update({
        "OMNIVOICE_PUBLIC_API_BASE": url,
        "OMNIVOICE_ALLOWED_ORIGINS": url,
        "OMNIVOICE_ALLOWED_HOSTS": url.split("://", 1)[-1],
    })

# IndexTTS 2.5 (expressive cloning with graded emotion), installed the way VoiceStudio's
# docs/engines/indextts.md "Manual install" says (IndexTTS 2.5 now lives on the main branch): its own checkout + Python 3.11 venv, never
# VoiceStudio's root environment. Baked into the image (source, venv and ~6 GB of weights) because
# the in-app one-click install is refused remotely and a Modal container's disk resets on shutdown.
INDEXTTS_DIR = "/opt/index-tts"
env["OMNIVOICE_INDEXTTS_DIR"] = INDEXTTS_DIR

image = (
    modal.Image.from_registry(IMAGE)
    .entrypoint([])
    .run_commands(
        "command -v git || (apt-get update && apt-get install -y --no-install-recommends git git-lfs ca-certificates)",
        "python3 -m pip install -q uv || python3 -m pip install -q --break-system-packages uv",
        f"git clone --depth 1 https://github.com/index-tts/index-tts.git {INDEXTTS_DIR}",
        f"cd {INDEXTTS_DIR} && python3 -m uv venv .venv --python 3.11",
        f"cd {INDEXTTS_DIR} && python3 -m uv pip install --python .venv/bin/python -e . 'huggingface_hub[cli]'",
        # the base image sets HF_HOME inside DATA; download through a temp cache instead, then leave
        # DATA empty, or Modal refuses to mount the volume there ("cannot mount volume on non-empty path")
        f"cd {INDEXTTS_DIR} && HF_HOME=/tmp/hf-build .venv/bin/hf download IndexTeam/IndexTTS-2.5 --local-dir=checkpoints",
        f"rm -rf /tmp/hf-build {DATA} && mkdir -p {DATA}",
    )
    .env(env)
)

app = modal.App("voicestudio")


@app.function(
    image=image,
    gpu=GPU,
    volumes={DATA: data_vol},
    secrets=[modal.Secret.from_name("voicestudio")],   # holds OMNIVOICE_API_KEY
    scaledown_window=SCALEDOWN,
    max_containers=1,        # one GPU, one writer for the project database
    timeout=3600,            # long jobs (audiobooks, dubbing) may run up to 1 h per request
)
@modal.concurrent(max_inputs=100)   # the UI makes many small requests at once
@modal.web_server(port=3900, startup_timeout=900)
def studio():
    key = os.environ.get("OMNIVOICE_API_KEY", "").strip()
    if len(key) < 20:
        raise RuntimeError(
            "Set a strong key first: python -m modal secret create voicestudio "
            "OMNIVOICE_API_KEY=<at least 20 random characters> --force"
        )
    subprocess.Popen(["python3", "backend/docker_entrypoint.py"], cwd="/app")
