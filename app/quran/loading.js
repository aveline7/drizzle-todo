export default function LoadingQuran() {
  return (
    <main className="quran-page" aria-busy="true">
      <section className="quran-top">
        <div><p className="section-kicker">Holy Quran</p><h1>Loading tracker...</h1></div>
      </section>
      <section className="quran-workspace">
        <div className="surah-panel"><div className="quran-empty"><p>Loading Surahs</p></div></div>
        <div className="reading-panel"><div className="quran-empty"><p>Loading reading records</p></div></div>
      </section>
    </main>
  );
}
