import { useState, useMemo, useEffect, createContext, useContext, useCallback } from "react";
import {
  NotebookPen, Sun, Moon, LayoutGrid, Plus, Search, X, Trash2, Clock,
  Eye, Pencil, AlertTriangle, FileText,
} from "lucide-react";

/* ---------------- constants ---------------- */
const CATEGORIES = [
  { key: "work", label: "Work", color: "#E0533D" },
  { key: "personal", label: "Personal", color: "#3D7AE0" },
  { key: "ideas", label: "Ideas", color: "#C9A23B" },
  { key: "tasks", label: "Tasks", color: "#3DAE7A" },
  { key: "journal", label: "Journal", color: "#9B5DE0" },
];
const getCategory = (key) => CATEGORIES.find((c) => c.key === key) || CATEGORIES[0];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------------- context (in-memory for preview) ---------------- */
const NotesContext = createContext(null);
function NotesProvider({ children }) {
  const [notes, setNotes] = useState([
    {
      id: uid(), title: "Welcome to Margin",
      content: "This is your **note workspace**.\n\n- Markdown is supported\n- Tag notes by category\n- Search instantly\n\nClick a card to edit, or hit *New note* to start.",
      tags: ["ideas"], color: "#C9A23B", timestamp: new Date().toISOString(),
    },
    {
      id: uid(), title: "Q3 planning",
      content: "# Goals\n\nShip the notes MVP, then layer in sync.\n\n## Next steps\n- Wire up auth\n- Add export to markdown",
      tags: ["work"], color: "#E0533D",
      timestamp: new Date(Date.now() - 3600_000).toISOString(),
    },
  ]);
  const createNote = useCallback(({ title, content, tags = [], color }) => {
    setNotes((p) => [{
      id: uid(), title: title.trim() || "Untitled", content: content || "",
      tags, color: color || "#E0533D", timestamp: new Date().toISOString(),
    }, ...p]);
  }, []);
  const updateNote = useCallback((id, patch) => {
    setNotes((p) => p.map((n) => n.id === id ? { ...n, ...patch, timestamp: new Date().toISOString() } : n));
  }, []);
  const deleteNote = useCallback((id) => setNotes((p) => p.filter((n) => n.id !== id)), []);
  const value = useMemo(() => ({ notes, createNote, updateNote, deleteNote }),
    [notes, createNote, updateNote, deleteNote]);
  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}
const useNotes = () => useContext(NotesContext);

