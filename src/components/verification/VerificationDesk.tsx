"use client";

import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { ResultMetadata, ResultView } from "@/components/results/ResultView";
import { formatPercent } from "@/components/results/status";
import { Icon } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";
import type { AnalyzeRequest } from "@/lib/validation/analyze-request";
import { analyzeResponseSchema, type AnalysisResult, type Platform } from "@/types/analysis";
import { platformMeta, platforms } from "./platforms";
import { checkInput } from "./validate";

export type DeskState =
  | { kind: "idle" }
  | { kind: "invalid"; message: string }
  | { kind: "processing"; example?: boolean }
  | { kind: "unavailable" }
  | { kind: "error"; message: string }
  | { kind: "result"; result: AnalysisResult };

type DemoExample = { id: string; platform: Platform; academicText?: string };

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
        <h2>{title}</h2>
        <button className="btn secondary small" type="button" onClick={onCancel}>Cancelar análisis</button>
      </div>
    </div>
  );
}

type PanelProps = { panelRef?: Ref<HTMLDivElement> };

function UnavailablePanel({ panelRef, hasExamples }: PanelProps & { hasExamples: boolean }) {
  return (
    <div className="state-panel quiet" tabIndex={-1} ref={panelRef} aria-labelledby="st-unavailable">
      <Illustration name="empty-state" />
      <div>
        <h2 id="st-unavailable">No podemos analizar este contenido</h2>
        <p>
          {hasExamples
            ? "Puedes abrir un ejemplo preparado en el formulario."
            : "La demostración requiere ejemplos revisados y todavía no hay ninguno disponible."}
        </p>
        <p className="small muted">Lo que compartiste sigue en el formulario.</p>
        <div className="actions">
          <a href="#entrada">Revisar lo que compartiste</a>
        </div>
      </div>
    </div>
  );
}

