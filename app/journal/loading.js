export default function LoadingJournal() {
  return (
    <main className="journal-page" aria-busy="true">
      <section className="journal-heading"><div><p className="section-kicker">Private reflections</p><h1>Loading journal...</h1></div></section>
      <section className="journal-workspace"><div className="journal-empty">Loading your private entries...</div></section>
    </main>
  );
}
