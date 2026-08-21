import chromadb

# Create a local persistent Chroma database
client = chromadb.PersistentClient(path="./chroma_data")

# Create or get our mutual fund collection
collection = client.get_or_create_collection(
    name="mutual_fund_knowledge"
)

print("====================================")
print("ChromaDB initialized successfully")
print("Collection:", collection.name)
print("Documents:", collection.count())
print("====================================")