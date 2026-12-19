"use client";

import { createContext, useContext, useEffect, useState } from "react";

const NotificationContext = createContext({ unreadCount: 0, pollError: "" });

export function useNotificationState() {
  return useContext(NotificationContext);
}

export default function NotificationProvider({ children }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [pollError, setPollError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshNotifications = () => setRefreshKey((current) => current + 1);

  useEffect(() => {
    let active = true;
    let since = new Date().toISOString();
    const seenNotifications = new Set();
    const poll = async () => {
      try {
        const response = await fetch(`/api/notifications/poll?since=${encodeURIComponent(since)}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Notification check failed.");
        if (!active) return;
        since = result.checkedAt;
        setUnreadCount(result.unreadCount);
        setPollError("");

        if (
          result.created?.length &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          for (const notification of result.created) {
            if (
              notification.browserNotificationsEnabled &&
              !seenNotifications.has(notification.id)
            ) {
              new Notification(notification.title, {
                body: notification.body,
                tag: notification.id,
              });
            }
            seenNotifications.add(notification.id);
          }
        }
      } catch (error) {
        if (active) setPollError(error.message || "Notification check failed.");
      }
    };

    poll();
    const interval = window.setInterval(poll, 60000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [refreshKey]);

  return (
    <NotificationContext.Provider value={{ unreadCount, pollError, refreshNotifications }}>
      {children}
    </NotificationContext.Provider>
  );
}
