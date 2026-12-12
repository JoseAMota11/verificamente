import { CopyButton } from "@/components/ui/CopyButton";
import type { PublicTranscript } from "@/types/analysis";

export function TranscriptDisclosure({ transcript }: { transcript: PublicTranscript }) {
  const lines = transcript.content.split("\n");
  return (
    <details className="transcript-disclosure">
      <summary>Transcripción del contenido</summary>
      <div className="transcript-body">
        <div className="transcript-toolbar">
          <p className="transcript-meta">
            <strong>Transcripción generada automáticamente y sin revisión humana.</strong>
            <span>Puede contener errores u omisiones.</span>
          </p>
          <CopyButton
            text={transcript.content}
            label="Copiar transcripción"
            success="Transcripción copiada al portapapeles."
            failure="No pudimos copiar la transcripción. Puedes seleccionar el texto y copiarlo manualmente."
          />
        </div>
        {/* Focusable so keyboard users can scroll a long transcript. */}
        <div className="transcript-scroll" role="region" aria-label="Texto de la transcripción" tabIndex={0}>
          {/* One block per line for spacing. The newlines stay in the text, so it matches the source exactly. */}
          <div className="transcript-content">
            {lines.map((line, index) => (
              <span key={index}>{index < lines.length - 1 ? `${line}\n` : line}</span>
            ))}
          </div>
        </div>
      </div>
    </details>
  );
}
