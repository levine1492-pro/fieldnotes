import { useState, useEffect, useRef, useCallback } from "react";

// ─── Storage ──────────────────────────────────────────────
const STORAGE_KEY = "fieldnotes_v1";

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveNotes(notes) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(notes)); } catch {}
}

function makeNote() {
  return {
    id: Date.now().toString(),
    title: "Untitled",
    body: "",
    tags: [],
    created: Date.now(),
    updated: Date.now(),
  };
}

function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// ─── Tag colors ───────────────────────────────────────────
const TAG_COLORS = [
  "#c2410c","#0369a1","#15803d","#7c3aed","#b45309","#be185d","#0f766e","#4338ca"
];
function tagColor(tag) {
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = tag.charCodeAt(i) + ((h << 5) - h);
  return TAG_COLORS[Math.abs(h) % TAG_COLORS.length];
}

// ─── Styles ───────────────────────────────────────────────
const F = {
  sans: "'DM Sans', 'Helvetica Neue', sans-serif",
  mono: "'DM Mono', 'Fira Mono', monospace",
  serif: "'Lora', Georgia, serif",
};

const C = {
  bg:      "#f5f0e8",
  paper:   "#fdfaf4",
  ink:     "#1c1410",
  ink2:    "#4a3f35",
  ink3:    "#8a7a6e",
  line:    "#e2d8cc",
  line2:   "#ccc0b0",
  accent:  "#c2410c",
  accentL: "#fff0e8",
  sel:     "#fff8f0",
};

