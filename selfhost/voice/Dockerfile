# SPDX-FileCopyrightText: 2026 DX-TRACE contributors
# SPDX-License-Identifier: MIT
FROM python:3.11-slim
RUN pip install --no-cache-dir faster-whisper==1.2.1 edge-tts==7.2.3
WORKDIR /app
COPY server.py .
CMD ["python", "-u", "server.py"]
