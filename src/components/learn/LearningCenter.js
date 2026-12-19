"use client";

import { useMemo, useState, useTransition } from "react";
import { BookOpen, Check, ExternalLink } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";
import { toggleLessonCompletion } from "../../../app/actions/learning";

const CATEGORIES = [
  ["all", "All topics"],
  ["quran", "Quran"],
  ["hadith", "Hadith"],
  ["seerah", "Seerah"],
  ["history", "Islamic history"],
  ["daily_knowledge", "Daily knowledge"],
];

export default function LearningCenter({ userName, materials, completedIds }) {
  const [category, setCategory] = useState("all");
  const [completed, setCompleted] = useState(() => new Set(completedIds));
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(
    () => category === "all" ? materials : materials.filter((item) => item.category === category),
    [materials, category]
  );
  const completionCount = materials.filter((item) => completed.has(item.id)).length;

  const toggleCompleted = (materialId) => {
    const wasCompleted = completed.has(materialId);
    setCompleted((current) => {
      const next = new Set(current);
      if (next.has(materialId)) next.delete(materialId);
      else next.add(materialId);
      return next;
    });
    setError("");

    startTransition(async () => {
      const result = await toggleLessonCompletion(materialId);
      if (result.error) {
        setError(result.error);
        setCompleted((current) => {
          const next = new Set(current);
          if (wasCompleted) next.add(materialId);
          else next.delete(materialId);
          return next;
        });
      }
    });
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="learn-page">
          <section className="learn-heading">
            <div><p className="section-kicker">Learn with sources</p><h1>Learning Center</h1><span>Lessons published with references for further reading.</span></div>
            <div className="learning-progress"><strong>{completionCount} / {materials.length}</strong><span>lessons completed</span></div>
          </section>

          <nav className="learn-categories" aria-label="Learning categories">
            {CATEGORIES.map(([key, label]) => (
              <button type="button" className={category === key ? "active" : ""} key={key} onClick={() => setCategory(key)}>{label}</button>
            ))}
          </nav>

          {error && <p className="learn-error" role="alert">{error}</p>}
          {filtered.length === 0 ? (
            <section className="learn-empty">
              <BookOpen size={34} />
              <h2>No published lessons yet</h2>
              <p>Lessons appear here after an administrator adds reading content and a source reference. No unverified lessons are preloaded.</p>
            </section>
          ) : (
            <section className="lesson-list">
              {filtered.map((lesson) => (
                <article className="lesson-card" key={lesson.id}>
                  <div className="lesson-card-heading">
                    <span className="lesson-category">{CATEGORIES.find(([key]) => key === lesson.category)?.[1]}</span>
                    <button
                      type="button"
                      className={completed.has(lesson.id) ? "lesson-complete completed" : "lesson-complete"}
                      disabled={isPending}
                      onClick={() => toggleCompleted(lesson.id)}
                    >
                      <Check size={14} /> {completed.has(lesson.id) ? "Completed" : "Mark complete"}
                    </button>
                  </div>
                  <h2>{lesson.title}</h2>
                  <p className="lesson-description">{lesson.description}</p>
                  <details className="lesson-reading">
                    <summary>Read lesson</summary>
                    <div className="lesson-content">{lesson.content}</div>
                  </details>
                  <a className="lesson-source" href={lesson.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={14} /> Source: {lesson.sourceTitle}
                  </a>
                </article>
              ))}
            </section>
          )}
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
