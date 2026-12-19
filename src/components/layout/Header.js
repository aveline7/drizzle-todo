"use client";

import { Bell, ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { logout } from "../../../app/actions/auth";
import { useNotificationState } from "../notifications/NotificationProvider";

export default function Header({ userName = "User" }) {
  const { unreadCount } = useNotificationState();
  const firstName = userName.trim().split(/\s+/)[0] || "User";
  const initials = userName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <header className="topbar">
      <label className="search-box">
        <Search size={18} />
        <input type="search" placeholder="Search..." aria-label="Search" />
      </label>
      <div className="profile-actions">
        <Link className="icon-button notification-link" href="/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}>
          <Bell size={20} />
          {unreadCount > 0 && <span className="notification-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}
        </Link>
        <form action={logout}>
          <button className="profile-button" type="submit" aria-label={`Sign out ${firstName}`}>
          <span className="avatar">{initials || "U"}</span>
          <span>{firstName}</span>
          <ChevronDown size={15} />
          </button>
        </form>
      </div>
    </header>
  );
}
