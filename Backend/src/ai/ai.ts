import { Groq } from "groq-sdk";
import { env } from "../config/env";
const groq = new Groq({
  apiKey:env.GROQ_API_KEY
});
export async function generateJson<T>(prompt: string): Promise<T> {
  const response = await groq.chat.completions.create({
    model: "qwen/qwen3-32b",
    messages: [
      {
        role: "system",
        content: `
You are a JSON extraction API.
Return ONLY valid JSON.
Do not wrap it in markdown.
Do not explain anything.
`,
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0,
    response_format: {
      type: "json_object",
    },
  });

  const content = response.choices[0]?.message?.content;
  console.log(content)
  if (!content) {
    throw new Error("No response returned from model");
  }

  try {
    return JSON.parse(content) as T;
  } catch (error) {
    console.error(content);
    throw new Error("Invalid JSON returned from model");
  }
}


