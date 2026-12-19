"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";
import {
  createFastingRecord,
  deleteFastingRecord,
  updateFastingRecord,
} from "../../../app/actions/fasting";

function normalizeDate(value) {
  if (!value) return "";
  const text = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : "";
}

export default function FastingTracker({
  userName,
  initialRecords,
  hijriDate,
  ramadanYear,
  ramadanStart,
  ramadanDays,
  city,
  calendarError,
}) {
  const [records, setRecords] = useState(initialRecords);
  const [editingId, setEditingId] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const completedRamadan = records.filter(
    (record) => record.completed && record.fastingType === "ramadan"
  ).length;
  const voluntary = records.filter((record) => record.fastingType === "voluntary").length;
  const qada = records.filter((record) => record.fastingType === "qada").length;
  const progress = Math.min(100, Math.round((completedRamadan / 30) * 100));

  const selectedDate = editingRecord
    ? normalizeDate(editingRecord.fastingDate)
    : new Date().toISOString().slice(0, 10);

  const submitRecord = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const input = {
      fastingDate: String(formData.get("fastingDate")),
      fastingType: String(formData.get("fastingType")),
      completed: formData.get("completed") !== "missed",
      notes: String(formData.get("notes") || ""),
    };

    startTransition(async () => {
      const result = editingId
        ? await updateFastingRecord(editingId, input)
        : await createFastingRecord(input);

      if (result.error) {
        setError(result.error);
        return;
      }

      const record = {
        id: result.record.id || editingId || crypto.randomUUID(),
        fastingDate: input.fastingDate,
        fastingType: input.fastingType,
        completed: input.completed,
        notes: input.notes,
      };

      setRecords((current) => editingId
        ? current.map((item) => item.id === editingId ? record : item)
        : [record, ...current]);
      setEditingId(null);
      setEditingRecord(null);
      setError("");
      form.reset();
    });
  };

  const editRecord = (record) => {
    setEditingId(record.id);
    setEditingRecord(record);
    setError("");
  };

  const removeRecord = (id) => {
    startTransition(async () => {
      const result = await deleteFastingRecord(id);
      if (result.error) setError(result.error);
      else setRecords((current) => current.filter((item) => item.id !== id));
    });
  };

  const dateLabel = useMemo(
    () => new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Bishkek",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(`${selectedDate}T12:00:00+06:00`)),
    [selectedDate]
  );

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="fasting-page">
          <section className="fasting-header">
            <div>
              <p className="section-kicker">Ramadan & Fasting</p>
              <h1>Fasting Tracker</h1>
            </div>
            <div className="hijri-date">
              <strong>{hijriDate || "Hijri date unavailable"}</strong>
              <span>{dateLabel}</span>
            </div>
          </section>

          <section className="fasting-stats">
            <article>
              <span>Ramadan progress</span>
              <strong>{completedRamadan} / 30</strong>
              <div><i style={{ width: `${progress}%` }} /></div>
            </article>
            <article><span>Completed Ramadan</span><strong>{completedRamadan}</strong></article>
            <article><span>Voluntary fasts</span><strong>{voluntary}</strong></article>
            <article><span>Qada remaining</span><strong>{qada}</strong></article>
          </section>

          <section className="fasting-workspace">
            <div className="fasting-form-panel">
              <h2>{editingId ? "Edit fasting record" : "Record a fasting day"}</h2>
              <form key={editingId || "create"} onSubmit={submitRecord} className="fasting-form">
                <label>
                  Fasting date
                  <input
                    name="fastingDate"
                    type="date"
                    defaultValue={editingRecord ? normalizeDate(editingRecord.fastingDate) : new Date().toISOString().slice(0, 10)}
                    required
                  />
                </label>
                <label>
                  Fasting type
                  <select name="fastingType" defaultValue={editingRecord?.fastingType || "ramadan"}>
                    <option value="ramadan">Ramadan fast</option>
                    <option value="voluntary">Voluntary fast</option>
                    <option value="qada">Missed / Qada</option>
                  </select>
                </label>
                <label>
                  Status
                  <select name="completed" defaultValue={editingRecord?.completed === false ? "missed" : "completed"}>
                    <option value="completed">Completed</option>
                    <option value="missed">Missed / not completed</option>
                  </select>
                </label>
                <label className="fasting-notes">
                  Notes
                  <textarea name="notes" maxLength="1000" defaultValue={editingRecord?.notes || ""} placeholder="Optional reflection or reminder..." />
                </label>
                {error && <p className="fasting-error" role="alert">{error}</p>}
                <button type="submit" className="save-fasting" disabled={isPending}>
                  {editingId ? <Pencil size={16} /> : <Plus size={16} />}
                  {isPending ? "Saving..." : editingId ? "Update record" : "Save fasting day"}
                </button>
                {editingId && (
                  <button type="button" className="cancel-fasting" onClick={() => { setEditingId(null); setEditingRecord(null); }}>
                    <X size={16} /> Cancel
                  </button>
                )}
              </form>
            </div>

            <div className="fasting-calendar">
              <div className="calendar-heading">
                <div>
                  <h2>Ramadan Calendar</h2>
                  <span>{ramadanStart ? `Calculated 30-day calendar • ${ramadanStart} • ${ramadanYear} AH` : "Calendar unavailable"}</span>
                </div>
                <b>{city}</b>
              </div>
              {calendarError && <p className="fasting-error">{calendarError}</p>}
              <div className="calendar-grid">
                {ramadanDays.map((day) => {
                  const recorded = records.find((record) => normalizeDate(record.fastingDate) === day.isoDate);
                  return (
                    <article
                      className={recorded?.completed ? "fasting-day recorded" : "fasting-day"}
                      key={day.isoDate}
                    >
                      <span>Day {day.hijriDay}</span>
                      <strong>{day.isoDate.slice(5)}</strong>
                      {recorded?.completed && <Check size={14} />}
                      <small>Suhoor {day.suhoor || "—"}</small>
                      <small>Iftar {day.iftar || "—"}</small>
                    </article>
                  );
                })}
              </div>
              <p className="calendar-disclaimer">
                Calculated Islamic dates and prayer times are provided for planning.
                Confirm local Ramadan dates and fasting times with your local authority.
              </p>
            </div>
          </section>

          <section className="fasting-history">
            <div className="history-heading"><h2>Fasting history</h2><span>{records.length} records</span></div>
            {records.length === 0 ? (
              <div className="fasting-empty">No fasting records yet. Save your first fasting day.</div>
            ) : (
              <div className="fasting-records">
                {records.map((record) => (
                  <article key={record.id}>
                    <div className={`record-status ${record.completed ? "complete" : "missed"}`}>
                      {record.completed ? <Check size={15} /> : "!"}
                    </div>
                    <div className="record-info">
                      <strong>{normalizeDate(record.fastingDate)}</strong>
                      <span>{record.fastingType === "qada" ? "Missed / Qada" : record.fastingType === "voluntary" ? "Voluntary" : "Ramadan"}</span>
                      {record.notes && <p>{record.notes}</p>}
                    </div>
                    <div className="record-actions">
                      <button type="button" onClick={() => editRecord(record)} aria-label="Edit fasting record"><Pencil size={15} /></button>
                      <button type="button" onClick={() => removeRecord(record.id)} aria-label="Delete fasting record"><Trash2 size={15} /></button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
