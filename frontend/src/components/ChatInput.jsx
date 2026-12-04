import { ArrowUp, Sparkles } from "lucide-react";
import { useState } from "react";

export default function ChatInput({ onSend, disabled }) {
  const [value, setValue] = useState("");

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="composer-wrap">
      <div className="composer">
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Ask anything, or tell me what to keep track of…"
          className="composer-input"
          disabled={disabled}
          aria-label="Message Sourcerer"
        />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] text-slate-600">
            <Sparkles size={12} className="text-lime-300/70" />
            <span>Thoughtful help, right where you need it</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[10px] text-slate-600 sm:inline">↵ send · ⇧↵ new line</span>
            <button
              onClick={submit}
              disabled={disabled || !value.trim()}
              aria-label="Send message"
              className="send-button"
            >
              {disabled ? <span className="send-spinner" /> : <ArrowUp size={16} />}
            </button>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[10px] text-slate-600">
        Sourcerer can make mistakes. Give important details a quick check.
      </p>
    </div>
  );
}
