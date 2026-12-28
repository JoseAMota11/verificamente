"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { CatalogRevision } from "@/components/results/CatalogRevision";
import { ResultMetadata, ResultView } from "@/components/results/ResultView";
import { TranscriptDisclosure } from "@/components/results/TranscriptDisclosure";
import { formatPercent } from "@/components/results/status";
import { Icon } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";
import { MAX_MEDIA_DURATION_SECONDS } from "@/lib/media/public-limits";
import type { AnalyzeRequest } from "@/lib/validation/analyze-request";
import type { AnalyzeError, LiveAnalysis, Platform, PublicAnalysisResult } from "@/types/analysis";
import { ANALYZE_ACCEPT, readAnalysis } from "./analysis-response";
import { Countdown, useSecondsUntil } from "./Countdown";
import { platformMeta, platforms } from "./platforms";
import { PrivacyNotice } from "./PrivacyNotice";
import { ResponsibleUse } from "./ResponsibleUse";
import { checkInput } from "./validate";

export type DeskState =
  | { kind: "idle" }
  | { kind: "invalid"; message: string }
  | { kind: "processing" }
  /** The same running analysis, paused by the server until the service has capacity. `until` is a `Date.now()` time. */
  | { kind: "waiting"; until: number }
  | ({ kind: "unavailable" } & Partial<PublicFailure>)
  | ({ kind: "error"; message: string; retryAt?: number } & Omit<Partial<PublicFailure>, "message">)
  | { kind: "result"; result: PublicAnalysisResult };

/** What the server says about a failure. */
type PublicFailure = Pick<AnalyzeError, "message" | "category" | "next">;

/* ---------- State panels ---------- */

function ProcessingPanel({ onCancel, title }: { onCancel: () => void; title: string }) {
  return (
    <div className="state-panel">
      <svg className="lens-anim" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id="lens-clip">
            <circle cx="100" cy="100" r="74" />
          </clipPath>
        </defs>
        <circle cx="100" cy="100" r="76" fill="#FBF9F7" />
        <g clipPath="url(#lens-clip)">
          <rect className="frag" style={{ ["--r" as string]: "34deg" }} x="46" y="66" width="70" height="11" rx="5.5" fill="#E4002B" />
          <rect className="frag" style={{ ["--r" as string]: "-26deg" }} x="52" y="88" width="90" height="11" rx="5.5" fill="#93070A" />
          <rect className="frag" style={{ ["--r" as string]: "18deg" }} x="44" y="110" width="80" height="11" rx="5.5" fill="#63666A" />
          <rect className="frag" style={{ ["--r" as string]: "-40deg" }} x="56" y="132" width="64" height="11" rx="5.5" fill="#FFC2B8" />
        </g>
        <circle cx="100" cy="100" r="76" fill="none" stroke="#3A1619" strokeWidth="4" />
      </svg>
      <div>
        <h2>{title}</h2>
        <button className="btn secondary small" type="button" onClick={onCancel}>Cancelar análisis</button>
      </div>
    </div>
  );
}

/** An hourglass-like dial, still on purpose: nothing is being analyzed during a wait. */
function WaitArt() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className="state-art">
      <circle cx="100" cy="100" r="76" fill="#FBF9F7" stroke="#3A1619" strokeWidth="4" />
      <path d="M100 100V52M100 100l32 20" fill="none" stroke="#93070A" strokeWidth="10" strokeLinecap="round" />
      <circle cx="100" cy="100" r="8" fill="#3A1619" />
    </svg>
  );
}

/** The analysis is still running and continues by itself. */
function WaitingPanel({ until, onCancel }: { until: number; onCancel: () => void }) {
  return (
    <div className="state-panel quiet">
      <WaitArt />
      <div>
        <h2>En espera: tu análisis sigue en curso</h2>
        <p className="failure-message">El servicio de análisis admite una cantidad limitada de contenido por minuto.</p>
        <p>El video ya está transcrito. El análisis continuará solo en <Countdown until={until} />. No tienes que hacer nada.</p>
        <div className="actions">
          <button className="btn secondary small" type="button" onClick={onCancel}>Cancelar análisis</button>
        </div>
      </div>
    </div>
  );
}

