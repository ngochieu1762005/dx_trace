# SPDX-FileCopyrightText: 2026 DX-TRACE contributors
# SPDX-License-Identifier: MIT
import asyncio
import hmac
import io
import os
import queue
import secrets
import json
import urllib.request
import threading
import time
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import av
import edge_tts
from faster_whisper import WhisperModel



token = os.environ["VOICE_PAIR_KEY"]
device_key = os.environ["VOICE_DEVICE_KEY"]
if len(token) < 32 or not device_key:
    raise ValueError("Set VOICE_PAIR_KEY and VOICE_DEVICE_KEY")
jobs = queue.Queue(maxsize=1)
results = {}
lock = threading.Lock()
class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data=b""):
        self.send_response(status)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store, no-transform")
        self.end_headers()
        self.wfile.write(data)
    def allowed(self):
        return hmac.compare_digest(self.headers.get("Authorization", ""), "Bearer " + token)
    def do_POST(self):
        if not self.allowed(): return self.reply(403)
        if self.path != "/ask": return self.reply(404)
        if self.headers.get("Content-Length") != "128000": return self.reply(400)
        self.connection.settimeout(15)
        pcm = self.rfile.read(128000)
        if len(pcm) != 128000: return self.reply(400)
        with lock:
            for old in list(results):
                if results[old][1] != 202 and time.monotonic() - results[old][0] > 180: del results[old]
            if len(results) >= 12 or any(v[1] == 202 for v in results.values()): return self.reply(429)
            job = secrets.token_hex(8)
            results[job] = (time.monotonic(), 202, b"")
            jobs.put_nowait((job, pcm))
        self.reply(202, job.encode())
    def do_GET(self):
        if not self.allowed(): return self.reply(403)
        if not self.path.startswith("/result/"): return self.reply(404)
        with lock:
            created, status, data = results.get(self.path.removeprefix("/result/"), (0, 404, b""))
        if status != 202 and time.monotonic() - created > 180: return self.reply(404)
        self.reply(status, data)

def speak(text):
    async def synth():
        parts = []
        async for chunk in edge_tts.Communicate(text, "vi-VN-HoaiMyNeural").stream():
            if chunk["type"] == "audio": parts.append(chunk["data"])
        return b"".join(parts)
    compressed = asyncio.run(asyncio.wait_for(synth(), timeout=35))
    resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
    with av.open(io.BytesIO(compressed)) as media:
        chunks = [out.to_ndarray().tobytes() for frame in media.decode(audio=0)
                  for out in resampler.resample(frame)]
        chunks.extend(out.to_ndarray().tobytes() for out in resampler.resample(None))
    return b"".join(chunks)

model = WhisperModel("tiny", device="cpu", compute_type="int8", cpu_threads=2)
server = ThreadingHTTPServer(("0.0.0.0", 8094), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
while True:
    job, pcm = jobs.get()
    try:
        wav = io.BytesIO()
        with wave.open(wav, "wb") as file:
            file.setparams((1, 2, 16000, 0, "NONE", ""))
            file.writeframes(pcm)
        wav.seek(0)
        segments, _ = model.transcribe(wav, language="vi", beam_size=1, vad_filter=True)
        question = " ".join(s.text.strip() for s in segments).strip()
        if len(question) < 2: raise ValueError("Chua nghe ro cau hoi.")
        request = urllib.request.Request(
            "http://app:8080/api/device-assistant",
            data=json.dumps({"question": question}).encode(),
            headers={"Content-Type": "application/json", "Authorization": "Bearer " + device_key},
        )
        with urllib.request.urlopen(request, timeout=28) as reply:
            answer = json.load(reply)["answer"]
        if not isinstance(answer, str) or not answer.strip(): raise ValueError("Cau tra loi rong")
        data, status = speak(answer[:650]), 200
    except Exception as err:
        print("Loi:", err, flush=True)
        data, status = b"", 503
    with lock: results[job] = (time.monotonic(), status, data)
