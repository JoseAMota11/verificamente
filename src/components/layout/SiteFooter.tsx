import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { primaryNav } from "./navigation";

export function SiteFooter() {
  return (
    <footer className="site-footer on-dark">
      <div className="wrap">
        <div>
          <Logo reversed />
          <p className="footer-tag">Menos ruido. Más claridad.</p>
        </div>
        <nav aria-label="Pie de página">
          <ul>
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="small">
          VerificaMente es un proyecto académico de innovación desarrollado por estudiantes del INTEC. No implica aval ni operación institucional.
        </p>
        <p className="fine">
          Este prototipo no ofrece diagnósticos ni recomendaciones de tratamiento. Los resultados describen afirmaciones
          de un contenido según criterios limitados, no la salud de ninguna persona.
        </p>
      </div>
    </footer>
  );
}
