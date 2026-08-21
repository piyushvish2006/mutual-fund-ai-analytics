const http = require("http");

const question = "What is a mutual fund? Explain it in simple language.";

const requestData = JSON.stringify({
  model: "qwen3:4b",
  messages: [
    {
      role: "user",
      content: question
    }
  ],
  stream: false
});

const options = {
  hostname: "127.0.0.1",
  port: 11434,
  path: "/api/chat",
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(requestData)
  }
};

console.log("Connecting to local Ollama...");

const req = http.request(options, (res) => {

  let data = "";

  res.on("data", (chunk) => {
    data += chunk;
  });

  res.on("end", () => {

    try {

      const result = JSON.parse(data);

      if (result.error) {
        console.error("\nOLLAMA ERROR:");
        console.error(result.error);
        return;
      }

      console.log("\n========== AI RESPONSE ==========\n");

      console.log(result.message?.content || result.response);

      console.log("\n=================================\n");

    } catch (error) {

      console.error("Could not parse Ollama response:");
      console.error(data);

    }

  });

});

req.on("error", (error) => {

  console.error("\n========== CONNECTION ERROR ==========\n");

  console.error(error.message);

  console.error("\n======================================\n");

});

req.write(requestData);
req.end();