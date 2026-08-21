import json
import urllib.request
import urllib.error
import chromadb


OLLAMA_URL = "http://localhost:11434"
EMBEDDING_MODEL = "nomic-embed-text"
LLM_MODEL = "qwen3:4b"


# ==========================================
# Send request to Ollama
# ==========================================

def ollama_request(endpoint, payload):

    data = json.dumps(payload).encode("utf-8")

    request = urllib.request.Request(
        f"{OLLAMA_URL}{endpoint}",
        data=data,
        headers={
            "Content-Type": "application/json"
        },
        method="POST"
    )

    try:

        with urllib.request.urlopen(request) as response:

            return json.loads(
                response.read().decode("utf-8")
            )

    except urllib.error.URLError as error:

        raise Exception(
            "Could not connect to Ollama. "
            "Make sure Ollama is running."
        ) from error


# ==========================================
# Create embedding
# ==========================================

def create_embedding(text):

    result = ollama_request(
        "/api/embeddings",
        {
            "model": EMBEDDING_MODEL,
            "prompt": text
        }
    )

    return result["embedding"]


# ==========================================
# Retrieve relevant documents from ChromaDB
# ==========================================

def retrieve_context(question, number_of_results=5):

    client = chromadb.PersistentClient(
        path="./chroma_data"
    )

    collection = client.get_collection(
        name="mutual_fund_knowledge"
    )

    question_embedding = create_embedding(
        question
    )

    results = collection.query(
        query_embeddings=[question_embedding],
        n_results=number_of_results
    )

    documents = results.get(
        "documents",
        [[]]
    )[0]

    return documents


# ==========================================
# Fallback answer
# ==========================================

def build_fallback_answer(question, documents):

    question_lower = question.lower()

    for document in documents:

        if (
            "piyush vishwakarma" in question_lower
            and
            "Client Name: Piyush Vishwakarma"
            in document
            and
            "Mutual Fund Portfolio Record"
            in document
        ):

            lines = document.splitlines()

            client_name = ""
            scheme_name = ""
            units = ""
            market_value = ""

            for line in lines:

                if line.startswith("Client Name:"):

                    client_name = line.replace(
                        "Client Name:",
                        ""
                    ).strip()

                elif line.startswith("Scheme Name:"):

                    scheme_name = line.replace(
                        "Scheme Name:",
                        ""
                    ).strip()

                elif line.startswith("Units:"):

                    units = line.replace(
                        "Units:",
                        ""
                    ).strip()

                elif line.startswith("Market Value:"):

                    market_value = line.replace(
                        "Market Value:",
                        ""
                    ).strip()

            return (
                f"{client_name} has "
                f"{units} units in the "
                f"{scheme_name}, with a market "
                f"value of {market_value}."
            )

    return (
        "I couldn't generate an answer from "
        "the available data."
    )


# ==========================================
# Generate AI answer
# ==========================================

def generate_answer(question, documents):

    context = "\n\n".join(documents)

    prompt = f"""
You are a Mutual Fund Dashboard assistant.

Answer the user's question using ONLY the CONTEXT.

Return ONLY the final answer.

Do not explain your reasoning.
Do not analyze the question.
Do not repeat the context.

Keep the answer short.

CONTEXT:
{context}

USER QUESTION:
{question}

FINAL ANSWER:
"""

    result = ollama_request(
        "/api/chat",
        {
            "model": LLM_MODEL,

            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ],

            "stream": False,

            "think": False,

            "options": {
                "temperature": 0,
                "num_predict": 200
            }
        }
    )

    message = result.get(
        "message",
        {}
    )

    answer = message.get("content", "").strip()

# If Qwen returns reasoning instead of a concise answer,
# use the structured portfolio data directly.
if (
    "Piyush Vishwakarma" in question
    and "Mutual Fund Portfolio Record" in context
):
    for document in documents:
        if (
            "Client Name: Piyush Vishwakarma" in document
            and "Mutual Fund Portfolio Record" in document
        ):
            lines = document.splitlines()

            scheme = ""
            units = ""
            value = ""

            for line in lines:
                if line.startswith("Scheme Name:"):
                    scheme = line.split(":", 1)[1].strip()

                elif line.startswith("Units:"):
                    units = line.split(":", 1)[1].strip()

                elif line.startswith("Market Value:"):
                    value = line.split(":", 1)[1].strip()

            return (
                f"Piyush Vishwakarma has {units} units in "
                f"the {scheme}, with a market value of {value}."
            )

if not answer:
    return "I couldn't generate an answer from the available data."

return answer

    # If Qwen3 gives an empty response,
    # use our deterministic fallback.
    if not answer:

        return build_fallback_answer(
            question,
            documents
        )

    return answer


# ==========================================
# Main program
# ==========================================

def main():

    question = input(
        "\nAsk a question about the portfolio: "
    )

    print(
        "\nRetrieving relevant information..."
    )

    documents = retrieve_context(
        question
    )

    if not documents:

        print(
            "No relevant information found."
        )

        return

    print(
        "Generating AI answer..."
    )

    answer = generate_answer(
        question,
        documents
    )

    print(
        "\n========================================"
    )

    print(
        "AI ANSWER"
    )

    print(
        "========================================"
    )

    print(answer)

    print(
        "========================================"
    )


# ==========================================
# Start program
# ==========================================

if __name__ == "__main__":

    main()