import Link from "next/link";

/** Approved direction A («Filtro V») mark with the live Fraunces wordmark. */
export function Logo({ reversed = false }: { reversed?: boolean }) {
  return (
    <Link className="logo" href="/" aria-label="VerificaMente, inicio">
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG; next/image adds no value */}
      <img src={reversed ? "/brand/brandmark-reversed.svg" : "/brand/brandmark.svg"} alt="" width={40} height={40} />
      <span className="wordmark" aria-hidden="true">
        Verifica<em>Mente</em>
      </span>
    </Link>
  );
}
