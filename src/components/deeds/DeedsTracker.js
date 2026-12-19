"use client";

import { useMemo, useState, useTransition } from "react";
import { Heart, Pencil, Plus, Trash2, X } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";
import {
  createDeed,
  updateDeed,
  deleteDeed,
  createDonation,
  updateDonation,
  deleteDonation,
} from "../../../app/actions/deeds";

const CATEGORIES = [
  ["helping", "Helping others"],
  ["charity", "Charity"],
  ["kindness", "Kindness"],
  ["family", "Family"],
  ["knowledge", "Knowledge & learning"],
  ["worship", "Worship"],
  ["other", "Other good deed"],
];
const CURRENCIES = ["KGS", "USD", "EUR", "GBP", "SAR", "AED", "TRY", "UZS", "KZT"];

function todayInBishkek() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bishkek",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function dateOnly(value) {
  return String(value || "").slice(0, 10);
}

function formatAmount(amount, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export default function DeedsTracker({ userName, initialDeeds, initialDonations }) {
  const [deedRecords, setDeedRecords] = useState(initialDeeds);
  const [donationRecords, setDonationRecords] = useState(initialDonations);
  const [mode, setMode] = useState("deed");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const today = todayInBishkek();
  const currentMonth = today.slice(0, 7);

  const stats = useMemo(() => {
    const daily = deedRecords.filter((record) => dateOnly(record.deedDate) === today).length;
    const monthly = deedRecords.filter((record) => dateOnly(record.deedDate).startsWith(currentMonth)).length;
    const donationTotals = new Map();
    donationRecords
      .filter((record) => dateOnly(record.donationDate).startsWith(currentMonth))
      .forEach((record) => {
        donationTotals.set(
          record.currency,
          (donationTotals.get(record.currency) || 0) + Number(record.amount)
        );
      });
    return { daily, monthly, donationTotals: [...donationTotals.entries()] };
  }, [deedRecords, donationRecords, today, currentMonth]);

  const clearEditor = () => {
    setEditing(null);
    setError("");
  };

  const submitDeed = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      category: data.get("category"),
      description: data.get("description"),
      deedDate: data.get("deedDate"),
      notes: data.get("notes"),
    };

    startTransition(async () => {
      const result = editing?.type === "deed"
        ? await updateDeed(editing.id, input)
        : await createDeed(input);
      if (result.error) {
        setError(result.error);
        return;
      }
      const row = {
        id: result.record.id,
        category: input.category,
        description: String(input.description).trim(),
        deedDate: input.deedDate,
        notes: String(input.notes || "").trim() || null,
      };
      setDeedRecords((current) => editing
        ? current.map((item) => item.id === editing.id ? row : item)
        : [row, ...current]);
      clearEditor();
      form.reset();
    });
  };

  const submitDonation = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      amount: data.get("amount"),
      currency: data.get("currency"),
      donationDate: data.get("donationDate"),
      description: data.get("description"),
    };

    startTransition(async () => {
      const result = editing?.type === "donation"
        ? await updateDonation(editing.id, input)
        : await createDonation(input);
      if (result.error) {
        setError(result.error);
        return;
      }
      const row = {
        id: result.record.id,
        amount: input.amount,
        currency: String(input.currency).toUpperCase(),
        donationDate: input.donationDate,
        description: String(input.description || "").trim() || null,
      };
      setDonationRecords((current) => editing
        ? current.map((item) => item.id === editing.id ? row : item)
        : [row, ...current]);
      clearEditor();
      form.reset();
    });
  };

  const startEditDeed = (record) => {
    setMode("deed");
    setEditing({ type: "deed", ...record });
    setError("");
  };

  const startEditDonation = (record) => {
    setMode("donation");
    setEditing({ type: "donation", ...record });
    setError("");
  };

  const removeDeed = (record) => {
    if (!window.confirm("Delete this good deed record?")) return;
    startTransition(async () => {
      const result = await deleteDeed(record.id);
      if (result.error) setError(result.error);
      else setDeedRecords((current) => current.filter((item) => item.id !== record.id));
    });
  };

  const removeDonation = (record) => {
    if (!window.confirm("Delete this Sadaqah record?")) return;
    startTransition(async () => {
      const result = await deleteDonation(record.id);
      if (result.error) setError(result.error);
      else setDonationRecords((current) => current.filter((item) => item.id !== record.id));
    });
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="deeds-page">
          <section className="deeds-heading">
            <div>
              <p className="section-kicker">Sadaqah & Good Deeds</p>
              <h1>Every good deed counts</h1>
              <span>Keep a private record of the kindness and charity you share.</span>
            </div>
            <Heart size={30} />
          </section>

          <section className="deeds-stats">
            <article><span>Deeds today</span><strong>{stats.daily}</strong></article>
            <article><span>Deeds this month</span><strong>{stats.monthly}</strong></article>
            <article className="donation-summary">
              <span>Sadaqah this month</span>
              {stats.donationTotals.length ? stats.donationTotals.map(([currency, amount]) => (
                <strong key={currency}>{formatAmount(amount, currency)}</strong>
              )) : <strong>—</strong>}
            </article>
          </section>

          <div className="deeds-content">
            <section className="deed-editor">
              <div className="editor-tabs">
                <button
                  type="button"
                  className={mode === "deed" ? "selected" : ""}
                  onClick={() => { setMode("deed"); setEditing(null); setError(""); }}
                >
                  Good deed
                </button>
                <button
                  type="button"
                  className={mode === "donation" ? "selected" : ""}
                  onClick={() => { setMode("donation"); setEditing(null); setError(""); }}
                >
                  Sadaqah
                </button>
              </div>

              {mode === "deed" ? (
                <form key={`deed-${editing?.id || "new"}`} onSubmit={submitDeed} className="deed-form">
                  <h2>{editing?.type === "deed" ? "Edit good deed" : "Record a good deed"}</h2>
                  <label>
                    Category
                    <select name="category" defaultValue={editing?.type === "deed" ? editing.category : "kindness"}>
                      {CATEGORIES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                    </select>
                  </label>
                  <label>
                    What did you do?
                    <input name="description" maxLength="500" required defaultValue={editing?.type === "deed" ? editing.description : ""} placeholder="Describe your good deed" />
                  </label>
                  <label>
                    Date
                    <input name="deedDate" type="date" required defaultValue={editing?.type === "deed" ? dateOnly(editing.deedDate) : today} />
                  </label>
                  <label>
                    Notes (optional)
                    <textarea name="notes" maxLength="1000" defaultValue={editing?.type === "deed" ? editing.notes || "" : ""} placeholder="A private reflection..." />
                  </label>
                  {error && <p className="deeds-error" role="alert">{error}</p>}
                  <div className="editor-actions">
                    <button className="save-deed" type="submit" disabled={isPending}>
                      {editing?.type === "deed" ? <Pencil size={15} /> : <Plus size={15} />}
                      {isPending ? "Saving..." : editing?.type === "deed" ? "Update deed" : "Save deed"}
                    </button>
                    {editing && <button type="button" className="cancel-deed" onClick={clearEditor}><X size={15} /> Cancel</button>}
                  </div>
                </form>
              ) : (
                <form key={`donation-${editing?.id || "new"}`} onSubmit={submitDonation} className="deed-form">
                  <h2>{editing?.type === "donation" ? "Edit Sadaqah" : "Record Sadaqah"}</h2>
                  <div className="amount-fields">
                    <label>
                      Amount
                      <input name="amount" inputMode="decimal" pattern="[0-9]+([.][0-9]{1,2})?" required defaultValue={editing?.type === "donation" ? editing.amount : ""} placeholder="0.00" />
                    </label>
                    <label>
                      Currency
                      <select name="currency" defaultValue={editing?.type === "donation" ? editing.currency : "KGS"}>
                        {CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}
                      </select>
                    </label>
                  </div>
                  <label>
                    Donation date
                    <input name="donationDate" type="date" required defaultValue={editing?.type === "donation" ? dateOnly(editing.donationDate) : today} />
                  </label>
                  <label>
                    Description (optional)
                    <input name="description" maxLength="500" defaultValue={editing?.type === "donation" ? editing.description || "" : ""} placeholder="Optional note, e.g. food donation" />
                  </label>
                  <p className="privacy-note">No bank or financial account information is requested or stored.</p>
                  {error && <p className="deeds-error" role="alert">{error}</p>}
                  <div className="editor-actions">
                    <button className="save-deed" type="submit" disabled={isPending}>
                      {editing?.type === "donation" ? <Pencil size={15} /> : <Plus size={15} />}
                      {isPending ? "Saving..." : editing?.type === "donation" ? "Update donation" : "Save Sadaqah"}
                    </button>
                    {editing && <button type="button" className="cancel-deed" onClick={clearEditor}><X size={15} /> Cancel</button>}
                  </div>
                </form>
              )}
            </section>

            <div className="deeds-history">
              <section className="history-card">
                <div className="deeds-section-title"><h2>Recent good deeds</h2><span>{deedRecords.length} records</span></div>
                {deedRecords.length === 0 ? (
                  <div className="deeds-empty">Your deed history will appear here after you add a record.</div>
                ) : deedRecords.slice(0, 30).map((record) => (
                  <article className="deed-row" key={record.id}>
                    <div className="deed-marker"><Heart size={15} /></div>
                    <div className="deed-copy">
                      <strong>{record.description}</strong>
                      <span>{CATEGORIES.find(([key]) => key === record.category)?.[1] || "Good deed"} · {dateOnly(record.deedDate)}</span>
                      {record.notes && <p>{record.notes}</p>}
                    </div>
                    <div className="deed-row-actions">
                      <button type="button" onClick={() => startEditDeed(record)} aria-label="Edit deed"><Pencil size={14} /></button>
                      <button type="button" onClick={() => removeDeed(record)} aria-label="Delete deed"><Trash2 size={14} /></button>
                    </div>
                  </article>
                ))}
              </section>

              <section className="history-card donation-history">
                <div className="deeds-section-title"><h2>Sadaqah history</h2><span>{donationRecords.length} records</span></div>
                {donationRecords.length === 0 ? (
                  <div className="deeds-empty">Private donation records will appear here.</div>
                ) : donationRecords.slice(0, 30).map((record) => (
                  <article className="deed-row" key={record.id}>
                    <div className="deed-marker gold"><Heart size={15} /></div>
                    <div className="deed-copy">
                      <strong>{formatAmount(record.amount, record.currency)}</strong>
                      <span>{dateOnly(record.donationDate)}{record.description ? ` · ${record.description}` : ""}</span>
                    </div>
                    <div className="deed-row-actions">
                      <button type="button" onClick={() => startEditDonation(record)} aria-label="Edit donation"><Pencil size={14} /></button>
                      <button type="button" onClick={() => removeDonation(record)} aria-label="Delete donation"><Trash2 size={14} /></button>
                    </div>
                  </article>
                ))}
              </section>
            </div>
          </div>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
