import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import ToolLedgerEntry from "./ToolLedgerEntry.jsx";

const markdownComponents = {
  a: ({ node, ...props }) => (
    <a
      {...props}
      className="text-lime-300 underline decoration-lime-300/40 underline-offset-2 hover:text-lime-200"
      target="_blank"
      rel="noreferrer"
    />
  ),
  blockquote: ({ node, ...props }) => (
    <blockquote
      {...props}
      className="border-l-2 border-lime-300/50 pl-3 text-slate-300"
    />
  ),
  code: ({ node, className, ...props }) => (
    <code
      {...props}
      className={`${className ?? ""} rounded bg-black/25 px-1.5 py-0.5 font-mono text-[0.9em] text-lime-200`}
    />
  ),
  h1: ({ node, ...props }) => (
    <h1 {...props} className="font-display text-xl text-slate-100" />
  ),
  h2: ({ node, ...props }) => (
    <h2 {...props} className="font-display text-lg text-slate-100" />
  ),
  h3: ({ node, ...props }) => (
    <h3 {...props} className="font-display text-base text-slate-100" />
  ),
  li: ({ node, ...props }) => <li {...props} className="pl-1" />,
  ol: ({ node, ...props }) => (
    <ol {...props} className="list-decimal space-y-1 pl-5" />
  ),
  p: ({ node, ...props }) => (
    <p {...props} className="whitespace-pre-wrap leading-relaxed" />
  ),
  pre: ({ node, ...props }) => (
    <pre
      {...props}
      className="overflow-x-auto rounded-lg border border-white/10 bg-black/25 p-3 font-mono text-xs"
    />
  ),
  table: ({ node, ...props }) => (
    <div className="max-w-full overflow-x-auto rounded-lg border border-white/10">
      <table {...props} className="w-full border-collapse text-left text-xs" />
    </div>
  ),
  th: ({ node, ...props }) => (
    <th
      {...props}
      className="whitespace-nowrap border-b border-white/10 bg-white/[0.04] px-3 py-2 font-semibold text-lime-200"
    />
  ),
  td: ({ node, ...props }) => (
    <td
      {...props}
      className="border-b border-white/[0.06] px-3 py-2 align-top text-slate-300"
    />
  ),
  ul: ({ node, ...props }) => (
    <ul {...props} className="list-disc space-y-1 pl-5" />
  ),
};

export default function MessageBubble({ role, content, toolCalls, isStreaming }) {
  const isUser = role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`flex flex-col gap-1.5 ${
          isUser ? "max-w-[75%] items-end" : "max-w-[min(90%,64rem)] items-start"
        }`}
      >
        {!isUser && toolCalls?.length > 0 && (
          <div className="mb-1 flex flex-col gap-0.5">
            {toolCalls.map((name, i) => (
              <ToolLedgerEntry key={`${name}-${i}`} name={name} />
            ))}
          </div>
        )}

        <div
          className={
            isUser
              ? "rounded-2xl rounded-tr-sm border border-lime-200/20 bg-lime-200 px-4 py-2.5 text-[#182013]"
              : "w-full rounded-2xl rounded-tl-sm border border-white/[0.08] bg-[#191e28] px-4 py-2.5 text-slate-200"
          }
        >
          <div className="space-y-3 break-words text-[13px] leading-relaxed">
            {isUser ? (
              <p className="whitespace-pre-wrap leading-relaxed">{content}</p>
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
              >
                {content}
              </ReactMarkdown>
            )}
            {isStreaming && (
              <span
                className="ml-1 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse_glow bg-lime-300 align-middle"
                role="status"
                aria-label="Assistant is responding"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
