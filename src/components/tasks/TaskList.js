"use client";

import { useState } from "react";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";

export default function TaskList({ tasks }) {
  const [items, setItems] = useState(tasks);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header />
        <main className="dashboard tasks-page">
          <section className="card tasks-panel">
            <div className="card-heading"><h1>My Tasks</h1><span>{items.length} tasks</span></div>
            {items.length === 0 ? (
              <div className="empty-state">No tasks yet. Add a new task to begin.</div>
            ) : (
              <div className="task-list">
                {items.map((task) => (
                  <button
                    className={`task-row ${task.completed ? "completed" : ""}`}
                    key={task.id}
                    type="button"
                    onClick={() => setItems((current) => current.map((item) => item.id === task.id ? { ...item, completed: !item.completed } : item))}
                  >
                    <span className="task-check">{task.completed ? "✓" : ""}</span>
                    <span>{task.title}</span>
                    <small>{task.category}</small>
                  </button>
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
