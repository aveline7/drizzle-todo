"use client";

import { useMemo, useState, useTransition } from "react";
import { BookOpen, Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";
import {
  createQuranReading,
  deleteQuranReading,
  updateQuranReading,
} from "../../../app/actions/quran";

const TOTAL_QURAN_AYAHS = 6236;

export default function QuranTracker({ userName, surahs, initialRecords, dataError }) {
  const [records, setRecords] = useState(initialRecords);
  const [search, setSearch] = useState("");
  const [selectedSurah, setSelectedSurah] = useState(surahs[0]?.number || 1);
  const [editingId, setEditingId] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const surahMap = useMemo(
    () => new Map(surahs.map((surah) => [surah.number, surah])),
    [surahs]
  );

  const readAyahs = useMemo(() => {
    const ayahsBySurah = new Map();
    records.forEach((record) => {
      const ayahs = ayahsBySurah.get(record.surahNumber) || new Set();
      for (let ayah = record.startingAyah; ayah <= record.endingAyah; ayah += 1) {
        ayahs.add(ayah);
      }
      ayahsBySurah.set(record.surahNumber, ayahs);
    });
    return [...ayahsBySurah.values()].reduce(
      (total, ayahs) => total + ayahs.size,
      0
    );
  }, [records]);

  const completedSurahs = useMemo(() => {
    const completed = new Set();
    records.forEach((record) => {
      const surah = surahMap.get(record.surahNumber);
      if (record.completed || (surah && record.startingAyah === 1 && record.endingAyah >= surah.versesCount)) {
        completed.add(record.surahNumber);
      }
    });
    return completed;
  }, [records, surahMap]);

  const progress = Math.min(100, Math.round((readAyahs / TOTAL_QURAN_AYAHS) * 100));
  const filteredSurahs = surahs.filter((surah) =>
    `${surah.number} ${surah.name} ${surah.arabicName}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const selected = surahMap.get(Number(selectedSurah)) || surahs[0];

  const openCreate = (number = selectedSurah) => {
    setEditingId(null);
    setEditingRecord(null);
    setError("");
    setSelectedSurah(number);
  };

  const submitSession = (form) => {
    const formData = new FormData(form);
    const input = {
      surahNumber: Number(formData.get("surahNumber")),
      startingAyah: Number(formData.get("startingAyah")),
      endingAyah: Number(formData.get("endingAyah")),
      readingDate: String(formData.get("readingDate")),
      notes: String(formData.get("notes") || ""),
      completed: formData.get("completed") === "on",
    };

    startTransition(async () => {
      const result = editingId
        ? await updateQuranReading(editingId, input, surahs)
        : await createQuranReading(input, surahs);

      if (result.error) {
        setError(result.error);
        return;
      }

      const surah = surahMap.get(input.surahNumber);
      const record = {
        id: editingId || crypto.randomUUID(),
        surahNumber: input.surahNumber,
        surahName: surah.name,
        surahNameArabic: surah.arabicName,
        startingAyah: input.startingAyah,
        endingAyah: input.endingAyah,
        readingDate: input.readingDate,
        notes: input.notes || null,
        completed: input.completed,
      };

      setRecords((current) => editingId
        ? current.map((item) => item.id === editingId ? record : item)
        : [record, ...current]);
      form.reset();
      setEditingId(null);
      setEditingRecord(null);
      setError("");
    });
  };

  const editRecord = (record) => {
    setEditingId(record.id);
    setEditingRecord(record);
    setSelectedSurah(record.surahNumber);
    setError("");
  };

  const removeRecord = (id) => {
    startTransition(async () => {
      const result = await deleteQuranReading(id);
      if (result.error) setError(result.error);
      else setRecords((current) => current.filter((item) => item.id !== id));
    });
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="quran-page">
          <section className="quran-top">
            <div>
              <p className="section-kicker">Holy Quran</p>
              <h1>Reading Tracker</h1>
            </div>
            <div className="quran-progress-summary">
              <div className="quran-progress-ring" style={{ "--progress": `${progress * 3.6}deg` }}>
                <div><strong>{progress}%</strong></div>
              </div>
              <div>
                <strong>{readAyahs} Ayahs read</strong>
                <span>{completedSurahs.size} of 114 Surahs completed</span>
              </div>
            </div>
          </section>

          <section className="quran-workspace">
            <div className="surah-panel">
              <div className="quran-search">
                <Search size={17} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search 114 Surahs"
                  aria-label="Search Surahs"
                />
              </div>
              <div className="surah-list">
                {filteredSurahs.map((surah) => (
                  <button
                    type="button"
                    key={surah.number}
                    className={`surah-row ${selectedSurah === surah.number ? "selected" : ""}`}
                    onClick={() => openCreate(surah.number)}
                  >
                    <span className="surah-number">{surah.number}</span>
                    <span className="surah-name">
                      <strong>{surah.name}</strong>
                      <small>{surah.versesCount} Ayahs</small>
                    </span>
                    <b>{surah.arabicName}</b>
                    {completedSurahs.has(surah.number) && <Check size={15} className="surah-complete" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="reading-panel">
              {dataError && <p className="quran-error" role="alert">{dataError}</p>}
              <div className="reading-heading">
                <div>
                  <span>Selected Surah</span>
                  <h2>{selected?.name} <b>{selected?.arabicName}</b></h2>
                </div>
                <span>{selected?.versesCount} Ayahs</span>
              </div>

              <form
                className="reading-form"
                key={editingId || "create"}
                onSubmit={(event) => {
                  event.preventDefault();
                  submitSession(event.currentTarget);
                }}
              >
                <input type="hidden" name="surahNumber" value={selectedSurah} />
                <label>
                  Starting Ayah
                  <input name="startingAyah" type="number" min="1" max={selected?.versesCount} defaultValue={editingRecord?.startingAyah || 1} required />
                </label>
                <label>
                  Ending Ayah
                  <input name="endingAyah" type="number" min="1" max={selected?.versesCount} defaultValue={editingRecord?.endingAyah || selected?.versesCount} required />
                </label>
                <label>
                  Reading date
                  <input name="readingDate" type="date" defaultValue={editingRecord?.readingDate || new Date().toISOString().slice(0, 10)} required />
                </label>
                <label className="notes-field">
                  Personal notes
                  <textarea name="notes" maxLength="1000" defaultValue={editingRecord?.notes || ""} placeholder="Reflection or reminder..." />
                </label>
                <label className="complete-field">
                  <input name="completed" type="checkbox" defaultChecked={editingRecord?.completed || false} />
                  Mark Surah as completed
                </label>
                {error && <p className="quran-error" role="alert">{error}</p>}
                <button type="submit" disabled={isPending} className="save-reading">
                  {editingId ? <Pencil size={16} /> : <Plus size={16} />}
                  {isPending ? "Saving..." : editingId ? "Update reading" : "Save reading"}
                </button>
                {editingId && (
                  <button type="button" className="cancel-reading" onClick={() => { setEditingId(null); setEditingRecord(null); }}>
                    <X size={16} /> Cancel
                  </button>
                )}
              </form>

              <div className="recent-readings">
                <h3>Recent reading sessions</h3>
                {records.length === 0 ? (
                  <div className="quran-empty">
                    <BookOpen size={30} />
                    <p>No reading sessions yet.</p>
                    <span>Select a Surah and save your first session.</span>
                  </div>
                ) : (
                  <div className="reading-records">
                    {records.map((record) => (
                      <article className="reading-record" key={record.id}>
                        <div className="record-copy">
                          <strong>{record.surahName}</strong>
                          <b>{record.surahNameArabic}</b>
                          <span>Ayahs {record.startingAyah}-{record.endingAyah} • {record.readingDate}</span>
                          {record.notes && <p>{record.notes}</p>}
                        </div>
                        <div className="record-actions">
                          {record.completed && <Check size={15} className="record-complete" />}
                          <button type="button" onClick={() => editRecord(record)} aria-label={`Edit ${record.surahName}`}><Pencil size={15} /></button>
                          <button type="button" onClick={() => removeRecord(record.id)} aria-label={`Delete ${record.surahName}`}><Trash2 size={15} /></button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
