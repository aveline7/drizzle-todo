"use client";

import { useMemo, useState, useTransition } from "react";
import { BookOpen, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";
import {
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
} from "../../../app/actions/journal";

function todayInBishkek() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bishkek",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export default function JournalTracker({ userName, initialEntries }) {
  const [entries, setEntries] = useState(initialEntries);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return entries;
    return entries.filter((entry) =>
      `${entry.title} ${entry.content} ${entry.moodTag || ""}`.toLowerCase().includes(query)
    );
  }, [entries, search]);

  const submit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      title: data.get("title"),
      content: data.get("content"),
      entryDate: data.get("entryDate"),
      moodTag: data.get("moodTag"),
    };

    startTransition(async () => {
      const result = editing
        ? await updateJournalEntry(editing.id, input)
        : await createJournalEntry(input);
      if (result.error) {
        setError(result.error);
        return;
      }
      const entry = {
        id: result.entry.id,
        title: String(input.title).trim(),
        content: String(input.content).trim(),
        entryDate: input.entryDate,
        moodTag: String(input.moodTag || "").trim() || null,
      };
      setEntries((current) => editing
        ? current.map((item) => item.id === editing.id ? entry : item)
        : [entry, ...current]);
      setEditing(null);
      setError("");
      form.reset();
    });
  };

  const remove = (entry) => {
    if (!window.confirm("Delete this private journal entry?")) return;
    startTransition(async () => {
      const result = await deleteJournalEntry(entry.id);
      if (result.error) setError(result.error);
      else setEntries((current) => current.filter((item) => item.id !== entry.id));
    });
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="journal-page">
          <section className="journal-heading">
            <div>
              <p className="section-kicker">Private reflections</p>
              <h1>My Journal</h1>
              <span>Your notes are private to your account.</span>
            </div>
            <BookOpen size={28} />
          </section>
          <section className="journal-workspace">
            <form key={editing?.id || "new"} className="journal-editor" onSubmit={submit}>
              <h2>{editing ? "Edit entry" : "Write a reflection"}</h2>
              <label>
                Title
                <input name="title" maxLength="200" required defaultValue={editing?.title || ""} placeholder="A thought for today" />
              </label>
              <div className="journal-form-row">
                <label>
                  Date
                  <input name="entryDate" type="date" required defaultValue={editing?.entryDate || todayInBishkek()} />
                </label>
                <label>
                  Mood / tag
                  <input name="moodTag" maxLength="50" defaultValue={editing?.moodTag || ""} placeholder="Grateful, reflective..." />
                </label>
              </div>
              <label>
                Entry
                <textarea name="content" maxLength="20000" required defaultValue={editing?.content || ""} placeholder="Write your thoughts, gratitude or reflections..." />
              </label>
              {error && <p className="journal-error" role="alert">{error}</p>}
              <div className="journal-editor-actions">
                <button className="save-journal" type="submit" disabled={isPending}>
                  {editing ? <Pencil size={15} /> : <Plus size={15} />}
                  {isPending ? "Saving..." : editing ? "Update entry" : "Save entry"}
                </button>
                {editing && <button className="cancel-journal" type="button" onClick={() => { setEditing(null); setError(""); }}><X size={15} /> Cancel</button>}
              </div>
            </form>

            <section className="journal-history">
              <div className="journal-history-heading">
                <div><h2>Previous entries</h2><span>{entries.length} private entries</span></div>
                <label className="journal-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search journal" aria-label="Search journal entries" /></label>
              </div>
              {filtered.length === 0 ? (
                <div className="journal-empty">
                  <BookOpen size={28} />
                  <p>{search ? "No entries match your search." : "Your journal is ready."}</p>
                  <span>{search ? "Try another search." : "Write your first private reflection."}</span>
                </div>
              ) : (
                <div className="journal-entry-list">
                  {filtered.map((entry) => (
                    <article className="journal-entry" key={entry.id}>
                      <div className="journal-entry-date">{entry.entryDate}</div>
                      <div className="journal-entry-copy">
                        <div className="journal-entry-title"><h3>{entry.title}</h3>{entry.moodTag && <span>{entry.moodTag}</span>}</div>
                        <p>{entry.content}</p>
                      </div>
                      <div className="journal-entry-actions">
                        <button type="button" aria-label="Edit journal entry" onClick={() => { setEditing(entry); setError(""); }}><Pencil size={14} /></button>
                        <button type="button" aria-label="Delete journal entry" onClick={() => remove(entry)}><Trash2 size={14} /></button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </section>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
