import Link from "next/link";

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="auth-shell">
      <section className="auth-brand" aria-label="QALB">
        <Link href="/" className="auth-logo">
          <span>☾</span>
          <div><strong>قلب</strong><b>QALB</b></div>
        </Link>
        <div className="auth-illustration" aria-hidden="true">
          <div className="auth-dome" />
          <div className="auth-building" />
          <div className="auth-minaret left" />
          <div className="auth-minaret right" />
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <p className="auth-kicker">Assalamu Alaikum</p>
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          {footer}
        </div>
      </section>
    </main>
  );
}
