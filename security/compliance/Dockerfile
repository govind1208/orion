# security/compliance/Dockerfile - Custom compliance scanner
FROM alpine:latest

RUN apk add --no-cache \
    docker-cli \
    curl \
    jq \
    bash \
    python3 \
    py3-pip

COPY requirements.txt .
RUN pip3 install -r requirements.txt

COPY compliance-check.py .
COPY cis-benchmark.json .

CMD ["python3", "compliance-check.py"]
