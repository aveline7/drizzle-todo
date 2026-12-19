"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Minus, Plus, RotateCcw, Trash2, Zap } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";
import {
  incrementDhikr,
  resetDhikr,
  createCustomDhikr,
  deleteCustomDhikr,
} from "../../../app/actions/dhikr";

export default function DhikrTracker({
  userName,
  presets,
  todayLogs,
  history,
  customEntries,
}) {
  const [activeKey, setActiveKey] = useState(presets[0]?.key);
  const [counts, setCounts] = useState(() => ({ ...todayLogs }));
  const [confirmReset, setConfirmReset] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const active = presets.find((preset) => preset.key === activeKey) || presets[0];
  const activeCount = counts[active?.key]?.count || 0;
  const progress = active
    ? Math.min(100, Math.round((activeCount / active.targetCount) * 100))
    : 0;

  const weekTotals = useMemo(() => {
    const totals = [];
    const today = new Date();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - offset);
      const iso = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Bishkek",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(date);
      const total = history
        .filter((row) => String(row.logDate).slice(0, 10) === iso)
        .reduce((sum, row) => sum + row.count, 0);
      totals.push({
        label: new Intl.DateTimeFormat("en", { weekday: "short" }).format(date),
        total,
      });
    }
    return totals;
  }, [history]);

  const increment = () => {
    if (!active || isPending) return;
    const previous = counts[active.key]?.count || 0;
    setCounts((current) => ({
      ...current,
      [active.key]: {
        count: previous + 1,
        completed: previous + 1 >= active.targetCount,
        targetCount: active.targetCount,
      },
    }));
    if ("vibrate" in navigator) navigator.vibrate(18);

    startTransition(async () => {
      const result = await incrementDhikr(active);
      if (result.error) {
        setError(result.error);
        setCounts((current) => ({
          ...current,
          [active.key]: { count: previous, completed: previous >= active.targetCount, targetCount: active.targetCount },
        }));
      }
    });
  };

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }

    startTransition(async () => {
      const result = await resetDhikr(active.key);
      if (result.error) setError(result.error);
      else {
        setCounts((current) => ({
          ...current,
          [active.key]: { count: 0, completed: false, targetCount: active.targetCount },
        }));
        setConfirmReset(false);
      }
    });
  };

  const addCustom = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const result = await createCustomDhikr({
        arabicText: formData.get("arabicText"),
        transliteration: formData.get("transliteration"),
        translation: formData.get("translation"),
        targetCount: formData.get("targetCount"),
      });
      if (result.error) setError(result.error);
      else {
        form.reset();
        setError("");
      }
    });
  };

  const removeCustom = (id) => {
    startTransition(async () => {
      const result = await deleteCustomDhikr(id);
      if (result.error) setError(result.error);
    });
  };

  const todayTotal = history
    .filter((row) => {
      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Bishkek",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
      return String(row.logDate).slice(0, 10) === today;
    })
    .reduce((sum, row) => sum + row.count, 0);
  const weeklyTotal = weekTotals.reduce((sum, day) => sum + day.total, 0);
  const maxWeek = Math.max(...weekTotals.map((day) => day.total), 1);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="dhikr-page">
          <section className="dhikr-header">
            <div>
              <p className="section-kicker">Dhikr & Remembrance</p>
              <h1>Digital Tasbih</h1>
            </div>
            <div className="dhikr-totals">
              <div><strong>{todayTotal}</strong><span>Today</span></div>
              <div><strong>{weeklyTotal}</strong><span>This week</span></div>
            </div>
          </section>

          <section className="dhikr-workspace">
            <aside className="dhikr-list">
              <h2>Dhikr Collection</h2>
              {presets.map((preset) => {
                const current = counts[preset.key]?.count || 0;
                return (
                  <button
                    type="button"
                    key={preset.key}
                    className={`dhikr-list-row ${activeKey === preset.key ? "active" : ""}`}
                    onClick={() => { setActiveKey(preset.key); setConfirmReset(false); setError(""); }}
                  >
                    <b>{preset.arabicText}</b>
                    <span>{preset.transliteration}</span>
                    <small>{current} / {preset.targetCount}</small>
                    {current >= preset.targetCount && <Check size={14} className="dhikr-complete" />}
                  </button>
                );
              })}

              <form className="custom-dhikr-form" onSubmit={addCustom}>
                <h3>Add custom Dhikr</h3>
                <input name="arabicText" aria-label="Arabic Dhikr" placeholder="Arabic phrase" required />
                <input name="transliteration" aria-label="Transliteration" placeholder="Transliteration" />
                <input name="translation" aria-label="Translation" placeholder="English translation" />
                <input name="targetCount" aria-label="Target count" type="number" min="1" max="100000" defaultValue="33" required />
                <button type="submit" disabled={isPending}><Plus size={15} /> Add</button>
              </form>
            </aside>

            <div className="tasbih-panel">
              {active && (
                <>
                  <div className="active-dhikr">
                    <b>{active.arabicText}</b>
                    <strong>{active.transliteration}</strong>
                    <span>{active.translation}</span>
                  </div>
                  <button
                    type="button"
                    className="tasbih-counter"
                    onClick={increment}
                    disabled={isPending}
                    aria-label={`Increment ${active.transliteration}`}
                  >
                    <span>{activeCount}</span>
                    <small>of {active.targetCount}</small>
                    <i style={{ "--dhikr-progress": `${progress * 3.6}deg` }} />
                  </button>
                  <div className="counter-actions">
                    <button type="button" onClick={increment} disabled={isPending}>
                      <Plus size={18} /> Increment
                    </button>
                    <button
                      type="button"
                      className={confirmReset ? "confirm-reset" : ""}
                      onClick={reset}
                      disabled={isPending}
                    >
                      {confirmReset ? <><Minus size={18} /> Confirm reset</> : <><RotateCcw size={18} /> Reset</>}
                    </button>
                  </div>
                  {confirmReset && (
                    <button type="button" className="cancel-reset" onClick={() => setConfirmReset(false)}>
                      Cancel
                    </button>
                  )}
                </>
              )}
              {error && <p className="dhikr-error" role="alert">{error}</p>}
            </div>

            <aside className="dhikr-history">
              <h2>Weekly Progress</h2>
              <div className="week-bars">
                {weekTotals.map((day) => (
                  <div key={day.label}>
                    <i style={{ height: `${Math.max(8, (day.total / maxWeek) * 82)}px` }} />
                    <span>{day.total}</span>
                    <small>{day.label}</small>
                  </div>
                ))}
              </div>

              <h2>Previous sessions</h2>
              <div className="dhikr-history-list">
                {history.length === 0 ? (
                  <p className="dhikr-empty">No Dhikr history yet.</p>
                ) : (
                  history.slice(0, 12).map((row) => (
                    <article key={row.id}>
                      <div>
                        <b>{row.arabicText}</b>
                        <span>{row.logDate} • {row.count} / {row.targetCount}</span>
                      </div>
                      {row.completed && <Check size={14} className="dhikr-complete" />}
                    </article>
                  ))
                )}
              </div>

              {customEntries.length > 0 && (
                <div className="custom-list">
                  <h2>Custom Dhikr</h2>
                  {customEntries.map((entry) => (
                    <button
                      type="button"
                      key={entry.id}
                      onClick={() => removeCustom(entry.id)}
                      aria-label={`Delete custom Dhikr ${entry.arabicText}`}
                    >
                      <span>{entry.arabicText}</span>
                      <Trash2 size={14} />
                    </button>
                  ))}
                </div>
              )}
            </aside>
          </section>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