type PanelProps = { panelRef?: Ref<HTMLDivElement> };

function NoClaimsPanel({ panelRef, onReset, result, platform }: PanelProps & {
  onReset: () => void; result: PublicAnalysisResult; platform: Platform;
}) {
  return (
    <div className="state-panel quiet" tabIndex={-1} ref={panelRef} aria-labelledby="st-no-claims">
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className="state-art">
        <circle cx="100" cy="100" r="76" fill="#FBF9F7" stroke="#3A1619" strokeWidth="4" />
        <rect x="58" y="80" width="84" height="10" rx="5" fill="#EFF0F0" />
        <rect x="58" y="100" width="64" height="10" rx="5" fill="#EFF0F0" />
        <rect x="58" y="120" width="74" height="10" rx="5" fill="#EFF0F0" />
      </svg>
      <div>
        <h2 id="st-no-claims" className="mt-4">
          No encontramos afirmaciones verificables sobre ansiedad o depresión
        </h2>
        <ResultMetadata result={result} platform={platform} />
        <p>
          El análisis puede pasar por alto afirmaciones o su contexto. Este resultado no permite determinar si el
          contenido es confiable.
        </p>
        <p className="small muted">
          Afirmaciones evaluadas: {result.summary.evaluatedClaims} · Porcentaje sin respaldo:{" "}
          {formatPercent(result.summary.unsupportedPercentage)} · Cobertura: {formatPercent(result.summary.coveragePercentage)}
        </p>
      </div>
      <div className="state-full">
        {result.transcript && <TranscriptDisclosure transcript={result.transcript} />}
        <CatalogRevision revision={result.catalogRevision} />
        <div className="actions">
          <button className="btn secondary" type="button" onClick={onReset}>
            <Icon name="reset" />
            Analizar otro contenido
          </button>
        </div>
      </div>
    </div>
  );
}

type FailurePanelProps = PanelProps & {
  state: Extract<DeskState, { kind: "unavailable" | "error" }>;
  onRetry: () => void;
};

/** A limit of the service, not a failure of the analysis or of the content. */
function LimitPanel({ panelRef, state, onRetry }: FailurePanelProps & { state: { kind: "error" } }) {
  const daily = state.category === "daily_limit";
  const seconds = useSecondsUntil(state.retryAt);
  const id = daily ? "st-daily-limit" : "st-wait";
  return (
    <div
      className="state-panel quiet" role="group" tabIndex={-1} ref={panelRef}
      aria-labelledby={id} aria-describedby={`${id}-detail`}
    >
      {daily ? <Illustration name="empty-state" /> : <WaitArt />}
      <div>
        <h2 id={id}>{daily ? "Se alcanzó el límite de análisis de hoy" : "Hay que esperar un momento"}</h2>
        <div id={`${id}-detail`}>
          <p className="failure-message">{state.message}</p>
          <p>{state.next}</p>
        </div>
        {!daily && state.retryAt !== undefined && (
          <>
            {seconds > 0 && <p>Podrás intentarlo de nuevo en <Countdown until={state.retryAt} />.</p>}
            {/* Announced once, when the wait ends. The ticking time is not a live region. */}
            <p role="status">{seconds > 0 ? "" : "Ya puedes intentarlo de nuevo."}</p>
          </>
        )}
        <p className="small muted">Lo que compartiste sigue en el formulario.</p>
        <div className="actions">
          {daily ? <Link className="btn" href="/casos">Ver casos de análisis</Link> : (
            <button className="btn" type="button" onClick={onRetry} disabled={seconds > 0}>
              <Icon name="reset" />
              Intentar de nuevo
            </button>
          )}
          <a href="#entrada">Revisar lo que compartiste</a>
        </div>
      </div>
    </div>
  );
}

