import { Sparkles } from "lucide-react";

/** Renders one invoked tool as a quiet "ledger" line, not a generic spinner. */
export default function ToolLedgerEntry({ name }) {
  return (
    <div className="flex items-center gap-2 border-l-2 border-lime-300/40 py-1 pl-2.5">
      <Sparkles size={12} className="shrink-0 text-lime-300" />
      <span className="text-[11px] text-slate-500">
        Working with <span className="text-lime-200">{name}</span>
      </span>
    </div>
  );
}
