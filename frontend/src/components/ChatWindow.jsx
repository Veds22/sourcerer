import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble.jsx";
import { Sparkles } from "lucide-react";

export default function ChatWindow({ messages }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
        <div className="empty-icon mb-2"><Sparkles size={19} /></div>
        <p className="font-display text-lg text-slate-200">
          A thought away from getting organized.
        </p>
        <p className="max-w-sm text-xs leading-relaxed text-slate-500">
          Start with a question or tell Sourcerer what you’d like to remember.
        </p>
      </div>
    );
  }

  return (
    <div className="chat-scroll flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-7 sm:py-8">
      {messages.map((m) => (
        <MessageBubble
          key={m.id}
          role={m.role}
          content={m.content}
          toolCalls={m.toolCalls}
          isStreaming={m.isStreaming}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
