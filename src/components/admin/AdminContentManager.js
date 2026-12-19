"use client";

import { useState, useTransition } from "react";
import {
  BookOpen,
  CalendarPlus,
  Megaphone,
  Pencil,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import {
  cancelWebinar,
  createLearningMaterial,
  createSystemAnnouncement,
  createWebinar,
  updateLearningMaterial,
  updateWebinar,
} from "../../../app/actions/admin-content";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";

const CATEGORIES = [
  ["quran", "Quran"],
  ["hadith", "Hadith"],
  ["seerah", "Seerah"],
  ["history", "Islamic history"],
  ["daily_knowledge", "Daily Islamic knowledge"],
];

function bishkekInputDate(value) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bishkek",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}T${fields.hour}:${fields.minute}`;
}

function formatBishkekDate(value) {
  return new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Bishkek",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function AdminContentManager({
  userName,
  stats,
  users,
  initialMaterials,
  initialWebinars,
  initialAnnouncements,
}) {
  const [materials, setMaterials] = useState(initialMaterials);
  const [webinars, setWebinars] = useState(initialWebinars);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [editingLesson, setEditingLesson] = useState(null);
  const [editingWebinar, setEditingWebinar] = useState(null);
  const [lessonError, setLessonError] = useState("");
  const [webinarError, setWebinarError] = useState("");
  const [announcementError, setAnnouncementError] = useState("");
  const [isPending, startTransition] = useTransition();

  const submitLesson = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      category: data.get("category"),
      title: data.get("title"),
      description: data.get("description"),
      content: data.get("content"),
      sourceTitle: data.get("sourceTitle"),
      sourceUrl: data.get("sourceUrl"),
      published: data.get("published") === "on",
    };
    startTransition(async () => {
      const result = editingLesson
        ? await updateLearningMaterial(editingLesson.id, input)
        : await createLearningMaterial(input);
      if (result.error) {
        setLessonError(result.error);
        return;
      }
      setMaterials((current) => editingLesson
        ? current.map((item) => item.id === result.material.id ? result.material : item)
        : [result.material, ...current]);
      setEditingLesson(null);
      setLessonError("");
      form.reset();
    });
  };

  const submitWebinar = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      title: data.get("title"),
      description: data.get("description"),
      speaker: data.get("speaker"),
      startsAt: data.get("startsAt"),
      registrationUrl: data.get("registrationUrl"),
    };
    startTransition(async () => {
      const result = editingWebinar
        ? await updateWebinar(editingWebinar.id, input)
        : await createWebinar(input);
      if (result.error) {
        setWebinarError(result.error);
        return;
      }
      setWebinars((current) => editingWebinar
        ? current.map((event) => event.id === result.event.id ? result.event : event)
        : [...current, result.event].sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt)));
      setEditingWebinar(null);
      setWebinarError("");
      form.reset();
    });
  };

  const submitAnnouncement = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const result = await createSystemAnnouncement({
        title: data.get("title"),
        body: data.get("body"),
      });
      if (result.error) {
        setAnnouncementError(result.error);
        return;
      }
      setAnnouncements((current) => [result.announcement, ...current]);
      setAnnouncementError("");
      form.reset();
    });
  };

  const removeLesson = (material) => {
    if (!window.confirm(`Unpublish "${material.title}"? Existing reading completion records will be preserved.`)) return;
    startTransition(async () => {
      const result = await updateLearningMaterial(material.id, { ...material, published: false });
      if (result.error) setLessonError(result.error);
      else setMaterials((current) => current.map((item) => item.id === material.id ? result.material : item));
    });
  };

  const removeWebinar = (event) => {
    if (!window.confirm(`Cancel "${event.title}"? Existing registrations will be preserved.`)) return;
    startTransition(async () => {
      const result = await cancelWebinar(event.id);
      if (result.error) setWebinarError(result.error);
      else setWebinars((current) => current.map((item) => item.id === event.id
        ? { ...item, cancelledAt: new Date().toISOString() }
        : item));
    });
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="admin-dashboard-page">
          <header className="admin-content-heading">
            <p className="section-kicker">QALB Administration</p>
            <h1>Platform dashboard</h1>
            <p>Live totals from Neon. Personal user activity is shown only as aggregate counts.</p>
          </header>

          <section className="admin-stat-grid" aria-label="Platform overview">
            <article><UsersRound size={19} /><span>Registered users</span><strong>{stats.users}</strong></article>
            <article><BookOpen size={19} /><span>Published lessons</span><strong>{stats.publishedLessons}</strong></article>
            <article><CalendarPlus size={19} /><span>Scheduled webinars</span><strong>{stats.scheduledWebinars}</strong></article>
            <article><ShieldCheck size={19} /><span>Activity, last 7 days</span><strong>{stats.activityLast7Days}</strong><small>Recorded actions across QALB modules</small></article>
          </section>

          <section className="admin-users-panel">
            <div className="admin-section-heading"><h2><UsersRound size={17} /> Recent accounts</h2><span>Roles are visible to admins; no account credentials are shown.</span></div>
            {users.length === 0 ? <p className="admin-list-empty">No registered users.</p> : (
              <div className="admin-users-table-wrap">
                <table className="admin-users-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
                  <tbody>{users.map((user) => (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td><span className={`admin-role-badge ${user.role}`}>{user.role}</span></td>
                      <td>{formatBishkekDate(user.createdAt)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>

          <div className="admin-management-grid">
            <section className="admin-content-panel">
              <h2><BookOpen size={17} /> {editingLesson ? "Edit learning material" : "Publish a sourced lesson"}</h2>
              <p>Use reviewed content and cite a trustworthy HTTPS reference. Nothing is published automatically.</p>
              <form key={editingLesson?.id || "new-lesson"} className="admin-content-form" onSubmit={submitLesson}>
                <label>Category<select name="category" defaultValue={editingLesson?.category || "quran"}>{CATEGORIES.map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
                <label>Title<input name="title" maxLength="200" required defaultValue={editingLesson?.title || ""} /></label>
                <label>Short description<textarea name="description" maxLength="1000" required defaultValue={editingLesson?.description || ""} /></label>
                <label>Reading content<textarea name="content" maxLength="30000" required defaultValue={editingLesson?.content || ""} /></label>
                <label>Source name<input name="sourceTitle" maxLength="200" required defaultValue={editingLesson?.sourceTitle || ""} placeholder="e.g. Quran.com" /></label>
                <label>HTTPS source URL<input name="sourceUrl" type="url" required defaultValue={editingLesson?.sourceUrl || ""} placeholder="https://..." /></label>
                <label className="admin-publish-option"><input name="published" type="checkbox" defaultChecked={editingLesson?.published || false} /> Publish for learners now</label>
                {lessonError && <p className="admin-content-error" role="alert">{lessonError}</p>}
                <div className="admin-form-actions">
                  <button type="submit" disabled={isPending}>{isPending ? "Saving..." : editingLesson ? "Save changes" : "Save lesson"}</button>
                  {editingLesson && <button type="button" className="admin-secondary-button" onClick={() => { setEditingLesson(null); setLessonError(""); }}>Cancel edit</button>}
                </div>
              </form>
              <div className="admin-published-list">
                <h3>Learning material ({materials.length})</h3>
                {materials.map((material) => (
                  <article key={material.id}>
                    <span>{material.title} · {material.published ? "Published" : "Draft"}</span>
                    <div>
                      <button type="button" aria-label={`Edit ${material.title}`} disabled={isPending} onClick={() => { setEditingLesson(material); setLessonError(""); }}><Pencil size={14} /></button>
                      {material.published && <button type="button" aria-label={`Unpublish ${material.title}`} disabled={isPending} onClick={() => removeLesson(material)}><X size={14} /></button>}
                    </div>
                  </article>
                ))}
                {materials.length === 0 && <span className="admin-list-empty">No lessons have been created.</span>}
              </div>
            </section>

            <section className="admin-content-panel">
              <h2><CalendarPlus size={17} /> {editingWebinar ? "Edit webinar" : "Schedule a webinar"}</h2>
              <p>Enter confirmed event information. Event time is interpreted as Asia/Bishkek local time.</p>
              <form key={editingWebinar?.id || "new-webinar"} className="admin-content-form" onSubmit={submitWebinar}>
                <label>Title<input name="title" maxLength="200" required defaultValue={editingWebinar?.title || ""} /></label>
                <label>Description<textarea name="description" maxLength="3000" required defaultValue={editingWebinar?.description || ""} /></label>
                <label>Speaker<input name="speaker" maxLength="160" required defaultValue={editingWebinar?.speaker || ""} /></label>
                <label>Date and time (Asia/Bishkek)<input name="startsAt" type="datetime-local" required defaultValue={editingWebinar ? bishkekInputDate(editingWebinar.startsAt) : ""} /></label>
                <label>Registration/details URL (optional)<input name="registrationUrl" type="url" defaultValue={editingWebinar?.registrationUrl || ""} placeholder="https://..." /></label>
                {webinarError && <p className="admin-content-error" role="alert">{webinarError}</p>}
                <div className="admin-form-actions">
                  <button type="submit" disabled={isPending}>{isPending ? "Saving..." : editingWebinar ? "Save changes" : "Save webinar"}</button>
                  {editingWebinar && <button type="button" className="admin-secondary-button" onClick={() => { setEditingWebinar(null); setWebinarError(""); }}>Cancel edit</button>}
                </div>
              </form>
              <div className="admin-published-list">
                <h3>Webinars ({webinars.length})</h3>
                {webinars.map((event) => (
                  <article key={event.id}>
                    <span>{event.title} · {event.cancelledAt ? "Cancelled" : formatBishkekDate(event.startsAt)}</span>
                    {!event.cancelledAt && <div>
                      <button type="button" aria-label={`Edit ${event.title}`} disabled={isPending} onClick={() => { setEditingWebinar(event); setWebinarError(""); }}><Pencil size={14} /></button>
                      <button type="button" aria-label={`Cancel ${event.title}`} disabled={isPending} onClick={() => removeWebinar(event)}><X size={14} /></button>
                    </div>}
                  </article>
                ))}
                {webinars.length === 0 && <span className="admin-list-empty">No events have been scheduled.</span>}
              </div>
            </section>
          </div>

          <section className="admin-announcement-panel">
            <div className="admin-section-heading"><h2><Megaphone size={17} /> System announcement</h2><span>Delivered only to users who enabled announcements.</span></div>
            <form className="admin-announcement-form" onSubmit={submitAnnouncement}>
              <label>Title<input name="title" maxLength="200" required /></label>
              <label>Announcement<textarea name="body" maxLength="3000" required /></label>
              {announcementError && <p className="admin-content-error" role="alert">{announcementError}</p>}
              <button type="submit" disabled={isPending}>{isPending ? "Sending..." : "Publish announcement"}</button>
            </form>
            <div className="admin-announcement-history">
              <h3>Recent announcements</h3>
              {announcements.map((announcement) => (
                <article key={announcement.id}><strong>{announcement.title}</strong><span>{formatBishkekDate(announcement.createdAt)}</span><p>{announcement.body}</p></article>
              ))}
              {announcements.length === 0 && <span className="admin-list-empty">No announcements have been published.</span>}
            </div>
          </section>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
