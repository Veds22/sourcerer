import {
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  CircleHelp,
  Command,
  Layers3,
  Link2,
  MessageCircle,
  Sparkles,
} from "lucide-react";

const tableIcons = {
  applications: BriefcaseBusiness,
  reading_items: BookOpen,
  links: Link2,
  todos: CheckCircle2,
};

export default function Sidebar({
  activeTable,
  onNavigate,
  tableCounts,
  tables,
}) {
  return (
    <aside className="sidebar-shell flex w-full shrink-0 flex-col border-r border-white/[0.07] md:w-[264px]">
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="brand-mark">
          <Sparkles size={18} strokeWidth={1.8} />
        </div>
        <div>
          <div className="font-display text-[19px] font-semibold tracking-tight text-white">
            sourcerer<span className="text-lime-300">.</span>
          </div>
          <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.19em] text-slate-500">
            your personal co-pilot
          </div>
        </div>
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={() => onNavigate(null)}
          className={`nav-item w-full ${
            activeTable === null ? "nav-item-active" : ""
          }`}
        >
          <MessageCircle size={16} />
          <span className="flex-1 text-left">Ask Sourcerer</span>
          <span className="shortcut-hint">⌘ K</span>
        </button>
      </div>

      <div className="mt-8 px-5">
        <div className="section-kicker">Your workspace</div>
      </div>
      <nav className="mt-2 space-y-1 px-3" aria-label="Your data">
        {tables.map((table) => {
          const Icon = tableIcons[table.name] ?? Layers3;
          return (
            <button
              type="button"
              key={table.name}
              onClick={() => onNavigate(table.name)}
              className={`nav-item w-full ${
                activeTable === table.name ? "nav-item-active" : ""
              }`}
            >
              <Icon size={16} />
              <span className="flex-1 text-left">{table.label}</span>
              <span className="nav-count">
                {tableCounts[table.name] ?? table.count ?? 0}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-note mx-4 mt-auto mb-4 rounded-2xl p-4">
        <div className="mb-2 flex items-center gap-2 text-lime-200">
          <Command size={14} />
          <span className="text-[11px] font-semibold tracking-wide">
            Make room for what matters
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          One calm place for the ideas, opportunities, and little things you
          don’t want to lose.
        </p>
        <div className="mt-3 flex items-center gap-1 text-[10px] text-slate-500">
          <CircleHelp size={12} />
          Your data stays in your workspace
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="online-indicator" />
          <div>
            <div className="text-xs font-medium text-slate-300">Ready when you are</div>
            <div className="mt-0.5 text-[10px] text-slate-500">Sourcerer assistant</div>
          </div>
        </div>
        <ArrowUpRight size={14} className="text-slate-600" />
      </div>
    </aside>
  );
}
