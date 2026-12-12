"use client";

/** Replaces the framework error screen. It never renders the error itself. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="section">
      <div className="wrap">
        <h1>No pudimos mostrar esta página</h1>
        <p>Puedes intentarlo de nuevo.</p>
        <button className="btn" type="button" onClick={reset}>Intentar de nuevo</button>
      </div>
    </section>
  );
}
