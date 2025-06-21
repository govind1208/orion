# config/validator/Dockerfile - Configuration validator
FROM python:3.11-alpine

RUN apk add --no-cache curl jq

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY validate-config.py .
COPY schema/ ./schema/

CMD ["python3", "validate-config.py"]

