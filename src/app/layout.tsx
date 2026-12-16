import type { Metadata } from "next";
import { EB_Garamond, Lato } from "next/font/google";
import type { ReactNode } from "react";
import { AcademicBand } from "@/components/layout/AcademicBand";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import "./globals.css";
// After globals: these compositions refine the shared primitives.
import "@/styles/presentation.css";

// next/font downloads the files at build time and self-hosts them: no runtime font requests.
const garamond = EB_Garamond({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-garamond", display: "swap" });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700", "900"], style: ["normal", "italic"], variable: "--font-lato", display: "swap" });

export const metadata: Metadata = {
  title: { default: "VerificaMente", template: "%s — VerificaMente" },
  description:
    "Proyecto académico estudiantil del INTEC sobre desinformación en salud mental: casos educativos sobre ansiedad y depresión contrastados con fuentes científicas.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${garamond.variable} ${lato.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Saltar al contenido
        </a>
        <AcademicBand />
        <SiteHeader />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
