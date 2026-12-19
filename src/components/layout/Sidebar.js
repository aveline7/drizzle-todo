"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bell,
  CalendarDays,
  CheckSquare,
  Heart,
  Home,
  MoonStar,
  NotebookPen,
  Settings,
  ShieldCheck,
  Video,
  Wheat,
  Zap,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", href: "/", icon: Home },
  { label: "Prayers", href: "/prayers", icon: Wheat },
  { label: "Quran", href: "/quran", icon: BookOpen },
  { label: "Dhikr", href: "/dhikr", icon: Zap },
  { label: "Fasting", href: "/fasting", icon: MoonStar },
  { label: "Sadaqah & Deeds", href: "/deeds", icon: Heart },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Learn", href: "/learn", icon: CalendarDays },
  { label: "Webinars", href: "/webinars", icon: Video },
  { label: "Journal", href: "/journal", icon: NotebookPen },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link href="/" className="brand" aria-label="QALB home">
        <div className="brand-mark"><span>☾</span><b>قلب</b></div>
        <strong>QALB</strong>
      </Link>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {navigation.map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href} className={`nav-item ${active ? "active" : ""}`}>
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
            </Link>
          );
        })}
        <Link href="/admin" className="nav-item admin-link">
          <ShieldCheck size={19} strokeWidth={1.8} />
          <span>Admin Panel</span>
        </Link>
      </nav>

      <div className="sidebar-art" aria-hidden="true">
        <div className="minaret" />
        <div className="dome" />
      </div>
    </aside>
  );
}
