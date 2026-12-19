"use client";

import { useState, useTransition } from "react";
import { Bell, Check, ShieldCheck } from "lucide-react";
import {
  saveNotificationPreferences,
  setBrowserNotificationsEnabled,
} from "../../../app/actions/notifications";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";

const OPTIONS = [
  ["prayerReminders", "Prayer time reminders", "A reminder about 10 minutes before each prayer."],
  ["quranReminders", "Quran reading", "A daily reminder if you have not logged Quran reading."],
  ["dhikrReminders", "Dhikr", "A daily reminder if no Dhikr has been recorded."],
  ["fastingReminders", "Fasting and Ramadan", "Daily tracker prompts plus Suhoor and Iftar reminders in Ramadan."],
  ["webinarReminders", "Registered webinars", "Reminders about webinars you registered for, about 24 hours and 1 hour before."],
  ["announcements", "System announcements", "Important updates published by QALB administrators."],
];

export default function NotificationSettings({ userName, initialPreferences }) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [permission, setPermission] = useState("not checked");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const save = (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    startTransition(async () => {
      const result = await saveNotificationPreferences(preferences);
      if (result.error) setError(result.error);
      else setMessage("Notification preferences saved.");
    });
  };

  const requestBrowserPermission = async () => {
    setError("");
    setMessage("");
    if (!("Notification" in window)) {
      setPermission("unsupported");
      setError("This browser does not support desktop notifications.");
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        await setBrowserNotificationsEnabled(false);
        setPreferences((current) => ({ ...current, browserNotifications: false }));
        setError(result === "denied"
          ? "Browser notifications are blocked in your browser settings."
          : "Browser notification permission was not granted.");
        return;
      }
      const saved = await setBrowserNotificationsEnabled(true);
      if (saved.error) {
        setError(saved.error);
        return;
      }
      setPreferences((current) => ({ ...current, browserNotifications: true }));
      setMessage("Browser notifications enabled while QALB is open.");
    } catch (requestError) {
      setError(requestError.message || "Could not enable browser notifications.");
    }
  };

  const disableBrowserNotifications = () => {
    setError("");
    startTransition(async () => {
      const result = await setBrowserNotificationsEnabled(false);
      if (result.error) setError(result.error);
      else {
        setPreferences((current) => ({ ...current, browserNotifications: false }));
        setMessage("Browser alerts turned off. This does not change browser permission.");
      }
    });
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="notification-settings-page">
          <section className="notifications-heading">
            <div>
              <p className="section-kicker">Your account</p>
              <h1>Notification settings</h1>
              <span>All notification categories are off until you enable them.</span>
            </div>
            <Bell size={28} />
          </section>

          <form className="notification-settings-card" onSubmit={save}>
            <h2>Choose what you receive</h2>
            <p>Daily Quran, Dhikr, and fasting prompts use your selected local time. Prayer and Ramadan alerts follow verified local prayer times.</p>
            {OPTIONS.map(([field, title, description]) => (
              <label className="notification-preference-row" key={field}>
                <span><strong>{title}</strong><small>{description}</small></span>
                <input
                  type="checkbox"
                  checked={preferences[field]}
                  onChange={(event) => setPreferences((current) => ({ ...current, [field]: event.target.checked }))}
                />
              </label>
            ))}
            <label className="daily-reminder-time">
              Daily reminder time (Asia/Bishkek)
              <input
                type="time"
                value={preferences.dailyReminderTime}
                onChange={(event) => setPreferences((current) => ({ ...current, dailyReminderTime: event.target.value }))}
              />
            </label>
            {error && <p className="notification-settings-error" role="alert">{error}</p>}
            {message && <p className="notification-settings-success" role="status"><Check size={14} />{message}</p>}
            <button className="save-notification-settings" type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save preferences"}
            </button>
          </form>

          <section className="browser-notification-card">
            <div className="browser-notification-icon"><ShieldCheck size={20} /></div>
            <div>
              <h2>Browser notifications</h2>
              <p>Browser alerts are delivered while QALB is open. Permission is requested only when you press the enable button.</p>
              <span>Permission: {permission}</span>
            </div>
            {preferences.browserNotifications ? (
              <button type="button" onClick={disableBrowserNotifications} disabled={isPending}>Turn off</button>
            ) : (
              <button type="button" onClick={requestBrowserPermission} disabled={permission === "unsupported" || isPending}>
                Enable browser alerts
              </button>
            )}
          </section>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
