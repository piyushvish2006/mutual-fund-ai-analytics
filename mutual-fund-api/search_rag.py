import json
import urllib.request
import urllib.error
import chromadb


OLLAMA_URL = "http://localhost:11434/api/embeddings"
EMBEDDING_MODEL = "nomic-embed-text"


# ---------------------------------
# Create embedding for the question
# ---------------------------------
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


# ---------------------------------
# Search ChromaDB
# ---------------------------------
def search_knowledge(question, number_of_results=5):

    client = chromadb.PersistentClient(
        path="./chroma_data"
    )

    collection = client.get_collection(
        name="mutual_fund_knowledge"
    )

    # Convert question into an embedding
    question_embedding = create_embedding(question)

    # Search vector database
    results = collection.query(
        query_embeddings=[question_embedding],
        n_results=number_of_results
    )

    return results


# ---------------------------------
# Main
# ---------------------------------
def main():

    question = input(
        "\nAsk a question about the portfolio: "
    )

    print("\nSearching knowledge base...\n")

    results = search_knowledge(question)

    documents = results.get("documents", [[]])[0]
    distances = results.get("distances", [[]])[0]

    if not documents:
        print("No relevant documents found.")
        return

    print("========== RETRIEVED CONTEXT ==========\n")

    for i, document in enumerate(documents):

        print(f"Result {i + 1}")
        print("----------------------------------------")
        print(document)

        if i < len(distances):
            print(f"Distance: {distances[i]}")

        print()

    print("========================================")


if __name__ == "__main__":
    main()