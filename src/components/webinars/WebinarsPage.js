"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarDays, Clock3, ExternalLink, UserRound, Video } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import Header from "../layout/Header";
import MobileNav from "../layout/MobileNav";
import {
  registerForWebinar,
  cancelWebinarRegistration,
} from "../../../app/actions/webinars";

function formatEventDate(value) {
  return new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Bishkek",
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

export default function WebinarsPage({ userName, webinars, registrations, currentTime }) {
  const [registered, setRegistered] = useState(() => new Set(registrations));
  const [filter, setFilter] = useState("upcoming");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const now = currentTime;

  const upcoming = useMemo(() => webinars.filter((event) =>
    !event.cancelledAt && new Date(event.startsAt).getTime() > now
  ), [webinars, now]);
  const past = useMemo(() => webinars.filter((event) =>
    event.cancelledAt || new Date(event.startsAt).getTime() <= now
  ), [webinars, now]);
  const listed = filter === "upcoming" ? upcoming : filter === "past" ? past : webinars.filter((event) => registered.has(event.id));

  const toggleRegistration = (event) => {
    const wasRegistered = registered.has(event.id);
    setRegistered((current) => {
      const next = new Set(current);
      if (next.has(event.id)) next.delete(event.id);
      else next.add(event.id);
      return next;
    });
    setError("");

    startTransition(async () => {
      const result = wasRegistered
        ? await cancelWebinarRegistration(event.id)
        : await registerForWebinar(event.id);
      if (result.error) {
        setError(result.error);
        setRegistered((current) => {
          const next = new Set(current);
          if (wasRegistered) next.add(event.id);
          else next.delete(event.id);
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
        <main className="webinars-page">
          <section className="webinars-heading">
            <div><p className="section-kicker">Learn together</p><h1>Islamic Webinars</h1><span>Events are shown in Asia/Bishkek time.</span></div>
            <Video size={30} />
          </section>

          <nav className="webinar-tabs" aria-label="Webinar filters">
            <button type="button" className={filter === "upcoming" ? "active" : ""} onClick={() => setFilter("upcoming")}>Upcoming <span>{upcoming.length}</span></button>
            <button type="button" className={filter === "registered" ? "active" : ""} onClick={() => setFilter("registered")}>My registrations <span>{registered.size}</span></button>
            <button type="button" className={filter === "past" ? "active" : ""} onClick={() => setFilter("past")}>Past <span>{past.length}</span></button>
          </nav>

          {error && <p className="webinar-error" role="alert">{error}</p>}
          {listed.length === 0 ? (
            <section className="webinars-empty">
              <CalendarDays size={34} />
              <h2>{filter === "upcoming" ? "No upcoming webinars" : filter === "registered" ? "No registrations yet" : "No past webinars"}</h2>
              <p>{filter === "upcoming" ? "Real events will appear here when an administrator publishes them." : filter === "registered" ? "When you register for an upcoming webinar, it will be listed here." : "Completed events will remain available here when published."}</p>
            </section>
          ) : (
            <section className="webinar-list">
              {listed.map((event) => {
                const isRegistered = registered.has(event.id);
                const isUpcoming = !event.cancelledAt && new Date(event.startsAt).getTime() > now;
                return (
                  <article className="webinar-event-card" key={event.id}>
                    <div className="webinar-event-icon"><Video size={21} /></div>
                    <div className="webinar-event-body">
                      <div className="webinar-event-title">
                        <h2>{event.title}</h2>
                        {isRegistered && <span className="registered-badge">Registered</span>}
                        {event.cancelledAt && <span className="cancelled-badge">Cancelled</span>}
                      </div>
                      <p>{event.description}</p>
                      <div className="webinar-event-meta">
                        <span><CalendarDays size={14} />{formatEventDate(event.startsAt)}</span>
                        <span><UserRound size={14} />{event.speaker}</span>
                        <span><Clock3 size={14} />Asia/Bishkek</span>
                      </div>
                    </div>
                    {isUpcoming && (
                      <div className="webinar-event-actions">
                        {event.registrationUrl && (
                          <a href={event.registrationUrl} target="_blank" rel="noopener noreferrer" aria-label="External registration information"><ExternalLink size={14} /> Details</a>
                        )}
                        <button
                          type="button"
                          className={isRegistered ? "cancel-webinar" : "register-webinar"}
                          disabled={isPending}
                          onClick={() => toggleRegistration(event)}
                        >
                          {isPending ? "Please wait..." : isRegistered ? "Cancel registration" : "Register"}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )}
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