/* ---------------- helpers ---------------- */
function formatDate(iso) {
  const d = new Date(iso), now = new Date(), diff = (now - d) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
function snippet(text, len = 140) {
  const clean = text.replace(/[#*_>`~\-]/g, "").replace(/\n+/g, " ").trim();
  return clean.length > len ? clean.slice(0, len) + "…" : clean;
}
function renderMarkdown(md) {
  let html = md.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  html = html
    .replace(/^### (.*)$/gm, "<h3>$1</h3>").replace(/^## (.*)$/gm, "<h2>$1</h2>")
    .replace(/^# (.*)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>").replace(/^\s*[-*] (.*)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>[\s\S]*?<\/li>)/g, "<ul>$1</ul>");
  return html.split(/\n{2,}/).map((b) =>
    /^<(h\d|ul|li)/.test(b.trim()) ? b : `<p>${b.replace(/\n/g, "<br/>")}</p>`).join("");
}

/* ---------------- SearchBar ---------------- */
function SearchBar({ value, onChange }) {
  return (
    <div className="relative w-full">
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search by title or content…"
        className="w-full rounded-xl border border-stone-200 bg-white/70 py-3 pl-11 pr-10 text-sm text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-stone-700 dark:bg-stone-800/60 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-orange-500 dark:focus:ring-orange-500/20" />
      {value && (
        <button onClick={() => onChange("")} aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-700">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

/* ---------------- Sidebar ---------------- */
function Sidebar({ activeFilter, onFilterChange, counts, total, theme, onToggleTheme, onNewNote }) {
  const FilterButton = ({ id, label, color, count }) => {
    const active = activeFilter === id;
    return (
      <button onClick={() => onFilterChange(id)}
        className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${active ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900" : "text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"}`}>
        <span className="flex items-center gap-2.5">
          {color ? <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} /> : <LayoutGrid size={15} />}
          {label}
        </span>
        <span className={`text-xs ${active ? "opacity-70" : "text-stone-400 dark:text-stone-500"}`}>{count}</span>
      </button>
    );
  };
  return (
    <aside className="flex h-full flex-col gap-6 p-5">
      <div className="flex items-center gap-2.5 px-1">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-orange-600 text-white"><NotebookPen size={18} /></div>
        <div>
          <h1 className="font-serif text-xl font-semibold leading-none text-stone-900 dark:text-white">Margin</h1>
          <p className="mt-0.5 text-[11px] text-stone-400 dark:text-stone-500">think in the margins</p>
        </div>
      </div>
      <button onClick={onNewNote}
        className="flex items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 active:scale-[0.98]">
        <Plus size={17} /> New note
      </button>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-600">Library</p>
        <FilterButton id="all" label="All notes" count={total} />
        <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-600">Categories</p>
        {CATEGORIES.map((c) => <FilterButton key={c.key} id={c.key} label={c.label} color={c.color} count={counts[c.key] || 0} />)}
      </nav>
      <button onClick={onToggleTheme}
        className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800">
        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        {theme === "dark" ? "Light mode" : "Dark mode"}
      </button>
    </aside>
  );
}

/* ---------------- NoteCard ---------------- */
function NoteCard({ note, onOpen, onDelete }) {
  const cat = getCategory(note.tags?.[0]);
  return (
    <article onClick={() => onOpen(note)}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-stone-200/60 dark:border-stone-700 dark:bg-stone-800/60 dark:hover:shadow-black/30">
      <span className="absolute left-0 top-0 h-full w-1" style={{ backgroundColor: note.color }} />
      <div className="mb-2 flex items-start justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
          style={{ backgroundColor: `${cat.color}1A`, color: cat.color }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cat.color }} />{cat.label}
        </span>
        <button onClick={(e) => { e.stopPropagation(); onDelete(note); }} aria-label="Delete note"
          className="rounded-lg p-1.5 text-stone-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 dark:text-stone-600 dark:hover:bg-red-500/10">
          <Trash2 size={16} />
        </button>
      </div>
      <h3 className="font-serif text-lg font-semibold leading-snug text-stone-900 dark:text-white">{note.title}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-stone-500 dark:text-stone-400">{snippet(note.content) || "No additional text"}</p>
      <div className="mt-4 flex items-center gap-1.5 text-[11px] text-stone-400 dark:text-stone-500">
        <Clock size={12} />{formatDate(note.timestamp)}
      </div>
    </article>
  );
}

/* ---------------- NoteEditor ---------------- */
function NoteEditor({ note, onSave, onClose }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0].key);
  const [mode, setMode] = useState("edit");
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (note) {
      setTitle(note.title === "Untitled" ? "" : note.title);
      setContent(note.content || ""); setCategory(note.tags?.[0] || CATEGORIES[0].key);
    } else { setTitle(""); setContent(""); setCategory(CATEGORIES[0].key); }
    setMode("edit"); setTouched(false);
  }, [note]);
  const titleEmpty = title.trim() === "";
  const handleSave = () => {
    setTouched(true);
    if (titleEmpty) return;
    const cat = getCategory(category);
    onSave({ title: title.trim(), content, tags: [category], color: cat.color });
  };
  return (
    <div className="fixed inset-0 z-40 flex items-stretch justify-center bg-stone-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl dark:bg-stone-900 sm:h-[85vh] sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5 dark:border-stone-800">
          <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
            <button onClick={() => setMode("edit")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${mode === "edit" ? "bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-white" : "text-stone-500 dark:text-stone-400"}`}>
              <Pencil size={13} /> Edit
            </button>
            <button onClick={() => setMode("preview")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${mode === "preview" ? "bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-white" : "text-stone-500 dark:text-stone-400"}`}>
              <Eye size={13} /> Preview
            </button>
          </div>
          <button onClick={onClose} aria-label="Close"
            className="rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {mode === "edit" ? (
            <>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Note title"
                className="w-full bg-transparent font-serif text-2xl font-semibold text-stone-900 outline-none placeholder:text-stone-300 dark:text-white dark:placeholder:text-stone-600" />
              {touched && titleEmpty && <p className="mt-1 text-xs font-medium text-red-500">A title is required.</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button key={c.key} onClick={() => setCategory(c.key)}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${category === c.key ? "border-transparent text-white" : "border-stone-200 text-stone-500 hover:border-stone-300 dark:border-stone-700 dark:text-stone-400"}`}
                    style={category === c.key ? { backgroundColor: c.color } : undefined}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: category === c.key ? "#fff" : c.color }} />{c.label}
                  </button>
                ))}
              </div>
              <textarea value={content} onChange={(e) => setContent(e.target.value)}
                placeholder="Start writing… Markdown supported (# heading, **bold**, *italic*, - list)"
                className="mt-5 min-h-[320px] w-full resize-none bg-transparent text-[15px] leading-relaxed text-stone-700 outline-none placeholder:text-stone-300 dark:text-stone-200 dark:placeholder:text-stone-600" />
            </>
          ) : (
            <article className="prose-preview"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(`# ${title || "Untitled"}\n\n${content || "_Nothing to preview yet._"}`) }} />
          )}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-stone-100 px-5 py-3.5 dark:border-stone-800">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">Cancel</button>
          <button onClick={handleSave} className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-orange-700 active:scale-[0.98]">{note ? "Save changes" : "Create note"}</button>
        </div>
      </div>
      <style>{`
        .prose-preview h1{font-family:Georgia,serif;font-size:1.875rem;font-weight:600;margin:0 0 .5rem}
        .prose-preview h2{font-family:Georgia,serif;font-size:1.4rem;font-weight:600;margin:1.2rem 0 .4rem}
        .prose-preview h3{font-size:1.1rem;font-weight:600;margin:1rem 0 .3rem}
        .prose-preview p{margin:0 0 .85rem;line-height:1.7}
        .prose-preview ul{margin:0 0 .85rem 1.1rem;list-style:disc}
        .prose-preview li{margin:.2rem 0;line-height:1.6}
        .prose-preview code{background:rgba(120,120,120,.15);padding:.1rem .35rem;border-radius:.3rem;font-size:.9em}
      `}</style>
    </div>
  );
}

/* ---------------- ConfirmDialog ---------------- */
function ConfirmDialog({ open, title, message, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-stone-800" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400"><AlertTriangle size={20} /></div>
        <h3 className="font-serif text-lg font-semibold text-stone-900 dark:text-white">{title}</h3>
        <p className="mt-1.5 text-sm text-stone-500 dark:text-stone-400">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700">Cancel</button>
          <button onClick={onConfirm} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700">Delete</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Dashboard ---------------- */
function Dashboard() {
  const { notes, createNote, updateNote, deleteNote } = useNotes();
  const [theme, setTheme] = useState("light");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeNote, setActiveNote] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);

  const counts = useMemo(() => {
    const c = {};
    for (const n of notes) { const k = n.tags?.[0]; if (k) c[k] = (c[k] || 0) + 1; }
    return c;
  }, [notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      const mf = filter === "all" || n.tags?.[0] === filter;
      const mq = !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
      return mf && mq;
    });
  }, [notes, query, filter]);

  const openNew = () => { setActiveNote(null); setEditorOpen(true); };
  const openExisting = (n) => { setActiveNote(n); setEditorOpen(true); };
  const handleSave = (data) => {
    if (activeNote) updateNote(activeNote.id, data); else createNote(data);
    setEditorOpen(false); setActiveNote(null);
  };
  const filterLabel = filter === "all" ? "All notes" : CATEGORIES.find((c) => c.key === filter)?.label || "Notes";

  return (
    <div className={theme === "dark" ? "dark" : ""}>
      <div className="flex h-screen overflow-hidden bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100" style={{ fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
        <div className="hidden w-64 shrink-0 border-r border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900 lg:block">
          <Sidebar activeFilter={filter} onFilterChange={setFilter} counts={counts} total={notes.length}
            theme={theme} onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")} onNewNote={openNew} />
        </div>
        <main className="flex flex-1 flex-col overflow-hidden">
          <header className="border-b border-stone-200 bg-white/70 px-5 py-4 backdrop-blur dark:border-stone-800 dark:bg-stone-900/70 sm:px-8">
            <div className="mx-auto flex max-w-5xl flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold">{filterLabel}</h2>
                  <p className="text-sm text-stone-400 dark:text-stone-500">{filtered.length} {filtered.length === 1 ? "note" : "notes"}</p>
                </div>
                <div className="flex gap-2 lg:hidden">
                  <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-700">{theme === "dark" ? "☀" : "☾"}</button>
                  <button onClick={openNew} className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white">+ New</button>
                </div>
              </div>
              <SearchBar value={query} onChange={setQuery} />
              <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
                {[{ key: "all", label: "All" }, ...CATEGORIES].map((c) => (
                  <button key={c.key} onClick={() => setFilter(c.key)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${filter === c.key ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900" : "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"}`}>{c.label}</button>
                ))}
              </div>
            </div>
          </header>
          <section className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
            <div className="mx-auto max-w-5xl">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="grid h-16 w-16 place-items-center rounded-2xl bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-600">{query ? <Search size={26} /> : <FileText size={26} />}</div>
                  <h3 className="mt-4 font-serif text-lg font-semibold">{query ? "No matching notes" : "No notes yet"}</h3>
                  <p className="mt-1 max-w-xs text-sm text-stone-400 dark:text-stone-500">{query ? "Try a different search term or clear the filter." : "Create your first note to get started."}</p>
                  {!query && <button onClick={openNew} className="mt-5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700">+ New note</button>}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filtered.map((n) => <NoteCard key={n.id} note={n} onOpen={openExisting} onDelete={setPendingDelete} />)}
                </div>
              )}
            </div>
          </section>
        </main>
        {editorOpen && <NoteEditor note={activeNote} onSave={handleSave} onClose={() => { setEditorOpen(false); setActiveNote(null); }} />}
        <ConfirmDialog open={!!pendingDelete} title="Delete this note?"
          message={`"${pendingDelete?.title}" will be permanently removed. This cannot be undone.`}
          onConfirm={() => { deleteNote(pendingDelete.id); setPendingDelete(null); }}
          onCancel={() => setPendingDelete(null)} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <NotesProvider>
      <Dashboard />
    </NotesProvider>
  );
}
