"use client";

import { useState } from "react";
import { ChatMessage } from "@/lib/types";

interface Props {
  name: string;
}

const SUGGESTED_PROMPTS = [
  "Why are my emissions high?",
  "How can I reduce them?",
  "Which activity contributes the most?",
];

export default function Chatbot({ name }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(text: string) {
    if (!text.trim() || loading) return;

    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, messages: next }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Chat failed.");

      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch (err: any) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `Sorry, something went wrong: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chat">
      <div className="chat-header">
        <h2>Ask the Assistant</h2>
        <span className="mono">context: {name}</span>
      </div>

      {messages.length === 0 && (
        <div className="prompts">
          {SUGGESTED_PROMPTS.map((p) => (
            <button key={p} onClick={() => send(p)} className="prompt-chip">
              {p}
            </button>
          ))}
        </div>
      )}

      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.content}
          </div>
        ))}
        {loading && <div className="bubble assistant loading">Thinking…</div>}
      </div>

      <form
        className="input-row"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your emissions…"
        />
        <button type="submit" disabled={loading}>
          Send
        </button>
      </form>

      <style jsx>{`
        .chat-header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin-bottom: 16px;
        }

        h2 {
          font-family: var(--font-display);
          font-size: 18px;
          margin: 0;
        }

        .mono {
          font-family: var(--font-mono);
          font-size: 11px;
          color: var(--text-faint);
        }

        .prompts {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 16px;
        }

        .prompt-chip {
          background: var(--surface-raised);
          border: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 12.5px;
          padding: 8px 12px;
          border-radius: 999px;
          cursor: pointer;
        }

        .prompt-chip:hover {
          border-color: var(--accent-teal);
          color: var(--text-primary);
        }

        .messages {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 16px;
          max-height: 360px;
          overflow-y: auto;
        }

        .bubble {
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 13.5px;
          line-height: 1.5;
          max-width: 85%;
        }

        .bubble.user {
          align-self: flex-end;
          background: var(--accent-sage-dim);
          color: var(--text-primary);
        }

        .bubble.assistant {
          align-self: flex-start;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          color: var(--text-primary);
        }

        .bubble.loading {
          color: var(--text-faint);
        }

        .input-row {
          display: flex;
          gap: 8px;
        }

        input {
          flex: 1;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 12px;
          color: var(--text-primary);
          font-size: 13.5px;
        }

        input:focus {
          border-color: var(--accent-teal);
        }

        button[type="submit"] {
          background: var(--accent-teal);
          color: #0e1412;
          border: none;
          border-radius: 8px;
          padding: 10px 16px;
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 13.5px;
          cursor: pointer;
        }

        button[type="submit"]:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}
