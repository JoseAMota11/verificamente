import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <section className="section">
      <div className="wrap">
        <span className="label">Error 404</span>
        <h1 className="mt-3">No encontramos esta página</h1>
        <p>Puede que el enlace haya cambiado o esté mal escrito.</p>
        <Link className="btn" href="/">Volver al inicio</Link>
      </div>
    </section>
  );
}
