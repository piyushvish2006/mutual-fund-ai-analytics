require("dotenv").config();

const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function testAI() {
  try {
    const response = await client.responses.create({
      model: "gpt-5.6-luna",
      input: "Say hello in one short sentence."
    });

    console.log("AI RESPONSE:");
    console.log(response.output_text);

  } catch (error) {
    console.error("AI ERROR:");
    console.error(error.message);
  }
}

testAI();