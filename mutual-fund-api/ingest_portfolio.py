import json
import urllib.request
import urllib.error
import chromadb

API_URL = "http://localhost:5001/api/portfolio"
OLLAMA_URL = "http://localhost:11434/api/embeddings"
EMBEDDING_MODEL = "nomic-embed-text"

# -----------------------------
# Get portfolio data from Node API
# -----------------------------
def get_portfolio_data():
    try:
        with urllib.request.urlopen(API_URL) as response:
            data = json.loads(response.read().decode("utf-8"))

        if not data.get("success"):
            raise Exception("Portfolio API returned success=false")

        return data["data"]

    except urllib.error.URLError as error:
        raise Exception(
            "Could not connect to Node.js API. "
            "Make sure server.js is running on port 5001."
        ) from error


# -----------------------------
# Create embedding using Ollama
# -----------------------------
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

    try:
        with urllib.request.urlopen(request) as response:
            result = json.loads(response.read().decode("utf-8"))

        return result["embedding"]

    except urllib.error.URLError as error:
        raise Exception(
            "Could not connect to Ollama. "
            "Make sure Ollama is running."
        ) from error


# -----------------------------
# Main ingestion process
# -----------------------------
def main():

    print("========================================")
    print("Starting Mutual Fund RAG Ingestion")
    print("========================================")

    # Get data
    portfolio = get_portfolio_data()

    print(f"Portfolio records received: {len(portfolio)}")

    # Connect to persistent ChromaDB
    client = chromadb.PersistentClient(
        path="./chroma_data"
    )

    collection = client.get_or_create_collection(
        name="mutual_fund_knowledge"
    )

    # Remove previous records so ingestion is repeatable
    existing = collection.get()

    if existing["ids"]:
        collection.delete(ids=existing["ids"])
        print(f"Removed old documents: {len(existing['ids'])}")

    documents = []
    embeddings = []
    ids = []
    metadatas = []

    # Create knowledge documents
    for index, record in enumerate(portfolio):

        client_id = record.get("client_id")
        client_name = record.get("client_name")
        scheme_name = record.get("scheme_name")
        units = record.get("units")
        market_value = record.get("market_value")

        document = f"""
Mutual Fund Portfolio Record

Client ID: {client_id}
Client Name: {client_name}
Scheme Name: {scheme_name}
Units: {units}
Market Value: ₹{market_value}
""".strip()

        print(f"\nCreating embedding {index + 1}/{len(portfolio)}...")
        print(f"Client: {client_name}")

        embedding = create_embedding(document)

        documents.append(document)
        embeddings.append(embedding)

        document_id = f"portfolio_{index + 1}"

        ids.append(document_id)

        metadatas.append({
            "source": "portfolio",
            "client_id": str(client_id),
            "client_name": str(client_name),
            "scheme_name": str(scheme_name)
        })

    # Store everything in ChromaDB
    collection.add(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas
    )

    print("\n========================================")
    print("RAG ingestion completed successfully!")
    print("========================================")
    print(f"Documents stored: {collection.count()}")
    print(f"Collection: {collection.name}")
    print("========================================")


if __name__ == "__main__":
    main()