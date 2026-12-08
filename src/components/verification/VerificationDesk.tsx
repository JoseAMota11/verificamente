"use client";

import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { IllustrativeNotice, ResultView } from "@/components/results/ResultView";
import { Icon } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";
import { illustrativeExamples, type IllustrativeExample } from "@/data/illustrative-results";
import type { Platform } from "@/types/analysis";
import { platformMeta, platforms } from "./platforms";
import { checkInput } from "./validate";

export type DeskState =
  | { kind: "idle" }
  | { kind: "invalid"; message: string }
  | { kind: "processing" }
  | { kind: "unavailable" }
  | { kind: "error" }
  | { kind: "result"; example: IllustrativeExample };

/* ---------- State panels ---------- */

function ProcessingPanel() {
  return (
    <div className="state-panel" role="status">
      <svg className="lens-anim" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id="lens-clip">
            <circle cx="100" cy="100" r="74" />
          </clipPath>
        </defs>
        <circle cx="100" cy="100" r="76" fill="#F5F4EC" />
        <g clipPath="url(#lens-clip)">
          <rect className="frag" style={{ ["--r" as string]: "34deg" }} x="46" y="66" width="70" height="11" rx="5.5" fill="#D8AB68" />
          <rect className="frag" style={{ ["--r" as string]: "-26deg" }} x="52" y="88" width="90" height="11" rx="5.5" fill="#176B63" />
          <rect className="frag" style={{ ["--r" as string]: "18deg" }} x="44" y="110" width="80" height="11" rx="5.5" fill="#D9806A" />
          <rect className="frag" style={{ ["--r" as string]: "-40deg" }} x="56" y="132" width="64" height="11" rx="5.5" fill="#A9CFC4" />
        </g>
        <circle cx="100" cy="100" r="76" fill="none" stroke="#123B38" strokeWidth="4" />
      </svg>
      <div>
        <h2>Analizando el contenido…</h2>
        <p>Estamos identificando las afirmaciones y buscándolas en el catálogo de criterios. Puede tardar unos segundos.</p>
        <p className="small muted mb-0">No mostramos un porcentaje de avance porque no podemos medirlo con precisión.</p>
      </div>
    </div>
  );
}

type PanelProps = { panelRef?: Ref<HTMLDivElement>; onReset: () => void; onUseExample: () => void };

function UnavailablePanel({ panelRef, onUseExample }: PanelProps) {
  return (
    <div className="state-panel quiet" tabIndex={-1} ref={panelRef} aria-labelledby="st-unavailable">
      <Illustration name="empty-state" />
      <div>
        <h2 id="st-unavailable">No podemos analizar este contenido</h2>
        <p>
          En esta demostración solo analizamos ejemplos preparados. No descargamos videos ni inventamos resultados para
          contenido que no conocemos.
        </p>
        <p className="small muted">Lo que compartiste sigue en el formulario.</p>
        <div className="actions">
          <button className="btn" type="button" onClick={onUseExample}>
            Usar un ejemplo preparado
          </button>
          <a href="#entrada">Revisar lo que compartiste</a>
        </div>
      </div>
    </div>
  );
}

