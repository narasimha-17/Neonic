"""Lets the Neonic site ask a Wan 2.2 model in a Kaggle notebook for videos.

In the notebook (Settings: Internet on, GPU on), after the cell that loads your model:

    !pip install -q fastapi uvicorn
    # paste this file into a cell and run it, then:

    def make_video(prompt, path):
        # your own generation code; it must save an MP4 to `path`, for example:
        # frames = pipe(prompt=prompt, num_frames=81).frames[0]
        # export_to_video(frames, path, fps=16)
        ...

    start(make_video, token="a-long-password-you-make-up")

It prints an address. Put it in the site's WAN_URL and the password in WAN_TOKEN.
The address changes every time the notebook restarts.
"""
import os
import queue
import re
import secrets
import subprocess
import tempfile
import threading
import time
import urllib.request
import uuid

import uvicorn
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

CLOUDFLARED = "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64"
MOST_WAITING = 5


class Ask(BaseModel):
    prompt: str


def build(make_video, token):
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    jobs = {}
    waiting = queue.Queue(MOST_WAITING)
    folder = tempfile.mkdtemp(prefix="wan-")

    def check(authorization):
        if not secrets.compare_digest((authorization or "").encode(), f"Bearer {token}".encode()):
            raise HTTPException(401)

    def work():
        # One video at a time: there is one GPU.
        while True:
            job_id = waiting.get()
            job = jobs[job_id]
            job["status"] = "running"
            path = os.path.join(folder, f"{job_id}.mp4")
            try:
                make_video(job["prompt"], path)
                if not os.path.getsize(path):
                    raise RuntimeError("the video file is empty")
                job.update(status="done", path=path)
            except Exception as error:  # the next job must still run
                print("Video failed:", repr(error))
                job.update(status="error", error="The model couldn't make this video.")

    @app.post("/jobs")
    def add(ask: Ask, authorization: str = Header(None)):
        check(authorization)
        job_id = uuid.uuid4().hex
        jobs[job_id] = {"status": "queued", "prompt": ask.prompt[:500]}
        try:
            waiting.put_nowait(job_id)
        except queue.Full:
            del jobs[job_id]
            raise HTTPException(429)
        return {"id": job_id}

    @app.get("/jobs/{job_id}")
    def status(job_id: str, authorization: str = Header(None)):
        check(authorization)
        job = jobs.get(job_id)
        if not job:
            raise HTTPException(404)
        return {key: job[key] for key in ("status", "error") if key in job}

    @app.get("/jobs/{job_id}/video")
    def video(job_id: str, authorization: str = Header(None)):
        check(authorization)
        job = jobs.get(job_id)
        if not job or job["status"] != "done":
            raise HTTPException(404)
        return FileResponse(job["path"], media_type="video/mp4")

    threading.Thread(target=work, daemon=True).start()
    return app


def start(make_video, token, port=8000, tunnel=True):
    if len(token) < 16:
        raise ValueError("Use a password of at least 16 characters.")
    config = uvicorn.Config(build(make_video, token), host="127.0.0.1", port=port, log_level="warning")
    threading.Thread(target=uvicorn.Server(config).run, daemon=True).start()
    if not tunnel:
        return
    if not os.path.exists("cloudflared"):
        urllib.request.urlretrieve(CLOUDFLARED, "cloudflared")
        os.chmod("cloudflared", 0o755)
    process = subprocess.Popen(["./cloudflared", "tunnel", "--url", f"http://127.0.0.1:{port}"],
                               stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    found = threading.Event()

    def read():
        # Keeps reading for as long as it runs, or its output fills up and it stalls.
        for line in process.stdout:
            match = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", line)
            if match and not found.is_set():
                print("WAN_URL=" + match.group(0))
                found.set()

    threading.Thread(target=read, daemon=True).start()
    if not found.wait(60):
        print("No address yet. Check that Internet is switched on in the notebook settings.")
    time.sleep(1)
