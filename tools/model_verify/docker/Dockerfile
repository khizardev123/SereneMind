# Minimal model-verification image. Official python:3.11-slim pinned by index digest (resolved from Docker registry 2026-12-28).
FROM python:3.11-slim@sha256:460ebf263e489b10d56154d7e3f4380623a3dbbb28c1c71d49a0a9766864801d
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
COPY requirements.lock /tmp/requirements.lock
RUN pip install --only-binary=:all: --require-hashes -r /tmp/requirements.lock && rm /tmp/requirements.lock
USER 65534:65534
WORKDIR /tmp