/** One panel for every failure. A categorized one is explained; otherwise the copy says the cause is unknown. */
function FailurePanel({ panelRef, state, onRetry }: FailurePanelProps) {
  const unavailable = state.kind === "unavailable";
  const { category } = state;
  const recovery = category
    ? (category === "temporarily_unavailable" ? "retry" : "edit")
    : unavailable ? "edit" : "retry";
  const message = unavailable && !category
    ? "Este contenido no está disponible para verificar y no tenemos más detalles sobre la causa."
    : state.message;
  const next = state.next ?? (unavailable
    ? "Revisa lo que compartiste o explora los casos de análisis preparados."
    : "Puedes intentarlo de nuevo.");
  const id = unavailable ? "st-unavailable" : "st-error";

  return (
    <div
      className={`state-panel ${unavailable ? "quiet" : "error"}`}
      role="group"
      tabIndex={-1}
      ref={panelRef}
      aria-labelledby={id}
      aria-describedby={`${id}-detail`}
    >
      {unavailable ? <Illustration name="empty-state" /> : (
        <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className="state-art">
          <circle cx="100" cy="100" r="76" fill="#FBF9F7" stroke="#3A1619" strokeWidth="4" strokeDasharray="300 18" />
          <rect x="50" y="94" width="44" height="12" rx="6" fill="#93070A" />
          <rect x="104" y="80" width="44" height="12" rx="6" fill="#93070A" transform="rotate(-24 126 86)" />
        </svg>
      )}
      <div>
        <h2 id={id}>{unavailable ? "No podemos analizar este contenido" : "No pudimos completar el análisis"}</h2>
        <div id={`${id}-detail`}>
          <p className="failure-message">{message}</p>
          <p>{next}</p>
        </div>
        <p className="small muted">Lo que compartiste sigue en el formulario.</p>
        <div className="actions">
          {recovery === "retry" ? (
            <>
              <button className="btn" type="button" onClick={onRetry}>
                <Icon name="reset" />
                Intentar de nuevo
              </button>
              <a href="#entrada">Revisar lo que compartiste</a>
            </>
          ) : (
            <a className="btn secondary" href="#entrada">Revisar lo que compartiste</a>
          )}
          {category === "analysis_unavailable" && <Link href="/casos">Ver casos de análisis</Link>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Mode and data-handling copy ---------- */

function ModeNotice({ liveAnalysis, platform }: { liveAnalysis: LiveAnalysis; platform: Platform }) {
  if (!liveAnalysis) return null;
  const media = platform === "instagram" ? liveAnalysis.media : undefined;
  const text = platform === "whatsapp" && liveAnalysis.allowWhatsAppText;
  const where = liveAnalysis.hosted ? "controlada" : "local";
  return (
    <div className="notice demo notice-wide">
      <Icon name="example" />
      {text ? (
        <p className="mb-0"><strong>Prueba {where} de verificación de texto.</strong>{" "}
          Usa la política académica de evidencia. Está en fase de prueba: puede fallar o abstenerse.
        </p>
      ) : media ? (
        <div>
          {media.anyPublicReel ? (
            <p>
              <strong>Puedes probar con cualquier Reel público de Instagram. No garantizamos un resultado:</strong>{" "}
              el análisis puede fallar, no encontrar afirmaciones sobre ansiedad o depresión, o no hallar evidencia suficiente.
            </p>
          ) : <p><strong>Prueba {where} de análisis en vivo.</strong></p>}
          <ul className="mode-list">
            {media.anyPublicReel
              ? <li><b>Reels privados o que piden iniciar sesión:</b> no se procesan.</li>
              : <li><b>Reels habilitados:</b> son los únicos que se intentan analizar.</li>}
            <li><b>Transcripción:</b> automática y sin revisión profesional.</li>
            <li><b>Verificación:</b> con criterios académicos pendientes de revisión profesional.</li>
            {!media.anyPublicReel && <li><b>Fiabilidad:</b> en fase de prueba, puede fallar o abstenerse.</li>}
          </ul>
        </div>
      ) : (
        <p className="mb-0"><strong>Prueba {where} en curso.</strong> Este tipo de contenido no se analiza.</p>
      )}
    </div>
  );
}

/** Shown when this server cannot analyze new content: the honest status first, then where to go. */
function UnavailableStatus() {
  return (
    <section className="availability" aria-labelledby="availability-title">
      <div className="wrap">
        <div>
          <span className="label plain">Estado actual</span>
          <h2 id="availability-title">La verificación automática no está disponible</h2>
          <p>
            Sigue en desarrollo y todavía no ha superado las pruebas que le exigimos. En esta presentación no se analizan
            enlaces ni textos nuevos.
          </p>
        </div>
        <div className="availability-actions">
          <Link className="btn" href="/casos">
            Explorar casos de análisis <Icon name="arrow-right" className="icon icon-go" />
          </Link>
          <Link href="/fuentes">Ver fuentes científicas</Link>
        </div>
      </div>
    </section>
  );
}

function inputHint(platform: Platform, liveAnalysis: LiveAnalysis) {
  if (platform === "whatsapp") {
    if (!liveAnalysis?.allowWhatsAppText) return "Pega un fragmento educativo sin nombres ni datos personales.";
    const privacy = "Pega un fragmento educativo. Quita nombres, números de teléfono, encabezados del chat, fechas y horas que identifiquen a alguien y datos personales de salud.";
    return liveAnalysis.shortInputGuidance
      ? `${privacy} Usa un fragmento breve que conserve la afirmación y su contexto. Para empezar, prueba con unos 900 caracteres. Esta orientación no garantiza que el fragmento pueda analizarse. La capacidad depende de la complejidad del texto, los criterios de evidencia y el tamaño total de la solicitud.`
      : privacy;
  }
  const address = `Usa la dirección completa (https://www.${platform}.com/…). No seguimos enlaces acortados.`;
  if (platform === "instagram" && liveAnalysis?.media) {
    const { anyPublicReel, sizeLimit } = liveAnalysis.media;
    const limits = `${address} ${anyPublicReel ? "Solo se descargan Reels públicos" : "Solo se descargan los Reels que habilitó el equipo"}, con un máximo de ${sizeLimit} y ${MAX_MEDIA_DURATION_SECONDS} segundos.`;
    return liveAnalysis.shortInputGuidance
      ? `${limits} Elige un Reel con poco contenido hablado${anyPublicReel ? ": para empezar, menos de un minuto" : ""}. Aun dentro de esos límites, la transcripción puede ser demasiado extensa para analizarla completa.`
      : limits;
  }
  return `${address} No descargamos videos de estos enlaces.`;
}

/* ---------- Presentational view (no hooks; unit-testable per state) ---------- */

export type VerificationViewProps = {
  state: DeskState;
  platform: Platform;
  value: string;
  onPlatformChange: (platform: Platform) => void;
  onValueChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  /** Server-reported behavior for new content. Omitted or null means automated verification is unavailable. */
  liveAnalysis?: LiveAnalysis;
  /** The form is shown as a visual demonstration only and cannot send anything. */
  submissionDisabled?: boolean;
  onCancel: () => void;
  onReset: () => void;
  onRetry: () => void;
  introRef?: Ref<HTMLHeadingElement>;
  inputRef?: (element: HTMLInputElement | HTMLTextAreaElement | null) => void;
  errorSummaryRef?: Ref<HTMLDivElement>;
  panelRef?: Ref<HTMLDivElement>;
  resultRef?: Ref<HTMLHeadingElement>;
};

export function VerificationView(props: VerificationViewProps) {
  const { state, platform, value, liveAnalysis = null, submissionDisabled = false, introRef, inputRef, errorSummaryRef, panelRef, resultRef } = props;

  if (state.kind === "result" && state.result.summary.totalClaims > 0) {
    return (
      <>
        <ResultView
          result={state.result}
          platform={platform}
          onReset={props.onReset}
          headingRef={resultRef}
        />
        <ResponsibleUse />
      </>
    );
  }

  const waiting = state.kind === "waiting";
  const busy = state.kind === "processing" || waiting;
  const processingLabel = "Analizando el contenido…";
  const limited = state.kind === "error" && (state.category === "temporary_limit" || state.category === "daily_limit");
  const invalid = state.kind === "invalid";
  const isText = platform === "whatsapp";
  const liveText = isText && liveAnalysis?.allowWhatsAppText === true;
  const media = platform === "instagram" ? liveAnalysis?.media : undefined;
  const canAnalyze = liveText || Boolean(media);
  const finished = state.kind === "result" || state.kind === "unavailable" || state.kind === "error";
  return (
    <>
      <section className="page-intro">
        <div className="wrap grid">
          <div className="copy">
            <span className="label">Verificar</span>
            <h1 tabIndex={-1} ref={introRef}>
              Revisa lo que viste <em>antes de creerlo</em>.
            </h1>
            <p className="lead lead-46">
              {liveText
                ? `Pega un fragmento educativo sin datos personales para probar su verificación en esta demostración ${liveAnalysis?.hosted ? "controlada" : "local"}.`
                : media
                ? media.anyPublicReel
                  ? "Comparte el enlace directo de un Reel público de Instagram."
                  : "Comparte el enlace directo de un Reel habilitado por el equipo del proyecto."
                : liveAnalysis
                ? "Este tipo de contenido no se analiza en la prueba actual."
                : "Así se introducirá un contenido para contrastarlo con la evidencia."}
            </p>
            <ModeNotice liveAnalysis={liveAnalysis} platform={platform} />
          </div>
          <div className="art">
            <Illustration name="verification" />
          </div>
        </div>
      </section>

      {!liveAnalysis && <UnavailableStatus />}

      <section className="desk" aria-label="Verificación">
        <div className="wrap grid">
          <form className="desk-form" method="post" autoComplete="off" noValidate aria-labelledby="form-title" onSubmit={props.onSubmit}>
            {liveAnalysis ? (
              <h2 id="form-title" className="sr-only">
                Formulario de verificación
              </h2>
            ) : (
              <div className="preview-head">
                <h2 id="form-title">Formulario del prototipo</h2>
                <p className="small muted" id="form-status">
                  {submissionDisabled
                    ? <>Así funcionaría la entrada. El envío está desactivado: explora los <Link href="/casos">casos preparados</Link>.</>
                    : "Puedes probar la entrada. La respuesta será que no está disponible."}
                </p>
              </div>
            )}
            {invalid && (
              <div className="error-summary" tabIndex={-1} ref={errorSummaryRef} aria-labelledby="error-summary-title">
                <h2 id="error-summary-title">
                  <Icon name="alert" />
                  Revisa un dato antes de continuar
                </h2>
                <a href="#entrada">{state.message}</a>
              </div>
            )}

            <fieldset className="field-block">
              <div className="q">
                <span className="n" aria-hidden="true">
                  1
                </span>
                <legend>¿De dónde viene el contenido?</legend>
              </div>
              <div className="platforms">
                {platforms.map((id) => {
                  const meta = platformMeta[id];
                  return (
                    <label className="platform" key={id}>
                      <input
                        type="radio"
                        name="platform"
                        value={id}
                        checked={platform === id}
                        onChange={() => props.onPlatformChange(id)}
                      />
                      <span className="face">
                        <Icon name={meta.icon} />
                        <span className="name">{meta.name}</span>
                        <span className="kind">{meta.kind}</span>
                        <Icon name="st-supported" className="sel" />
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="field-block field">
              <div className="q">
                <span className="n" aria-hidden="true">
                  2
                </span>
                <label className="qt" htmlFor="entrada">
                  {isText ? "Pega el texto del mensaje" : "Pega el enlace del video"}
                </label>
              </div>
              <p className="hint" id="entrada-ayuda">
                {inputHint(platform, liveAnalysis)}
              </p>
              {isText ? (
                <textarea
                  className="input"
                  id="entrada"
                  value={value}
                  ref={inputRef}
                  aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? "entrada-ayuda entrada-error" : "entrada-ayuda"}
                  onChange={(event) => props.onValueChange(event.target.value)}
                />
              ) : (
                <div className="input-wrap">
                  <Icon name="link" />
                  <input
                    className="input"
                    id="entrada"
                    type="url"
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={`https://www.${platform}.com/…`}
                    value={value}
                    ref={inputRef}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? "entrada-ayuda entrada-error" : "entrada-ayuda"}
                    onChange={(event) => props.onValueChange(event.target.value)}
                  />
                </div>
              )}
              {invalid && (
                <p className="field-error" id="entrada-error">
                  <Icon name="alert" />
                  {state.message}
                </p>
              )}

            </div>

            <div className="submit-row">
              <PrivacyNotice platform={platform} liveAnalysis={liveAnalysis} />
              <button
                className="btn" type="submit" disabled={busy || submissionDisabled}
                aria-describedby={submissionDisabled ? "form-status" : undefined}
              >
                {submissionDisabled ? "Verificación no disponible" : busy ? (
                  <>
                    {waiting ? "En espera" : "Analizando"}
                    <span className="spinner-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                  </>
                ) : (
                  <>
                    {canAnalyze ? "Analizar contenido" : "Consultar disponibilidad"} <Icon name="arrow-right" className="icon icon-go" />
                  </>
                )}
              </button>
            </div>
          </form>

          <aside className="desk-aside" aria-label="Antes de empezar">
            <div className="note">
              <h3>
                <Icon name="contrast" />
                Qué analizamos
              </h3>
              <p>Afirmaciones verificables sobre ansiedad y depresión. Las opiniones y experiencias personales no se puntúan.</p>
            </div>
            <div className="note">
              <h3>
                <Icon name="info" />
                Qué no hacemos
              </h3>
              <p>No evaluamos a quien publica ni a quien consulta, y no damos diagnósticos ni indicaciones de tratamiento. Consulta la <a href="/orientacion">orientación profesional</a> si buscas ayuda.</p>
            </div>
            <div className="note">
              <h3>
                <Icon name="privacy" />
                Tu privacidad
              </h3>
              <p>Sin cuentas, sin historial y sin guardar el contenido que compartes.</p>
            </div>
          </aside>

          <div className={state.kind === "result" ? "status-col wide" : "status-col"}>
            <div className="sr-only" role="status">{waiting ? "En espera por el límite por minuto del servicio. El análisis continuará solo." : busy ? processingLabel : ""}</div>
            {state.kind === "processing" && <ProcessingPanel onCancel={props.onCancel} title={processingLabel} />}
            {state.kind === "waiting" && <WaitingPanel until={state.until} onCancel={props.onCancel} />}
            {state.kind === "error" && limited && <LimitPanel panelRef={panelRef} state={state} onRetry={props.onRetry} />}
            {(state.kind === "unavailable" || (state.kind === "error" && !limited)) && (
              <FailurePanel panelRef={panelRef} state={state} onRetry={props.onRetry} />
            )}
            {state.kind === "result" && (
              <NoClaimsPanel panelRef={panelRef} onReset={props.onReset} result={state.result} platform={platform} />
            )}
          </div>
        </div>
      </section>
      {finished && <ResponsibleUse />}
    </>
  );
}

/* ---------- Controller ---------- */

export function VerificationDesk({ liveAnalysis, submissionDisabled = false }: {
  liveAnalysis?: LiveAnalysis; submissionDisabled?: boolean;
}) {
  const [state, setState] = useState<DeskState>({ kind: "idle" });
  const [platform, setPlatform] = useState<Platform>(liveAnalysis?.media?.anyPublicReel ? "instagram" : "tiktok");
  const [value, setValue] = useState("");
  const pending = useRef<AbortController | null>(null);
  const lastRequest = useRef<AnalyzeRequest | null>(null);
  const focusRequest = useRef<"intro" | "input" | "error" | "panel" | "result" | null>(null);

  const introRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => {
    pending.current?.abort();
    pending.current = null;
    lastRequest.current = null;
  }, []);

  useEffect(() => {
    const target = focusRequest.current;
    if (!target) return;
    focusRequest.current = null;
    const element = { intro: introRef, input: inputRef, error: errorRef, panel: panelRef, result: resultRef }[target].current;
    if (target === "result") window.scrollTo({ top: 0 });
    element?.focus({ preventScroll: target === "result" });
  }, [state]);

  const go = (next: DeskState, focus: typeof focusRequest.current = null) => {
    focusRequest.current = focus;
    setState(next);
  };

  const clearAnalysis = (focus?: "intro" | "input") => {
    pending.current?.abort();
    pending.current = null;
    lastRequest.current = null;
    go({ kind: "idle" }, focus);
  };

  const analyze = async (request: AnalyzeRequest) => {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    lastRequest.current = request;
    go({ kind: "processing" });
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: ANALYZE_ACCEPT },
        body: JSON.stringify(request),
        signal: controller.signal,
        cache: "no-store",
      });
      const data = await readAnalysis(response, (progress) => {
        if (pending.current !== controller) return;
        go(progress.status === "waiting"
          ? { kind: "waiting", until: Date.now() + progress.retryAfterSeconds * 1_000 }
          : { kind: "processing" });
      });
      if (pending.current !== controller) return;
      if (data.status === "completed") {
        lastRequest.current = null;
        setPlatform(request.platform);
        go({ kind: "result", result: data }, data.summary.totalClaims > 0 ? "result" : "panel");
      } else if (data.code === "CONTENT_UNAVAILABLE") {
        go({ kind: "unavailable", category: data.category, message: data.message, next: data.next }, "panel");
      } else if (data.category === "invalid_input") {
        // Only problems with what was typed belong to the field. A long transcript is not one of them.
        go({ kind: "invalid", message: data.message }, "error");
      } else {
        go({
          kind: "error", message: data.message, category: data.category, next: data.next,
          ...(data.retryAfterSeconds ? { retryAt: Date.now() + data.retryAfterSeconds * 1_000 } : {}),
        }, "panel");
      }
    } catch {
      if (pending.current === controller) {
        go({ kind: "error", message: "No pudimos recibir el resultado del análisis." }, "panel");
      }
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  };

  return (
    <VerificationView
      state={state}
      platform={platform}
      value={value}
      liveAnalysis={liveAnalysis}
      submissionDisabled={submissionDisabled}
      onPlatformChange={(next) => {
        clearAnalysis();
        setPlatform(next);
        setValue("");
      }}
      onValueChange={(next) => {
        if (state.kind !== "idle" || pending.current) clearAnalysis();
        setValue(next);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (submissionDisabled || pending.current) return;
        const check = checkInput(platform, value);
        if (!check.ok) return go({ kind: "invalid", message: check.message }, "error");
        void analyze(platform === "whatsapp"
          ? { platform, inputType: "text", content: value }
          : { platform, inputType: "url", content: value });
      }}
      onCancel={() => clearAnalysis("input")}
      onReset={() => {
        clearAnalysis("intro");
        setValue("");
      }}
      onRetry={() => { if (lastRequest.current) void analyze(lastRequest.current); }}
      introRef={introRef}
      inputRef={(element) => { inputRef.current = element; }}
      errorSummaryRef={errorRef}
      panelRef={panelRef}
      resultRef={resultRef}
    />
  );
}