function NoClaimsPanel({ panelRef, onReset, illustrative }: PanelProps & { illustrative: boolean }) {
  return (
    <div className="state-panel quiet" tabIndex={-1} ref={panelRef} aria-labelledby="st-no-claims">
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className="state-art">
        <circle cx="100" cy="100" r="76" fill="#F5F4EC" stroke="#123B38" strokeWidth="4" />
        <rect x="58" y="80" width="84" height="10" rx="5" fill="#DCDBD2" />
        <rect x="58" y="100" width="64" height="10" rx="5" fill="#DCDBD2" />
        <rect x="58" y="120" width="74" height="10" rx="5" fill="#DCDBD2" />
      </svg>
      <div>
        {illustrative && <IllustrativeNotice />}
        <h2 id="st-no-claims" className="mt-4">
          No encontramos afirmaciones verificables sobre ansiedad o depresión
        </h2>
        <p>
          Esto no significa que el contenido sea confiable ni que sea falso. Solo indica que no contiene afirmaciones que
          podamos contrastar con nuestros criterios.
        </p>
        <p className="small muted">Afirmaciones evaluadas: 0 · Porcentaje sin respaldo: N/D · Cobertura: N/D</p>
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

function ErrorPanel({ panelRef, onUseExample, onRetry }: PanelProps & { onRetry: () => void }) {
  return (
    <div className="state-panel error" tabIndex={-1} ref={panelRef} aria-labelledby="st-error">
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className="state-art">
        <circle cx="100" cy="100" r="76" fill="#F5F4EC" stroke="#123B38" strokeWidth="4" strokeDasharray="300 18" />
        <rect x="50" y="94" width="44" height="12" rx="6" fill="#A63D2E" />
        <rect x="104" y="80" width="44" height="12" rx="6" fill="#A63D2E" transform="rotate(-24 126 86)" />
      </svg>
      <div>
        <h2 id="st-error">No pudimos completar el análisis</h2>
        <p>Hubo un problema con el servicio de análisis. Tu contenido sigue en el formulario y no lo guardamos.</p>
        <div className="actions">
          <button className="btn" type="button" onClick={onRetry}>
            <Icon name="reset" />
            Intentar de nuevo
          </button>
          <button className="btn quiet" type="button" onClick={onUseExample}>
            Usar un ejemplo preparado
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Presentational view (no hooks; unit-testable per state) ---------- */

export type VerificationViewProps = {
  state: DeskState;
  platform: Platform;
  value: string;
  onPlatformChange: (platform: Platform) => void;
  onValueChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onExample: (example: IllustrativeExample) => void;
  onReset: () => void;
  onRetry: () => void;
  introRef?: Ref<HTMLHeadingElement>;
  errorSummaryRef?: Ref<HTMLDivElement>;
  panelRef?: Ref<HTMLDivElement>;
  resultRef?: Ref<HTMLHeadingElement>;
};

export function VerificationView(props: VerificationViewProps) {
  const { state, platform, value, introRef, errorSummaryRef, panelRef, resultRef } = props;

  if (state.kind === "result" && state.example.result.summary.totalClaims > 0) {
    return (
      <ResultView
        result={state.example.result}
        platform={state.example.platform}
        illustrative
        onReset={props.onReset}
        headingRef={resultRef}
      />
    );
  }

  const busy = state.kind === "processing";
  const invalid = state.kind === "invalid";
  const isText = platform === "whatsapp";
  const focusExamples = () => {
    const first = document.querySelector<HTMLButtonElement>(".examples .example");
    first?.focus();
  };
  const panelProps = { panelRef, onReset: props.onReset, onUseExample: focusExamples };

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
              Indica de dónde viene el contenido y compártelo aquí. Te mostraremos qué afirmaciones encontramos y qué dice
              la evidencia sobre cada una.
            </p>
            <div className="notice demo notice-wide">
              <Icon name="example" />
              <p className="mb-0">
                <strong>Modo demostración.</strong> Por ahora no se analiza contenido real. Si compartes un enlace o un
                texto, te diremos que no está disponible en lugar de inventar un resultado. Los ejemplos muestran una vista
                ilustrativa del diseño.
              </p>
            </div>
          </div>
          <div className="art">
            <Illustration name="verification" />
          </div>
        </div>
      </section>

      <section className="desk" aria-label="Verificación">
        <div className="wrap grid">
          <form className="desk-form" noValidate aria-labelledby="form-title" onSubmit={props.onSubmit}>
            <h2 id="form-title" className="sr-only">
              Formulario de verificación
            </h2>
            {invalid && (
              <div className="error-summary" tabIndex={-1} ref={errorSummaryRef} aria-labelledby="error-summary-title">
                <h2 id="error-summary-title">
                  <Icon name="alert" />
                  Revisa un dato antes de continuar
                </h2>
                <a href="#entrada">{state.message}</a>
              </div>
            )}

            <fieldset className="field-block" disabled={busy}>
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
                {isText
                  ? "Copia el mensaje tal como lo recibiste. No incluyas nombres ni datos personales."
                  : `Usa la dirección completa (https://www.${platform}.com/…). No descargamos videos ni seguimos enlaces acortados.`}
              </p>
              {isText ? (
                <textarea
                  className="input"
                  id="entrada"
                  value={value}
                  disabled={busy}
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
                    disabled={busy}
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

              <div className="or" id="ejemplos-titulo">
                o usa un ejemplo preparado
              </div>
              <div className="examples" role="group" aria-labelledby="ejemplos-titulo">
                {illustrativeExamples.map((example) => (
                  <button
                    className="example"
                    type="button"
                    key={example.id}
                    disabled={busy}
                    onClick={() => props.onExample(example)}
                  >
                    <Icon name={platformMeta[example.platform].icon} />
                    <span>
                      <b>{example.title}</b>
                      <span className="small">{example.description}</span>
                    </span>
                    <Icon name="arrow-right" />
                  </button>
                ))}
              </div>
            </div>

            <div className="submit-row">
              <p className="privacy">
                <Icon name="privacy" />
                <span>No guardamos lo que compartes. En modo demostración, el contenido no se envía a servicios externos.</span>
              </p>
              <button className="btn" type="submit" disabled={busy}>
                {busy ? (
                  <>
                    Analizando
                    <span className="spinner-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                  </>
                ) : (
                  <>
                    Analizar contenido <Icon name="arrow-right" className="icon icon-go" />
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
              <p>No evaluamos a quien publica ni a quien consulta, y no damos diagnósticos.</p>
            </div>
            <div className="note">
              <h3>
                <Icon name="privacy" />
                Tu privacidad
              </h3>
              <p>Sin cuentas, sin historial y sin guardar el contenido que compartes.</p>
            </div>
          </aside>

          <div className="status-col" aria-live="polite">
            {state.kind === "processing" && <ProcessingPanel />}
            {state.kind === "unavailable" && <UnavailablePanel {...panelProps} />}
            {state.kind === "error" && <ErrorPanel {...panelProps} onRetry={props.onRetry} />}
            {state.kind === "result" && <NoClaimsPanel {...panelProps} illustrative />}
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- Controller ---------- */

const reviewStates = ["inicial", "invalido", "procesando", "no-disponible", "sin-afirmaciones", "error", "resultado", "insuficiente"];

/** Development-only design review: /verificar?estado=<state>. Compiled out of production builds. */
function reviewState(): { state: DeskState; platform: Platform; value: string } | null {
  if (process.env.NODE_ENV !== "development") return null;
  const requested = new URLSearchParams(window.location.search).get("estado");
  if (!requested || !reviewStates.includes(requested)) return null;
  const sample = "https://www.tiktok.com/@cuenta/video/0000000000";
  const [mixed, insufficient, noClaims] = illustrativeExamples;
  switch (requested) {
    case "invalido":
      return { state: { kind: "invalid", message: "No seguimos enlaces acortados. Copia la dirección completa del video desde la aplicación." }, platform: "tiktok", value: "https://bit.ly/enlace" };
    case "procesando":
      return { state: { kind: "processing" }, platform: "tiktok", value: sample };
    case "no-disponible":
      return { state: { kind: "unavailable" }, platform: "tiktok", value: sample };
    case "error":
      return { state: { kind: "error" }, platform: "tiktok", value: sample };
    case "sin-afirmaciones":
      return { state: { kind: "result", example: noClaims }, platform: "whatsapp", value: "" };
    case "resultado":
      return { state: { kind: "result", example: mixed }, platform: "tiktok", value: "" };
    case "insuficiente":
      return { state: { kind: "result", example: insufficient }, platform: "instagram", value: "" };
    default:
      return null;
  }
}

export function VerificationDesk() {
  const [state, setState] = useState<DeskState>({ kind: "idle" });
  const [platform, setPlatform] = useState<Platform>("tiktok");
  const [value, setValue] = useState("");
  // Pending focus request, consumed once after the next render (QA20).
  const focusRequest = useRef<"intro" | "error" | "panel" | "result" | null>(null);

  const introRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const review = reviewState();
    if (!review) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dev-only design review hook, absent from production builds
    setState(review.state);
    setPlatform(review.platform);
    setValue(review.value);
  }, []);

  // Move focus to the element that explains the new state.
  useEffect(() => {
    const target = focusRequest.current;
    if (!target) return;
    focusRequest.current = null;
    const element = { intro: introRef, error: errorRef, panel: panelRef, result: resultRef }[target].current;
    if (target === "result") window.scrollTo({ top: 0 });
    element?.focus({ preventScroll: target === "result" });
  }, [state]);

  const go = (next: DeskState, focus: NonNullable<typeof focusRequest.current>) => {
    focusRequest.current = focus;
    setState(next);
  };

  const submit = () => {
    if (state.kind === "processing") return;
    const check = checkInput(platform, value);
    if (!check.ok) return go({ kind: "invalid", message: check.message }, "error");
    // E01-D has no analysis service: no prepared content matches real input, so it is reported as unavailable,
    // never answered with an unrelated placeholder. E03 replaces this branch with POST /api/analyze.
    go({ kind: "unavailable" }, "panel");
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  const onExample = (example: IllustrativeExample) => {
    setPlatform(example.platform);
    setValue("");
    go({ kind: "result", example }, example.result.summary.totalClaims > 0 ? "result" : "panel");
  };

  const onReset = () => {
    setValue("");
    go({ kind: "idle" }, "intro");
  };

  return (
    <VerificationView
      state={state}
      platform={platform}
      value={value}
      onPlatformChange={(next) => {
        setPlatform(next);
        setValue("");
        setState({ kind: "idle" });
      }}
      onValueChange={setValue}
      onSubmit={onSubmit}
      onExample={onExample}
      onReset={onReset}
      onRetry={submit}
      introRef={introRef}
      errorSummaryRef={errorRef}
      panelRef={panelRef}
      resultRef={resultRef}
    />
  );
}