const S = {
  app: {
    display: "flex",
    height: "100vh",
    background: C.bg,
    fontFamily: F.sans,
    color: C.ink,
    overflow: "hidden",
  },

  // Sidebar
  sidebar: {
    width: 260,
    flexShrink: 0,
    background: C.paper,
    borderRight: `1px solid ${C.line2}`,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  sideTop: {
    padding: "20px 16px 12px",
    borderBottom: `1px solid ${C.line}`,
  },
  appName: {
    fontFamily: F.serif,
    fontSize: 20,
    fontWeight: 700,
    color: C.ink,
    letterSpacing: -0.3,
    marginBottom: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  newBtn: {
    width: 28, height: 28,
    borderRadius: 6,
    background: C.accent,
    color: "#fff",
    border: "none",
    fontSize: 18,
    fontWeight: 300,
    cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center",
    lineHeight: 1,
    flexShrink: 0,
  },
  searchWrap: {
    position: "relative",
  },
  searchIcon: {
    position: "absolute",
    left: 10, top: "50%",
    transform: "translateY(-50%)",
    fontSize: 13,
    color: C.ink3,
    pointerEvents: "none",
  },
  searchInput: {
    width: "100%",
    padding: "8px 10px 8px 30px",
    background: C.bg,
    border: `1px solid ${C.line}`,
    borderRadius: 8,
    fontFamily: F.sans,
    fontSize: 13,
    color: C.ink,
    outline: "none",
  },

  // Tag filter
  tagFilter: {
    padding: "10px 16px",
    borderBottom: `1px solid ${C.line}`,
    display: "flex",
    gap: 6,
    flexWrap: "wrap",
  },
  tagChip: (active, color) => ({
    padding: "3px 9px",
    borderRadius: 20,
    fontSize: 11,
    fontFamily: F.mono,
    fontWeight: 500,
    cursor: "pointer",
    border: `1px solid ${active ? color : C.line2}`,
    background: active ? color + "22" : "transparent",
    color: active ? color : C.ink3,
    transition: "all .12s",
    userSelect: "none",
  }),

  // Note list
  noteList: {
    flex: 1,
    overflowY: "auto",
    padding: "8px 0",
  },
  noteItem: (active) => ({
    padding: "10px 16px",
    cursor: "pointer",
    background: active ? C.sel : "transparent",
    borderLeft: `3px solid ${active ? C.accent : "transparent"}`,
    transition: "all .1s",
  }),
  noteItemTitle: (active) => ({
    fontSize: 13,
    fontWeight: active ? 700 : 500,
    color: active ? C.ink : C.ink2,
    marginBottom: 3,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  }),
  noteItemMeta: {
    fontSize: 11,
    color: C.ink3,
    fontFamily: F.mono,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  noteItemPreview: {
    fontSize: 11,
    color: C.ink3,
    marginTop: 2,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  // Editor
  editor: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    background: C.paper,
  },
  editorTop: {
    padding: "16px 28px 0",
    borderBottom: `1px solid ${C.line}`,
  },
  titleInput: {
    width: "100%",
    background: "transparent",
    border: "none",
    outline: "none",
    fontFamily: F.serif,
    fontSize: 26,
    fontWeight: 700,
    color: C.ink,
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  editorMeta: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    paddingBottom: 12,
    flexWrap: "wrap",
  },
  metaDate: {
    fontSize: 11,
    fontFamily: F.mono,
    color: C.ink3,
  },
  tagRow: {
    display: "flex",
    gap: 6,
    flexWrap: "wrap",
    alignItems: "center",
  },
  tagPill: (color) => ({
    padding: "2px 8px",
    borderRadius: 20,
    fontSize: 11,
    fontFamily: F.mono,
    background: color + "18",
    color: color,
    border: `1px solid ${color}44`,
    display: "flex",
    alignItems: "center",
    gap: 4,
    cursor: "default",
  }),
  tagX: {
    cursor: "pointer",
    opacity: 0.6,
    fontSize: 10,
    lineHeight: 1,
  },
  addTagBtn: {
    padding: "2px 8px",
    borderRadius: 20,
    fontSize: 11,
    fontFamily: F.mono,
    background: "transparent",
    color: C.ink3,
    border: `1px dashed ${C.line2}`,
    cursor: "pointer",
    transition: "all .12s",
  },
  tagInputWrap: {
    position: "relative",
  },
  tagInput: {
    padding: "2px 8px",
    borderRadius: 20,
    fontSize: 11,
    fontFamily: F.mono,
    background: C.bg,
    color: C.ink,
    border: `1px solid ${C.line2}`,
    outline: "none",
    width: 90,
  },

  // Body textarea
  bodyWrap: {
    flex: 1,
    padding: "20px 28px",
    overflowY: "auto",
  },
  bodyInput: {
    width: "100%",
    height: "100%",
    minHeight: 300,
    background: "transparent",
    border: "none",
    outline: "none",
    fontFamily: F.serif,
    fontSize: 16,
    lineHeight: 1.85,
    color: C.ink2,
    resize: "none",
  },

  // Bottom bar
  bottomBar: {
    padding: "10px 28px",
    borderTop: `1px solid ${C.line}`,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    background: C.paper,
  },
  wordCount: {
    fontSize: 11,
    fontFamily: F.mono,
    color: C.ink3,
  },
  barActions: {
    display: "flex",
    gap: 8,
  },
  barBtn: (danger) => ({
    padding: "6px 14px",
    borderRadius: 6,
    fontSize: 12,
    fontFamily: F.sans,
    fontWeight: 600,
    border: `1px solid ${danger ? "#fca5a5" : C.line2}`,
    background: "transparent",
    color: danger ? "#dc2626" : C.ink2,
    cursor: "pointer",
    transition: "all .12s",
  }),
  exportBtn: {
    padding: "6px 14px",
    borderRadius: 6,
    fontSize: 12,
    fontFamily: F.sans,
    fontWeight: 600,
    border: "none",
    background: C.accent,
    color: "#fff",
    cursor: "pointer",
    transition: "all .12s",
  },

  // Empty state
  empty: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    color: C.ink3,
  },
  emptyIcon: { fontSize: 48, opacity: 0.2 },
  emptyText: { fontSize: 14, fontFamily: F.serif, fontStyle: "italic" },
  emptyBtn: {
    padding: "10px 24px",
    borderRadius: 8,
    background: C.accent,
    color: "#fff",
    border: "none",
    fontFamily: F.sans,
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    marginTop: 4,
  },

  // Saved indicator
  saved: (show) => ({
    fontSize: 11,
    fontFamily: F.mono,
    color: C.ink3,
    opacity: show ? 1 : 0,
    transition: "opacity .3s",
  }),
};

// ─── App ──────────────────────────────────────────────────
export default function FieldNotes() {
  const [notes,       setNotes]       = useState(() => loadNotes());
  const [activeId,    setActiveId]    = useState(null);
  const [search,      setSearch]      = useState("");
  const [filterTag,   setFilterTag]   = useState(null);
  const [addingTag,   setAddingTag]   = useState(false);
  const [tagDraft,    setTagDraft]    = useState("");
  const [savedFlash,  setSavedFlash]  = useState(false);
  const tagInputRef = useRef(null);
  const saveTimer   = useRef(null);

  // Auto-save whenever notes change
  useEffect(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveNotes(notes);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1200);
    }, 400);
  }, [notes]);

  // Active note
  const active = notes.find(n => n.id === activeId) || null;

  // All tags across all notes
  const allTags = [...new Set(notes.flatMap(n => n.tags))].sort();

  // Filtered list
  const filtered = notes
    .filter(n => {
      const q = search.toLowerCase();
      if (q && !n.title.toLowerCase().includes(q) && !n.body.toLowerCase().includes(q) && !n.tags.some(t => t.includes(q))) return false;
      if (filterTag && !n.tags.includes(filterTag)) return false;
      return true;
    })
    .sort((a, b) => b.updated - a.updated);

  // ── Mutations ─────────────────────────────────────────
  const newNote = useCallback(() => {
    const n = makeNote();
    setNotes(p => [n, ...p]);
    setActiveId(n.id);
  }, []);

  const updateNote = useCallback((id, patch) => {
    setNotes(p => p.map(n => n.id === id ? { ...n, ...patch, updated: Date.now() } : n));
  }, []);

  const deleteNote = useCallback((id) => {
    setNotes(p => p.filter(n => n.id !== id));
    setActiveId(null);
  }, []);

  const addTag = useCallback((id, tag) => {
    const t = tag.trim().toLowerCase().replace(/\s+/g, "-");
    if (!t) return;
    setNotes(p => p.map(n => n.id === id && !n.tags.includes(t) ? { ...n, tags: [...n.tags, t], updated: Date.now() } : n));
  }, []);

  const removeTag = useCallback((id, tag) => {
    setNotes(p => p.map(n => n.id === id ? { ...n, tags: n.tags.filter(t => t !== tag), updated: Date.now() } : n));
    if (filterTag === tag) setFilterTag(null);
  }, [filterTag]);

  // ── Export ────────────────────────────────────────────
  const exportNote = useCallback((note) => {
    const lines = [
      note.title,
      "=".repeat(note.title.length),
      "",
      `Created: ${formatDate(note.created)} ${formatTime(note.created)}`,
      `Updated: ${formatDate(note.updated)} ${formatTime(note.updated)}`,
      note.tags.length ? `Tags: ${note.tags.join(", ")}` : "",
      "",
      note.body,
    ].filter((l, i) => i < 6 || l !== "");
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `${note.title.replace(/\s+/g, "_") || "note"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const exportAll = useCallback(() => {
    const sections = notes.map(n =>
      [n.title, "=".repeat(n.title.length || 7), "", `${formatDate(n.updated)} · ${n.tags.join(", ")}`, "", n.body].join("\n")
    );
    const blob = new Blob([sections.join("\n\n" + "─".repeat(40) + "\n\n")], { type: "text/plain" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = "fieldnotes_export.txt";
    a.click();
    URL.revokeObjectURL(url);
  }, [notes]);

  // ── Tag input ─────────────────────────────────────────
  const commitTag = useCallback(() => {
    if (active && tagDraft.trim()) addTag(active.id, tagDraft);
    setTagDraft("");
    setAddingTag(false);
  }, [active, tagDraft, addTag]);

  useEffect(() => {
    if (addingTag && tagInputRef.current) tagInputRef.current.focus();
  }, [addingTag]);

  // Word count
  const wordCount = active ? active.body.trim().split(/\s+/).filter(Boolean).length : 0;

  // ─────────────────────────────────────────────────────
  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&family=Lora:ital,wght@0,600;0,700;1,400&display=swap" rel="stylesheet" />
      <div style={S.app}>

        {/* ── Sidebar ── */}
        <div style={S.sidebar}>
          <div style={S.sideTop}>
            <div style={S.appName}>
              Field Notes
              <button style={S.newBtn} onClick={newNote} title="New note">+</button>
            </div>
            <div style={S.searchWrap}>
              <span style={S.searchIcon}>⌕</span>
              <input
                style={S.searchInput}
                placeholder="Search notes…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Tag filter */}
          {allTags.length > 0 && (
            <div style={S.tagFilter}>
              {allTags.map(t => (
                <div
                  key={t}
                  style={S.tagChip(filterTag === t, tagColor(t))}
                  onClick={() => setFilterTag(filterTag === t ? null : t)}
                >
                  {t}
                </div>
              ))}
            </div>
          )}

          {/* Note list */}
          <div style={S.noteList}>
            {filtered.length === 0 && (
              <div style={{ padding: "20px 16px", fontSize: 12, color: C.ink3, fontStyle: "italic", fontFamily: F.serif }}>
                {search || filterTag ? "No notes match." : "No notes yet."}
              </div>
            )}
            {filtered.map(n => (
              <div key={n.id} style={S.noteItem(n.id === activeId)} onClick={() => setActiveId(n.id)}>
                <div style={S.noteItemTitle(n.id === activeId)}>{n.title || "Untitled"}</div>
                <div style={S.noteItemMeta}>
                  <span>{formatDate(n.updated)}</span>
                  {n.tags.length > 0 && (
                    <span style={{ color: tagColor(n.tags[0]) }}>#{n.tags[0]}{n.tags.length > 1 ? ` +${n.tags.length-1}` : ""}</span>
                  )}
                </div>
                {n.body && <div style={S.noteItemPreview}>{n.body.slice(0, 60)}</div>}
              </div>
            ))}
          </div>

          {/* Export all */}
          {notes.length > 0 && (
            <div style={{ padding: "10px 16px", borderTop: `1px solid ${C.line}` }}>
              <button
                style={{ ...S.barBtn(false), width: "100%", textAlign: "center", fontSize: 11 }}
                onClick={exportAll}
              >
                ↓ Export all notes (.txt)
              </button>
            </div>
          )}
        </div>

        {/* ── Editor ── */}
        <div style={S.editor}>
          {!active ? (
            <div style={S.empty}>
              <div style={S.emptyIcon}>📓</div>
              <div style={S.emptyText}>
                {notes.length === 0 ? "No notes yet" : "Select a note"}
              </div>
              <button style={S.emptyBtn} onClick={newNote}>+ New Note</button>
            </div>
          ) : (
            <>
              <div style={S.editorTop}>
                <input
                  style={S.titleInput}
                  value={active.title}
                  placeholder="Untitled"
                  onChange={e => updateNote(active.id, { title: e.target.value })}
                />
                <div style={S.editorMeta}>
                  <span style={S.metaDate}>
                    {formatDate(active.updated)} · {formatTime(active.updated)}
                  </span>
                  <div style={S.tagRow}>
                    {active.tags.map(t => (
                      <div key={t} style={S.tagPill(tagColor(t))}>
                        #{t}
                        <span style={S.tagX} onClick={() => removeTag(active.id, t)}>✕</span>
                      </div>
                    ))}
                    {addingTag ? (
                      <div style={S.tagInputWrap}>
                        <input
                          ref={tagInputRef}
                          style={S.tagInput}
                          value={tagDraft}
                          placeholder="tag name"
                          onChange={e => setTagDraft(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter") commitTag(); if (e.key === "Escape") { setAddingTag(false); setTagDraft(""); } }}
                          onBlur={commitTag}
                          maxLength={24}
                        />
                      </div>
                    ) : (
                      <button style={S.addTagBtn} onClick={() => setAddingTag(true)}>+ tag</button>
                    )}
                  </div>
                </div>
              </div>

              <div style={S.bodyWrap}>
                <textarea
                  style={S.bodyInput}
                  value={active.body}
                  placeholder="Start writing…"
                  onChange={e => updateNote(active.id, { body: e.target.value })}
                />
              </div>

              <div style={S.bottomBar}>
                <div style={S.wordCount}>
                  {wordCount} {wordCount === 1 ? "word" : "words"}
                  <span style={{ marginLeft: 12, ...S.saved(savedFlash) }}>✓ saved</span>
                </div>
                <div style={S.barActions}>
                  <button style={S.barBtn(true)} onClick={() => { if (confirm("Delete this note?")) deleteNote(active.id); }}>
                    Delete
                  </button>
                  <button style={S.exportBtn} onClick={() => exportNote(active)}>
                    ↓ Export .txt
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

      </div>
    </>
  );
}