function NoClaimsPanel({ panelRef, onReset, result, platform }: PanelProps & {
  onReset: () => void; result: AnalysisResult; platform: Platform;
}) {
  return (
    <div className="state-panel quiet" tabIndex={-1} ref={panelRef} aria-labelledby="st-no-claims">
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className="state-art">
        <circle cx="100" cy="100" r="76" fill="#F5F4EC" stroke="#123B38" strokeWidth="4" />
        <rect x="58" y="80" width="84" height="10" rx="5" fill="#DCDBD2" />
        <rect x="58" y="100" width="64" height="10" rx="5" fill="#DCDBD2" />
        <rect x="58" y="120" width="74" height="10" rx="5" fill="#DCDBD2" />
      </svg>
      <div>
        <h2 id="st-no-claims" className="mt-4">
          No encontramos afirmaciones verificables sobre ansiedad o depresión
        </h2>
        <ResultMetadata result={result} platform={platform} />
        <p>
          Esto no significa que el contenido sea confiable ni que sea falso. Solo indica que no contiene afirmaciones que
          podamos contrastar con nuestros criterios.
        </p>
        <p className="small muted">Para preguntas de salud personal, consulta la <a href="/orientacion">orientación profesional</a>.</p>
        <p className="small muted">
          Afirmaciones evaluadas: {result.summary.evaluatedClaims} · Porcentaje sin respaldo:{" "}
          {formatPercent(result.summary.unsupportedPercentage)} · Cobertura: {formatPercent(result.summary.coveragePercentage)}
        </p>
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

function ErrorPanel({ panelRef, message, onRetry }: PanelProps & { message: string; onRetry: () => void }) {
  return (
    <div className="state-panel error" tabIndex={-1} ref={panelRef} aria-labelledby="st-error">
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className="state-art">
        <circle cx="100" cy="100" r="76" fill="#F5F4EC" stroke="#123B38" strokeWidth="4" strokeDasharray="300 18" />
        <rect x="50" y="94" width="44" height="12" rx="6" fill="#A63D2E" />
        <rect x="104" y="80" width="44" height="12" rx="6" fill="#A63D2E" transform="rotate(-24 126 86)" />
      </svg>
      <div>
        <h2 id="st-error">No pudimos completar el análisis</h2>
        <p>{message} Tu contenido sigue en el formulario.</p>
        <div className="actions">
          <button className="btn" type="button" onClick={onRetry}>
            <Icon name="reset" />
            Intentar de nuevo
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
  examples: DemoExample[];
  onExample: (example: DemoExample) => void;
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
  const { state, platform, value, examples, introRef, inputRef, errorSummaryRef, panelRef, resultRef } = props;

  if (state.kind === "result" && state.result.summary.totalClaims > 0) {
    return (
      <ResultView
        result={state.result}
        platform={platform}
        onReset={props.onReset}
        headingRef={resultRef}
      />
    );
  }

  const busy = state.kind === "processing";
  const openingExample = state.kind === "processing" && state.example;
  const processingLabel = openingExample ? "Abriendo el ejemplo…" : "Analizando el contenido…";
  const invalid = state.kind === "invalid";
  const isText = platform === "whatsapp";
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
              Selecciona la plataforma y comparte un enlace directo o un fragmento de texto para buscar una coincidencia
              con un ejemplo revisado.
            </p>
            <div className="notice demo notice-wide">
              <Icon name="example" />
              <p className="mb-0">
                <strong>Modo demostración.</strong>{" "}
                {examples.some(({ academicText }) => academicText)
                  ? "Los escenarios académicos muestran resultados precalculados, sin análisis en vivo."
                  : examples.length ? "Puedes consultar resultados de ejemplos revisados."
                    : "Todavía no hay ejemplos revisados disponibles."}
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
          <form className="desk-form" method="post" autoComplete="off" noValidate aria-labelledby="form-title" onSubmit={props.onSubmit}>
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
                {isText
                  ? "Pega un fragmento educativo sin nombres ni datos personales."
                  : `Usa la dirección completa (https://www.${platform}.com/…). No descargamos videos ni seguimos enlaces acortados.`}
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

              {examples.length > 0 && (
                <>
                  <div className="or" id="ejemplos-titulo">o usa un ejemplo preparado</div>
                  <div className="examples" role="group" aria-labelledby="ejemplos-titulo">
                    {examples.map((example) => {
                      const { icon, name } = platformMeta[example.platform];
                      if (example.academicText) {
                        const title = example.platform === "whatsapp" ? "Texto académico" : "Guion académico";
                        return (
                          <details key={example.id} className="academic-example">
                            <summary>{title} de {name}</summary>
                            <figure className="academic-quote">
                              <p className="academic-quote-label">
                                <span aria-hidden="true">“</span>
                                {example.platform === "whatsapp" ? "Afirmaciones a verificar" : "Afirmación a verificar"}
                              </p>
                              <blockquote>{example.academicText}</blockquote>
                              <figcaption>
                                {example.platform === "whatsapp" ? "Texto ficticio" : "Guion ficticio"} para la demostración
                              </figcaption>
                            </figure>
                            <button className="example" type="button" disabled={busy}
                              onClick={() => props.onExample(example)}>
                              Ver resultado de {name}
                            </button>
                          </details>
                        );
                      }
                      return (
                        <button className="example" type="button" key={example.id}
                          disabled={busy} onClick={() => props.onExample(example)}>
                          <Icon name={icon} />
                          <b>Ejemplo de {name}</b>
                          <Icon name="arrow-right" />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="submit-row">
              <p className="privacy">
                <Icon name="privacy" />
                <span>No guardamos lo que compartes. En modo demostración, el contenido no se envía a servicios externos.</span>
              </p>
              <button className="btn" type="submit" disabled={busy}>
                {busy ? (
                  <>
                    {openingExample ? "Abriendo ejemplo" : "Analizando"}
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

          <div className="status-col">
            <div className="sr-only" role="status">{busy ? processingLabel : ""}</div>
            {state.kind === "processing" && <ProcessingPanel onCancel={props.onCancel} title={processingLabel} />}
            {state.kind === "unavailable" && <UnavailablePanel panelRef={panelRef} hasExamples={examples.length > 0} />}
            {state.kind === "error" && <ErrorPanel panelRef={panelRef} message={state.message} onRetry={props.onRetry} />}
            {state.kind === "result" && (
              <NoClaimsPanel panelRef={panelRef} onReset={props.onReset} result={state.result} platform={platform} />
            )}
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- Controller ---------- */

export function VerificationDesk({ examples }: { examples: DemoExample[] }) {
  const [state, setState] = useState<DeskState>({ kind: "idle" });
  const [platform, setPlatform] = useState<Platform>("tiktok");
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
    go({ kind: "processing", example: request.inputType === "example" });
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal: controller.signal,
        cache: "no-store",
      });
      const parsed = analyzeResponseSchema.safeParse(await response.json());
      if (pending.current !== controller) return;
      if (!parsed.success || response.ok !== (parsed.data.status === "completed")) {
        throw new Error("Invalid analysis response");
      }
      const data = parsed.data;
      if (data.status === "completed") {
        lastRequest.current = null;
        setPlatform(request.platform);
        if (request.inputType === "example") setValue("");
        go({ kind: "result", result: data }, data.summary.totalClaims > 0 ? "result" : "panel");
      } else if (data.code === "CONTENT_UNAVAILABLE") {
        go({ kind: "unavailable" }, "panel");
      } else if (data.code === "INVALID_INPUT" || data.code === "INPUT_TOO_LONG") {
        go({ kind: "invalid", message: data.message }, "error");
      } else {
        go({ kind: "error", message: data.message }, "panel");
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
      examples={examples}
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
        if (pending.current) return;
        const check = checkInput(platform, value);
        if (!check.ok) return go({ kind: "invalid", message: check.message }, "error");
        void analyze(platform === "whatsapp"
          ? { platform, inputType: "text", content: value }
          : { platform, inputType: "url", content: value });
      }}
      onExample={({ id, platform }) => { void analyze({ platform, inputType: "example", exampleId: id }); }}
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
