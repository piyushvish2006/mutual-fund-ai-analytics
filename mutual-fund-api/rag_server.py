from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import urllib.request
import urllib.error
import chromadb


# =========================================================
# CONFIGURATION
# =========================================================

HOST = "127.0.0.1"
PORT = 8001

OLLAMA_URL = "http://localhost:11434"

EMBEDDING_MODEL = "nomic-embed-text"
LLM_MODEL = "qwen3:4b"

CHROMA_PATH = "./chroma_data"
COLLECTION_NAME = "mutual_fund_knowledge"


# =========================================================
# OLLAMA REQUEST
# =========================================================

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

            response_data = response.read().decode("utf-8")

            return json.loads(response_data)

    except urllib.error.URLError as error:

        raise Exception(
            "Could not connect to Ollama. "
            "Make sure Ollama is running on port 11434."
        ) from error


# =========================================================
# CREATE EMBEDDING
# =========================================================

def create_embedding(text):

    result = ollama_request(
        "/api/embeddings",
        {
            "model": EMBEDDING_MODEL,
            "prompt": text
        }
    )

    embedding = result.get("embedding")

    if not embedding:

        raise Exception(
            "Ollama did not return an embedding."
        )

    return embedding


# =========================================================
# CONNECT TO CHROMADB
# =========================================================

def get_collection():

    client = chromadb.PersistentClient(
        path=CHROMA_PATH
    )

    collection = client.get_collection(
        name=COLLECTION_NAME
    )

    return collection


# =========================================================
# RETRIEVE RELEVANT DOCUMENTS
# =========================================================

def retrieve_context(question, number_of_results=5):

    collection = get_collection()

    question_embedding = create_embedding(
        question
    )

    results = collection.query(
        query_embeddings=[
            question_embedding
        ],
        n_results=number_of_results
    )

    documents = results.get(
        "documents",
        [[]]
    )[0]

    return documents


# =========================================================
# EXTRACT VALUE FROM DOCUMENT
# =========================================================

def get_document_value(document, field_name):

    for line in document.splitlines():

        if line.startswith(field_name):

            return line.split(
                ":",
                1
            )[1].strip()

    return ""


# =========================================================
# DETERMINISTIC PORTFOLIO ANSWER
# =========================================================

def portfolio_answer(question, documents):

    question_lower = question.lower()

    # -----------------------------------------------------
    # Piyush Vishwakarma
    # -----------------------------------------------------

    if "piyush vishwakarma" in question_lower:

        for document in documents:

            if (
                "Client Name: Piyush Vishwakarma"
                in document
                and
                "Mutual Fund Portfolio Record"
                in document
            ):

                scheme = get_document_value(
                    document,
                    "Scheme Name:"
                )

                units = get_document_value(
                    document,
                    "Units:"
                )

                market_value = get_document_value(
                    document,
                    "Market Value:"
                )

                return (
                    f"Piyush Vishwakarma has "
                    f"{units} units in the "
                    f"{scheme}, with a market "
                    f"value of ₹{market_value.replace('₹', '')}."
                )

    return None


# =========================================================
# GENERATE AI ANSWER
# =========================================================

def generate_ai_answer(question, documents):

    context = "\n\n".join(documents)

    prompt = f"""
You are an AI assistant for a Mutual Fund Analytics Dashboard.

Answer the user's question using ONLY the information
provided in the CONTEXT.

Rules:

1. Give only the final answer.
2. Do not explain your reasoning.
3. Do not analyze the question.
4. Do not repeat the context.
5. Do not invent financial information.
6. Do not invent client names, schemes, amounts, units,
   or dates.
7. Keep the answer concise.

CONTEXT:

{context}

USER QUESTION:

{question}

FINAL ANSWER:
"""

    try:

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

                "options": {
                    "temperature": 0.1,
                    "num_predict": 300
                }
            }
        )

        message = result.get(
            "message",
            {}
        )

        answer = message.get(
            "content",
            ""
        ).strip()

        if answer:

            return answer

    except Exception as error:

        print(
            "Qwen3 error:",
            error
        )

    return None


# =========================================================
# MAIN AI FUNCTION
# =========================================================

