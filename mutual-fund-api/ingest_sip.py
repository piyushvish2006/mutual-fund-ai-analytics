import json
import urllib.request
import urllib.error
import chromadb

API_URL = "http://localhost:5001/api/sip"
OLLAMA_URL = "http://localhost:11434/api/embeddings"
EMBEDDING_MODEL = "nomic-embed-text"


def get_sip_data():
    try:
        with urllib.request.urlopen(API_URL) as response:
            data = json.loads(response.read().decode("utf-8"))

        if not data.get("success"):
            raise Exception("SIP API returned success=false")

        return data["data"]

    except urllib.error.URLError as error:
        raise Exception(
            "Could not connect to Node.js API. "
            "Make sure server.js is running."
        ) from error


def create_embedding(text):
    payload = json.dumps({
        "model": EMBEDDING_MODEL,
        "prompt": text
    }).encode("utf-8")

    request = urllib.request.Request(
        OLLAMA_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    with urllib.request.urlopen(request) as response:
        result = json.loads(response.read().decode("utf-8"))

    return result["embedding"]


def main():

    print("========================================")
    print("Starting SIP RAG Ingestion")
    print("========================================")

    sip_data = get_sip_data()

    print(f"SIP records received: {len(sip_data)}")

    client = chromadb.PersistentClient(
        path="./chroma_data"
    )

    collection = client.get_or_create_collection(
        name="mutual_fund_knowledge"
    )

    documents = []
    embeddings = []
    ids = []
    metadatas = []

    for index, record in enumerate(sip_data):

        client_id = record.get("client_id")
        client_name = record.get("client_name")
        scheme_name = record.get("scheme_name")
        installment_count = record.get("installment_count")
        total_sip_amount = record.get("total_sip_amount")
        latest_sip_amount = record.get("latest_sip_amount")
        units = record.get("units")
        current_value = record.get("current_value")
        latest_nav = record.get("latest_nav")

        document = f"""
Mutual Fund SIP Record

Client ID: {client_id}
Client Name: {client_name}
Scheme Name: {scheme_name}
Installment Count: {installment_count}
Total SIP Amount: ₹{total_sip_amount}
Latest SIP Amount: ₹{latest_sip_amount}
Units: {units}
Current Value: ₹{current_value}
Latest NAV: ₹{latest_nav}
""".strip()

        print(
            f"Creating SIP embedding "
            f"{index + 1}/{len(sip_data)}..."
        )
        print(f"Client: {client_name}")

        embedding = create_embedding(document)

        documents.append(document)
        embeddings.append(embedding)

        ids.append(f"sip_{client_id}")

        metadatas.append({
            "source": "sip",
            "client_id": str(client_id),
            "client_name": str(client_name),
            "scheme_name": str(scheme_name)
        })

    # Remove old SIP documents if they exist
    existing = collection.get(
        where={"source": "sip"}
    )

    if existing["ids"]:
        collection.delete(ids=existing["ids"])
        print(f"Removed old SIP documents: {len(existing['ids'])}")

    collection.add(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas
    )

    print("\n========================================")
    print("SIP ingestion completed successfully!")
    print("========================================")
    print(f"Total documents in collection: {collection.count()}")
    print("========================================")


if __name__ == "__main__":
    main()