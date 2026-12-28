import { Icon } from "@/components/ui/Icon";
import type { ExternalService, LiveAnalysis, Platform } from "@/types/analysis";

type Recipient = ExternalService & { role: string };
const verificationRole = "Servicio de verificación";
const transcriptionRole = "Servicio de transcripción";
const combinedRole = "Servicio de transcripción y verificación";
const INSTAGRAM_PRIVACY_URL = "https://privacycenter.instagram.com/policy";
const HOSTING_PRIVACY_URL = "https://vercel.com/legal/privacy-notice";

function PolicyLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children} <span className="sr-only">(en inglés, se abre en otra pestaña)</span>
    </a>
  );
}

/** Who receives what, step by step, for the content this platform would submit. Empty means nothing is sent. */
function transfers(platform: Platform, liveAnalysis: LiveAnalysis): { steps: string[]; services: Recipient[] } {
  if (liveAnalysis && platform === "whatsapp" && liveAnalysis.allowWhatsAppText) {
    const { verification } = liveAnalysis;
    return {
      steps: ["Un servicio externo recibe el texto que pegas y los criterios científicos para contrastar las afirmaciones."],
      services: [{ ...verification, role: verificationRole }],
    };
  }
  if (liveAnalysis?.media && platform === "instagram") {
    const { verification, media: { transcription } } = liveAnalysis;
    const data = "el texto de la transcripción y los criterios científicos";
    const sameService = transcription?.termsUrl === verification.termsUrl;
    return {
      steps: [
        `Se contacta a Instagram para descargar temporalmente el video ${liveAnalysis.media.anyPublicReel ? "del Reel que indiques" : "de un Reel habilitado"}.`,
        transcription
          ? "Un servicio externo recibe el video y su audio para transcribir lo que se dice."
          : "El servidor de VerificaMente transcribe el audio del video. El archivo permanece en el servidor durante este paso.",
        sameService
          ? `Ese mismo servicio también recibe ${data} para contrastar las afirmaciones.`
          : `Para contrastar las afirmaciones, el servicio externo de verificación recibe únicamente ${data}.`,
      ],
      services: [
        ...(transcription && !sameService ? [{ ...transcription, role: transcriptionRole }] : []),
        { ...verification, role: sameService ? combinedRole : verificationRole },
      ],
    };
  }
  return { steps: [], services: [] };
}

/** Shown beside the submit button, before anything is sent. */
export function PrivacyNotice({ platform, liveAnalysis }: { platform: Platform; liveAnalysis: LiveAnalysis }) {
  const { steps: transferSteps, services } = transfers(platform, liveAnalysis);
  const hosted = !!liveAnalysis?.hosted && transferSteps.length > 0;
  const downloads = transferSteps.length > 0 && !!liveAnalysis?.media && platform === "instagram";
  const steps = hosted
    ? [downloads
      ? "La aplicación funciona en un servicio de alojamiento externo, que recibe tu solicitud y procesa temporalmente el video."
      : "La aplicación funciona en un servicio de alojamiento externo, que recibe tu solicitud y el texto que envías.",
    ...transferSteps]
    : transferSteps;
  return (
    <div className={steps.length ? "privacy privacy-detail" : "privacy"} style={{ textAlign: "left" }}>
      <Icon name="privacy" />
      {steps.length === 0 ? (
        <p>VerificaMente no conserva lo que compartes. En modo demostración, el contenido no se envía a servicios externos.</p>
      ) : (
        <div>
          <p>VerificaMente no conserva lo que compartes. Al analizar:</p>
          <ul style={{ display: "grid", rowGap: "0.375rem", marginBottom: "0.625rem" }}>
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ul>
          <p>Los servicios externos pueden conservar información según sus políticas. VerificaMente no puede garantizar que la eliminen ni que apliquen retención cero.</p>
          {services.map(({ role, conditions, termsUrl, privacyUrl }) => (
            <p key={role}>
              <b>{role}.</b> {conditions}{" "}
              <PolicyLink href={termsUrl}>{`Uso de datos del ${role.toLowerCase()}`}</PolicyLink>{" · "}
              <PolicyLink href={privacyUrl}>{`Política de privacidad del ${role.toLowerCase()}`}</PolicyLink>
            </p>
          ))}
          {downloads && <p><PolicyLink href={INSTAGRAM_PRIVACY_URL}>Política de privacidad de Instagram</PolicyLink></p>}
          {hosted && <p><PolicyLink href={HOSTING_PRIVACY_URL}>Política de privacidad del servicio de alojamiento</PolicyLink></p>}
        </div>
      )}
    </div>
  );
}
