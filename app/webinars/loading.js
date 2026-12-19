export default function LoadingWebinars() {
  return (
    <main className="webinars-page" aria-busy="true">
      <section className="webinars-heading"><div><p className="section-kicker">Learn together</p><h1>Loading webinars...</h1></div></section>
      <section className="webinars-empty">Loading published events...</section>
    </main>
  );
}
