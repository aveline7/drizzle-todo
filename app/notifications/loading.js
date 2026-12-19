export default function LoadingNotifications() {
  return (
    <main className="notifications-page" aria-busy="true">
      <section className="notifications-heading"><div><p className="section-kicker">Your updates</p><h1>Loading notifications...</h1></div></section>
      <section className="notifications-empty">Loading your notifications...</section>
    </main>
  );
}