def ask_ai(question):

    # -----------------------------------------------------
    # Retrieve documents
    # -----------------------------------------------------

    documents = retrieve_context(
        question
    )

    if not documents:

        return (
            "No relevant information was "
            "found in the knowledge base."
        )

    # -----------------------------------------------------
    # Try deterministic answer first
    # -----------------------------------------------------

    exact_answer = portfolio_answer(
        question,
        documents
    )

    if exact_answer:

        return exact_answer

    # -----------------------------------------------------
    # Otherwise use Qwen3
    # -----------------------------------------------------

    ai_answer = generate_ai_answer(
        question,
        documents
    )

    if ai_answer:

        return ai_answer

    # -----------------------------------------------------
    # Final fallback
    # -----------------------------------------------------

    return (
        "I found relevant information, "
        "but could not generate an AI answer."
    )


# =========================================================
# HTTP SERVER
# =========================================================

class RAGHandler(BaseHTTPRequestHandler):


    # -----------------------------------------------------
    # Send JSON response
    # -----------------------------------------------------

    def send_json(self, status_code, data):

        response = json.dumps(
            data,
            ensure_ascii=False
        ).encode("utf-8")

        self.send_response(
            status_code
        )

        self.send_header(
            "Content-Type",
            "application/json; charset=utf-8"
        )

        self.send_header(
            "Access-Control-Allow-Origin",
            "*"
        )

        self.send_header(
            "Access-Control-Allow-Methods",
            "POST, OPTIONS"
        )

        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type"
        )

        self.end_headers()

        self.wfile.write(
            response
        )


    # -----------------------------------------------------
    # Handle OPTIONS
    # -----------------------------------------------------

    def do_OPTIONS(self):

        self.send_response(200)

        self.send_header(
            "Access-Control-Allow-Origin",
            "*"
        )

        self.send_header(
            "Access-Control-Allow-Methods",
            "POST, OPTIONS"
        )

        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type"
        )

        self.end_headers()


    # -----------------------------------------------------
    # Handle POST
    # -----------------------------------------------------

    def do_POST(self):

        # Only allow /ask

        if self.path != "/ask":

            self.send_json(
                404,
                {
                    "success": False,
                    "message": "Route not found"
                }
            )

            return

        try:

            # Read request body

            content_length = int(
                self.headers.get(
                    "Content-Length",
                    0
                )
            )

            body = self.rfile.read(
                content_length
            )

            # Parse JSON

            data = json.loads(
                body.decode("utf-8")
            )

            question = data.get(
                "question",
                ""
            ).strip()

            # Validate question

            if not question:

                self.send_json(
                    400,
                    {
                        "success": False,
                        "message": "Question is required"
                    }
                )

                return

            print(
                f"\nQuestion received: {question}"
            )

            # Generate answer

            answer = ask_ai(
                question
            )

            print(
                f"Answer generated: {answer}"
            )

            # Send response

            self.send_json(
                200,
                {
                    "success": True,
                    "question": question,
                    "answer": answer
                }
            )

        except Exception as error:

            print(
                "RAG server error:",
                error
            )

            self.send_json(
                500,
                {
                    "success": False,
                    "message": "AI request failed",
                    "error": str(error)
                }
            )


# =========================================================
# START SERVER
# =========================================================

if __name__ == "__main__":

    print("")
    print("========================================")
    print("      MUTUAL FUND RAG SERVER")
    print("========================================")
    print(
        f"Server: http://{HOST}:{PORT}"
    )
    print(
        f"ChromaDB: {CHROMA_PATH}"
    )
    print(
        f"Collection: {COLLECTION_NAME}"
    )
    print(
        f"Embedding: {EMBEDDING_MODEL}"
    )
    print(
        f"LLM: {LLM_MODEL}"
    )
    print("========================================")
    print("")

    server = HTTPServer(
        (HOST, PORT),
        RAGHandler
    )

    print(
        "RAG server is running..."
    )

    print(
        "Press Ctrl+C to stop."
    )

    print("")

    try:

        server.serve_forever()

    except KeyboardInterrupt:

        print(
            "\nStopping RAG server..."
        )

        server.server_close()