const { ChromaClient } = require("chromadb");

async function testChroma() {
  try {
    console.log("Connecting to ChromaDB...");

    const client = new ChromaClient({
      path: "http://localhost:8000"
    });

    const heartbeat = await client.heartbeat();

    console.log("ChromaDB is running!");
    console.log("Heartbeat:", heartbeat);

  } catch (error) {
    console.error("CHROMA ERROR:");
    console.error(error.message);
  }
}

testChroma();