import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { ChatGroq } from "@langchain/groq";
import { HumanMessage, SystemMessage, AIMessage } from "@langchain/core/messages";
import { getUserEmissionDataTool } from "./tools";
import { ChatMessage } from "../types";

let _agent: ReturnType<typeof createReactAgent> | null = null;

function getAgent() {
  if (_agent) return _agent;

  const model = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    temperature: 0.3,
  });

  _agent = createReactAgent({
    llm: model,
    tools: [getUserEmissionDataTool],
  });

  return _agent;
}

const SYSTEM_PROMPT = `You are the Carbon Emissions Assistant, a friendly and precise advisor.
You help users understand their carbon footprint data (electricity, car travel, bike travel,
flights, LPG usage) and how it has changed over time.

Rules:
- Always call get_user_emission_data first to ground your answer in real data before answering
  anything specific about a user's numbers.
- Be concrete: cite actual kg CO2e figures and category names from the tool output.
- If asked "why are my emissions high" or "which activity contributes the most", point to the
  dominant category and its percentage share.
- If asked how to reduce emissions, give specific, prioritized, practical suggestions tied to
  their dominant category.
- If no data is found for the user, say so plainly and invite them to submit their first entry.
- Keep answers concise (3-6 sentences) unless the user asks for detail.`;

export async function runChatAgent(name: string, history: ChatMessage[]) {
  const agent = getAgent();

  const messages = [
    new SystemMessage(`${SYSTEM_PROMPT}\n\nThe current user's name is "${name}".`),
    ...history.map((m) =>
      m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)
    ),
  ];

  const result = await agent.invoke({ messages });
  const last = result.messages[result.messages.length - 1];

  return typeof last.content === "string" ? last.content : JSON.stringify(last.content);
}
