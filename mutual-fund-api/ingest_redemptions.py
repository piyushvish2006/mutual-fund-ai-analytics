import json
import urllib.request
import urllib.error
import chromadb

API_URL = "http://localhost:5001/api/redemptions"
OLLAMA_URL = "http://localhost:11434/api/embeddings"
EMBEDDING_MODEL = "nomic-embed-text"


def get_redemption_data():
    try:
        with urllib.request.urlopen(API_URL) as response:
            data = json.loads(response.read().decode("utf-8"))

        if not data.get("success"):
            raise Exception("Redemption API returned success=false")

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
    print("Starting Redemption RAG Ingestion")
    print("========================================")

    redemption_data = get_redemption_data()

    print(
        f"Redemption records received: "
        f"{len(redemption_data)}"
    )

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

    for index, record in enumerate(redemption_data):

        redemption_id = record.get("redemption_id")
        folio_id = record.get("folio_id")
        client_id = record.get("client_id")
        client_name = record.get("client_name")
        scheme_id = record.get("scheme_id")
        scheme_name = record.get("scheme_name")
        date_key = record.get("date_key")
        amount = record.get("amount")
        units = record.get("units")

        document = f"""
Mutual Fund Redemption Record

Redemption ID: {redemption_id}
Folio ID: {folio_id}
Client ID: {client_id}
Client Name: {client_name}
Scheme ID: {scheme_id}
Scheme Name: {scheme_name}
Redemption Date: {date_key}
Redemption Amount: ₹{amount}
Redeemed Units: {units}
""".strip()

        print(
            f"Creating redemption embedding "
            f"{index + 1}/{len(redemption_data)}..."
        )
        print(f"Client: {client_name}")

        embedding = create_embedding(document)

        documents.append(document)
        embeddings.append(embedding)

        ids.append(f"redemption_{redemption_id}")

        metadatas.append({
            "source": "redemption",
            "client_id": str(client_id),
            "client_name": str(client_name),
            "scheme_name": str(scheme_name)
        })

    # Remove old redemption documents if they exist
    existing = collection.get(
        where={"source": "redemption"}
    )

    if existing["ids"]:
        collection.delete(ids=existing["ids"])
        print(
            f"Removed old redemption documents: "
            f"{len(existing['ids'])}"
        )

    collection.add(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas
    )

    print("\n========================================")
    print("Redemption ingestion completed successfully!")
    print("========================================")
    print(
        f"Total documents in collection: "
        f"{collection.count()}"
    )
    print("========================================")


if __name__ == "__main__":
    main()
    