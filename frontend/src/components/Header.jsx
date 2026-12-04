import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";

export default function Header({ activeTable, onBack, onExplore, table }) {
  return (
    <header className="workspace-header flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {activeTable && (
            <button type="button" className="back-button" onClick={onBack} aria-label="Back to chat">
              <ArrowLeft size={15} />
            </button>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-slate-100 sm:text-base">
                {table?.label ?? "Your personal workspace"}
              </h1>
              <span className="connection-pill">
                <Sparkles size={11} />
                <span>Ready</span>
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] text-slate-500 sm:text-xs">
              {table?.description ?? "A little more clarity for everything you’re working on."}
            </p>
          </div>
        </div>
      </div>
      {!activeTable && (
        <button type="button" onClick={onExplore} className="new-chat-button">
          <Sparkles size={14} />
          <span className="hidden sm:inline">Explore your records</span>
          <span className="sm:hidden">Records</span>
          <ArrowUpRight size={13} className="hidden sm:block" />
        </button>
      )}
    </header>
  );
}
