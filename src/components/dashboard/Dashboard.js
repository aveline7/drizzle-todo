"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  Heart,
  MapPin,
  Mosque,
  Radio,
  Sprout,
  Sun,
  Zap,
} from "lucide-react";
import { togglePrayer } from "../../../app/actions/prayers";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";

const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function Card({ children, className = "" }) {
  return <section className={`card ${className}`}>{children}</section>;
}

function parseTime(prayerDate, time) {
  const [hour, minute] = String(time).replace(/\s+/g, "").split(":").map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  return new Date(`${prayerDate}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+06:00`);
}

function getNextPrayer(prayerDate, timings, currentTime) {
  if (!currentTime) return null;
  for (const name of PRAYER_NAMES) {
    const time = parseTime(prayerDate, timings?.[name]);
    if (time && time.getTime() > currentTime) return { name, time };
  }
  const fajr = parseTime(prayerDate, timings?.Fajr);
  if (fajr) return { name: "Fajr", time: new Date(fajr.getTime() + 24 * 60 * 60 * 1000) };
  return null;
}

function formatCountdown(milliseconds) {
  if (milliseconds <= 0) return "00:00:00";
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

export default function Dashboard({
  userName = "User",
  city = "Bishkek",
  prayerDate,
  timings,
  completedPrayers = [],
  prayerError,
  taskCount = 0,
  completedTaskCount = 0,
}) {
  const [selectedCity, setSelectedCity] = useState(city);
  const [completed, setCompleted] = useState(() => new Set(completedPrayers));
  const [ramadanMode, setRamadanMode] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const nextPrayer = getNextPrayer(prayerDate, timings, currentTime);

  useEffect(() => {
    const update = () => setCurrentTime(Date.now());
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const changeCity = (event) => {
    const nextCity = event.target.value;
    setSelectedCity(nextCity);
    router.push(`/?city=${encodeURIComponent(nextCity)}`);
  };

  const markPrayer = (name) => {
    startTransition(async () => {
      setCompleted((current) => {
        const next = new Set(current);
        if (next.has(name)) next.delete(name);
        else next.add(name);
        return next;
      });
      const result = await togglePrayer(name, prayerDate);
      if (result?.error) {
        setCompleted(new Set(completedPrayers));
      }
    });
  };

  const dateLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Bishkek",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${prayerDate}T12:00:00+06:00`));

  const prayerProgress = (completed.size / PRAYER_NAMES.length) * 100;
  const countdown = nextPrayer
    ? formatCountdown(nextPrayer.time.getTime() - currentTime)
    : "00:00:00";

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header userName={userName} />
        <main className="dashboard">
          <Card className="welcome-card">
            <div className="welcome-copy">
              <p>Assalamu Alaikum,</p>
              <h1>{userName}!</h1>
              <span>May this Ramadan bring peace and blessings to your heart.</span>
            </div>
            <div className="ramadan-words" aria-label="Ramadan Kareem">
              <strong>رمضان كريم</strong>
              <span>Ramadan Kareem</span>
            </div>
            <div className="welcome-mosque" aria-hidden="true"><div className="mosque-dome" /><div className="mosque-building" /><div className="mosque-minaret left" /><div className="mosque-minaret right" /></div>
          </Card>

          <Card className="prayer-card">
            <div className="prayer-header">
              <label className="card-title">
                <Mosque size={18} /><b>Prayer Times</b><span>-</span>
                <MapPin size={13} />
                <select value={selectedCity} onChange={changeCity} aria-label="Prayer city">
                  {["Bishkek","Osh","Jalal-Abad","Chuy","Naryn","Issyk-Kul","Talas","Batken"].map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
              <div className="prayer-tools">
                <button type="button" className={ramadanMode ? "ramadan-toggle active" : "ramadan-toggle"} onClick={() => setRamadanMode((value) => !value)}>
                  Ramadan {ramadanMode ? "on" : "off"}
                </button>
                <div className="date"><CalendarDays size={15} /> {dateLabel}</div>
              </div>
            </div>
            {prayerError ? (
              <div className="prayer-error">{prayerError}</div>
            ) : (
              <div className="prayer-grid">
                {PRAYER_NAMES.map((name) => (
                  <div className="prayer-time" key={name}>
                    {name === "Isha" ? <span className="moon-icon">☾</span> : <Sun size={23} />}
                    <span>{ramadanMode && name === "Fajr" ? "Suhoor ends" : ramadanMode && name === "Maghrib" ? "Iftar" : name}</span>
                    <strong>{timings[name]}</strong>
                    <button
                      className={completed.has(name) ? "completed" : "prayer-button"}
                      type="button"
                      disabled={isPending}
                      onClick={() => markPrayer(name)}
                    >
                      {completed.has(name) ? <><Check size={12} /> Completed</> : "Mark as Done"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="next-prayer">
            <span>Next Prayer</span>
            <strong>{nextPrayer?.name || "Fajr"}</strong>
            <b>{countdown}</b>
            {timings?.Maghrib && <div className="iftar">Iftar: {timings.Maghrib}</div>}
          </Card>

          <Card className="tasks-card">
            <div className="card-heading"><h3>Today&apos;s Tasks</h3><a href="/tasks">View all <ArrowRight size={14} /></a></div>
            {taskCount === 0 ? (
              <p className="card-empty">No tasks yet</p>
            ) : (
              <ul className="task-preview">
                <li><span className={`task-check ${completedTaskCount > 0 ? "done" : ""}`}>{completedTaskCount > 0 && <Check size={11} />}</span>{completedTaskCount} completed of {taskCount}</li>
                <li><span className="task-check" />{taskCount - completedTaskCount} remaining</li>
              </ul>
            )}
          </Card>

          <div className="stats-row">
            <Card className="stat-card"><div className="stat-icon"><Mosque size={21} /></div><div><span>Prayers</span><strong>{completed.size} / 5</strong></div><div className="stat-bar"><i style={{ width: `${prayerProgress}%` }} /></div></Card>
            <Card className="stat-card"><div className="stat-icon"><BookOpen size={21} /></div><div><span>Quran</span><strong>0 pages</strong></div><div className="stat-bar"><i style={{ width: "0%" }} /></div></Card>
            <Card className="stat-card"><div className="stat-icon"><Zap size={21} /></div><div><span>Dhikr</span><strong>0</strong></div><div className="stat-bar"><i style={{ width: "0%" }} /></div></Card>
            <Card className="stat-card"><div className="stat-icon heart"><Heart size={21} /></div><div><span>Good Deeds</span><strong>0 today</strong></div><div className="stat-bar"><i style={{ width: "0%" }} /></div></Card>
          </div>

          <Card className="quran-card">
            <h3><BookOpen size={17} /> Your Quran Progress</h3>
            <div className="quran-content"><div className="progress-ring"><div><strong>0%</strong></div></div><div className="quran-copy"><span>Goal: Not set</span><span>You&apos;ve read:</span><strong>0 pages</strong><button type="button" disabled>Continue Reading <ArrowRight size={14} /></button></div></div>
          </Card>

          <Card className="planner-card">
            <h3><CalendarDays size={17} /> Ramadan Planner</h3>
            <p className="card-empty">Add your preparation goals in the fasting module.</p>
          </Card>

          <Card className="webinar-card">
            <div className="card-heading"><h3><Radio size={17} /> Upcoming Webinar</h3><a href="/webinars">View all <ArrowRight size={14} /></a></div>
            <p className="card-empty">No webinars scheduled</p>
          </Card>

          <Card className="reminder-card"><Sprout size={21} /><p>Keep going! Every good deed counts.</p><Heart size={18} /></Card>

          <Card className="dhikr-card">
            <div className="dhikr-icon"><Zap size={19} /></div>
            <div><h3>Daily Dhikr</h3><p>Prayer reminders and daily dhikr</p></div>
            <a href="/settings" aria-label="Manage notification settings"><Bell size={15} /> Settings</a>
          </Card>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
