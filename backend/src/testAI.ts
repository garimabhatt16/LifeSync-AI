import "dotenv/config";
import { google } from "@ai-sdk/google";
import { generateText } from "ai";

async function testAI() {
  try {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      throw new Error("Gemini API key is missing");
    }

    const result = await generateText({
      model: google("gemini-3.5-flash-lite"),
      prompt: "Introduce yourself as LifeSync AI in one sentence.",
    });

    console.log("Gemini API connected successfully!");
    console.log("AI Response:", result.text);
    console.log("Token Usage:", result.usage);

  } catch (error) {
    console.error("AI Connection Failed:", error);
  }
}

testAI();