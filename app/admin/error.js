"use client";

export default function AdminDashboardError({ reset }) {
  return (
    <main className="admin-dashboard-page">
      <section className="notifications-empty">
        <h1>Admin dashboard unavailable</h1>
        <p>We could not load the latest platform data. No changes were made.</p>
        <button type="button" onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
