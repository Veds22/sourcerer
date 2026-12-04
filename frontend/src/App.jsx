import { ArrowRight, BookOpen, BriefcaseBusiness, CheckCircle2, Link2, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import ChatInput from "./components/ChatInput.jsx";
import ChatWindow from "./components/ChatWindow.jsx";
import DataTable from "./components/DataTable.jsx";
import Header from "./components/Header.jsx";
import Sidebar from "./components/Sidebar.jsx";
import { fetchTable, fetchTables, streamChat } from "./lib/api.js";

let idCounter = 0;
const nextId = () => `m-${++idCounter}-${Date.now()}`;

const welcomePrompts = [
  {
    icon: BriefcaseBusiness,
    title: "Keep my career moving",
    prompt: "Show me my applications and what needs a follow-up.",
    tone: "lime",
  },
  {
    icon: BookOpen,
    title: "Pick up where I left off",
    prompt: "What have I saved to read recently?",
    tone: "violet",
  },
  {
    icon: CheckCircle2,
    title: "Find my next small win",
    prompt: "What todos should I focus on next?",
    tone: "blue",
  },
  {
    icon: Link2,
    title: "Save a useful idea",
    prompt: "Help me save a link for later.",
    tone: "amber",
  },
];

export default function App() {
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeTable, setActiveTable] = useState(null);
  const [tableOffset, setTableOffset] = useState(0);
  const [tableRefreshKey, setTableRefreshKey] = useState(0);
  const [tables, setTables] = useState([]);
  const [tableCounts, setTableCounts] = useState({});
  const [tableData, setTableData] = useState(null);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState("");
  const [catalogError, setCatalogError] = useState("");

  const selectedTable = useMemo(
    () => tables.find((table) => table.name === activeTable),
    [tables, activeTable],
  );

  const loadCatalog = useCallback(async () => {
    try {
      const result = await fetchTables();
      setTables(result);
      setTableCounts(
        Object.fromEntries(result.map((table) => [table.name, table.count])),
      );
      setCatalogError("");
    } catch (error) {
      setCatalogError(error.message);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const loadSelectedTable = useCallback(async (signal) => {
    if (!activeTable) return;
    setTableLoading(true);
    setTableError("");
    try {
      const result = await fetchTable(activeTable, { signal, offset: tableOffset });
      setTableData(result);
      setTableCounts((current) => ({ ...current, [activeTable]: result.total }));
    } catch (error) {
      if (error.name !== "AbortError") setTableError(error.message);
    } finally {
      if (!signal?.aborted) setTableLoading(false);
    }
  }, [activeTable, tableOffset]);

  useEffect(() => {
    if (!activeTable) {
      setTableData(null);
      setTableError("");
      return undefined;
    }
    const controller = new AbortController();
    setTableData(null);
    loadSelectedTable(controller.signal);
    return () => controller.abort();
  }, [activeTable, loadSelectedTable, tableRefreshKey]);

  const updateLastAssistant = (updater) => {
    setMessages((prev) => {
      const next = [...prev];
      const lastIdx = next.length - 1;
      if (lastIdx < 0 || next[lastIdx].role !== "assistant") return prev;
      next[lastIdx] = updater(next[lastIdx]);
      return next;
    });
  };

  const handleSend = useCallback(async (text) => {
    const userMsg = { id: nextId(), role: "user", content: text };
    const assistantMsg = {
      id: nextId(),
      role: "assistant",
      content: "",
      toolCalls: [],
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);
    setActiveTable(null);

    await streamChat(text, {
      onToken: (chunk) => {
        updateLastAssistant((m) => ({ ...m, content: m.content + chunk }));
      },
      onToolCall: (name) => {
        updateLastAssistant((m) => ({ ...m, toolCalls: [...m.toolCalls, name] }));
      },
      onDone: () => {
        updateLastAssistant((m) => ({ ...m, isStreaming: false }));
        setIsStreaming(false);
        loadCatalog();
      },
      onError: (err) => {
        updateLastAssistant((m) => ({
          ...m,
          content: m.content || `Something went wrong: ${err.message}`,
          isStreaming: false,
        }));
        setIsStreaming(false);
      },
    });
  }, [loadCatalog]);

  const handleNavigate = (tableName) => {
    setActiveTable(tableName);
    setTableOffset(0);
    setTableError("");
  };

  const handleRetryTable = () => {
    setTableRefreshKey((current) => current + 1);
  };

  const handlePageChange = (offset) => {
    setTableOffset(offset);
  };

  return (
    <div className="app-shell flex min-h-screen flex-col md:flex-row">
      <Sidebar
        activeTable={activeTable}
        onNavigate={handleNavigate}
        tableCounts={tableCounts}
        tables={tables}
      />
      <main className="workspace-main flex min-h-0 min-w-0 flex-1 flex-col">
        <Header
          activeTable={activeTable}
          onBack={() => handleNavigate(null)}
          onExplore={() => handleNavigate(tables[0]?.name ?? null)}
          table={tableData ?? selectedTable}
        />
        {activeTable ? (
          <div className="workspace-content flex-1">
            <div className="page-heading">
              <div>
                <div className="eyebrow"><span /> YOUR PERSONAL LIBRARY</div>
                <h2>{tableData?.label ?? selectedTable?.label ?? "Your records"}</h2>
                <p>{tableData?.description ?? selectedTable?.description}</p>
              </div>
              {tableData && (
                <div className="record-count">
                  <span>{tableData.total}</span>
                  <span>{tableData.total === 1 ? "record" : "records"} saved</span>
                </div>
              )}
            </div>
            <DataTable
              table={tableData}
              loading={tableLoading}
              error={tableError}
              offset={tableOffset}
              onPageChange={handlePageChange}
              onRefresh={handleRetryTable}
            />
          </div>
        ) : (
          <>
            {messages.length === 0 ? (
              <div className="chat-scroll flex-1 overflow-y-auto">
                <div className="welcome-wrap">
                  <div className="welcome-copy animate-enter">
                    <div className="eyebrow"><span /> YOUR DAY, WITH A LITTLE MORE CLARITY</div>
                    <h2>
                      Make space for
                      <br />
                      <span>what matters.</span>
                    </h2>
                    <p>
                      Your applications, good ideas, useful links, and next steps —
                      all in one thoughtful place.
                    </p>
                  </div>
                  <div className="prompt-grid animate-enter-delay">
                    {welcomePrompts.map(({ icon: Icon, title, prompt, tone }) => (
                      <button
                        type="button"
                        key={title}
                        onClick={() => handleSend(prompt)}
                        disabled={isStreaming}
                        className={`prompt-card prompt-${tone}`}
                      >
                        <span className="prompt-icon"><Icon size={16} /></span>
                        <span className="min-w-0 flex-1 text-left">
                          <span className="block text-xs font-semibold text-slate-200">{title}</span>
                          <span className="mt-1 block text-[11px] leading-relaxed text-slate-500">{prompt}</span>
                        </span>
                        <ArrowRight size={14} className="prompt-arrow shrink-0" />
                      </button>
                    ))}
                  </div>
                  {catalogError && (
                    <div className="catalog-notice">
                      <Sparkles size={13} /> Couldn’t load your table counts. Chat is still available.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <ChatWindow messages={messages} />
            )}
            <ChatInput onSend={handleSend} disabled={isStreaming} />
          </>
        )}
      </main>
    </div>
  );
}
