import getpass
import httpx

key = getpass.getpass("Enter Gemini API key: ")
model = "gemini-embedding-001"

try:
    response = httpx.post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:embedContent",
        headers={"x-goog-api-key": key.strip()},
        json={
            "model": f"models/{model}",
            "content": {
                "parts": [{"text": "EnterpriseX test document"}]
            },
            "taskType": "RETRIEVAL_DOCUMENT",
            "outputDimensionality": 768
        },
        timeout=30
    )

    print("HTTP Status:", response.status_code)

    if response.status_code == 200:
        print("Dimensions:", len(response.json()["embedding"]["values"]))
    else:
        print(response.text.replace(key.strip(), "[REDACTED]"))

except Exception as error:
    print("Error type:", type(error).__name__)
    print(str(error))
