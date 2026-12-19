"use client";

import { useState, useTransition } from "react";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  deleteAllReadNotifications,
  deleteNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../../app/actions/notifications";
import { useNotificationState } from "./NotificationProvider";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";

function formatTimestamp(value, timezone) {
  return new Intl.DateTimeFormat("en", {
    timeZone: timezone || "Asia/Bishkek",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function NotificationCenter({ userName, timezone, initialNotifications }) {
  const [items, setItems] = useState(initialNotifications);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const { pollError, refreshNotifications } = useNotificationState();
  const unreadCount = items.filter((item) => !item.readAt).length;

  const markRead = (item) => {
    if (item.readAt) return;
    setItems((current) => current.map((entry) =>
      entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry
    ));
    startTransition(async () => {
      const result = await markNotificationRead(item.id);
      if (result.error) {
        setError(result.error);
        setItems((current) => current.map((entry) =>
          entry.id === item.id ? { ...entry, readAt: null } : entry
        ));
      } else refreshNotifications();
    });
  };

  const markAllRead = () => {
    const oldItems = items;
    setItems((current) => current.map((item) => ({
      ...item,
      readAt: item.readAt || new Date().toISOString(),
    })));
    startTransition(async () => {
      const result = await markAllNotificationsRead();
      if (result.error) {
        setError(result.error);
        setItems(oldItems);
      } else refreshNotifications();
    });
  };

  const remove = (item) => {
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    startTransition(async () => {
      const result = await deleteNotifications([item.id]);
      if (result.error) {
        setError(result.error);
        setItems((current) => [...current, item].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        ));
      } else refreshNotifications();
    });
  };

  const removeRead = () => {
    const removed = items.filter((item) => item.readAt);
    setItems((current) => current.filter((item) => !item.readAt));
    startTransition(async () => {
      const result = await deleteAllReadNotifications();
      if (result.error) {
        setError(result.error);
        setItems((current) => [...current, ...removed].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        ));
      } else refreshNotifications();
    });
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="notifications-page">
          <section className="notifications-heading">
            <div>
              <p className="section-kicker">Your updates</p>
              <h1>Notifications</h1>
              <span>{unreadCount} unread notification{unreadCount === 1 ? "" : "s"}</span>
            </div>
            <Bell size={28} />
          </section>

          <div className="notifications-toolbar">
            <button type="button" onClick={markAllRead} disabled={!unreadCount || isPending}>
              <CheckCheck size={15} /> Mark all as read
            </button>
            <button type="button" onClick={removeRead} disabled={!items.some((item) => item.readAt) || isPending}>
              <Trash2 size={15} /> Clear read
            </button>
          </div>

          {(error || pollError) && <p className="notifications-error" role="alert">{error || pollError}</p>}
          {items.length === 0 ? (
            <section className="notifications-empty">
              <Bell size={34} />
              <h2>You&apos;re all caught up</h2>
              <p>Notifications appear here when an enabled reminder is due or an administrator sends an announcement.</p>
              <Link href="/settings">Manage notification preferences</Link>
            </section>
          ) : (
            <section className="notification-list" aria-label="Your notifications">
              {items.map((item) => (
                <article className={`notification-item ${item.readAt ? "read" : "unread"}`} key={item.id}>
                  <span className="notification-status" aria-hidden="true" />
                  <div className="notification-copy">
                    <div className="notification-title-row">
                      <h2>{item.title}</h2>
                      <span className={`notification-category ${item.category}`}>{item.category}</span>
                    </div>
                    <p>{item.body}</p>
                    <time dateTime={new Date(item.createdAt).toISOString()}>{formatTimestamp(item.createdAt, timezone)}</time>
                  </div>
                  <div className="notification-item-actions">
                    {item.link && <Link href={item.link} aria-label={`Open ${item.title}`}>Open</Link>}
                    {!item.readAt && (
                      <button type="button" aria-label={`Mark ${item.title} as read`} onClick={() => markRead(item)} disabled={isPending}>
                        <Check size={15} />
                      </button>
                    )}
                    <button type="button" aria-label={`Delete ${item.title}`} onClick={() => remove(item)} disabled={isPending}>
                      <Trash2 size={15} />
                    </button>
                  </div>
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
