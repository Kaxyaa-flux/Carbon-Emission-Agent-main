import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runChatAgent } from "@/lib/langgraph/chatAgent";

const ChatSchema = z.object({
  name: z.string().min(1),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ChatSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, messages } = parsed.data;
    const reply = await runChatAgent(name, messages);

    return NextResponse.json({ reply });
  } catch (err: any) {
    console.error("[/api/chat] error:", err);
    return NextResponse.json(
      { error: err.message || "The assistant couldn't respond right now." },
      { status: 500 }
    );
  }
}
