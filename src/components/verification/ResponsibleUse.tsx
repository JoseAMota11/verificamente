import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";

/** Shown after every outcome of a verification: results, zero claims, insufficient evidence and failures. */
export function ResponsibleUse() {
  return (
    <section className="care" aria-labelledby="care-title">
      <div className="wrap care-grid">
        <Illustration name="responsible-use" className="care-art" />
        <div>
          <span className="label">Tu salud mental importa</span>
          <h2 id="care-title">
            La tecnología orienta. <em>Un profesional te acompaña.</em>
          </h2>
          <p>
            VerificaMente es un proyecto académico que explora cómo contrastar información con ayuda de inteligencia
            artificial. Sus resultados pueden contener errores u omisiones y no cuentan con validación profesional.
          </p>
          <p className="care-rule">
            No son conclusiones clínicas: no los uses para diagnosticarte, modificar un tratamiento ni tomar decisiones
            sobre tu salud mental. Para eso hace falta la evaluación de un profesional.
          </p>
          <Link className="btn" href="/orientacion">
            Buscar orientación profesional <Icon name="arrow-right" className="icon icon-go" />
          </Link>
        </div>
      </div>
    </section>
  );
}
