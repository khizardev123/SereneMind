# Layer on the already-verified sm-model-verify:1 image (numpy/scipy/sklearn/joblib hashed lock).
# Adds the ai-service app dependencies at the exact versions of the project venv (pinned, not hash-locked).
FROM sm-model-verify:1
USER root
COPY requirements.app.txt /tmp/requirements.app.txt
RUN pip install --only-binary=:all: -r /tmp/requirements.app.txt && rm /tmp/requirements.app.txt
USER 65534:65534
WORKDIR /tmp
