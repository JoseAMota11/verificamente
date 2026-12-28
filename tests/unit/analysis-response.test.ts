// How the browser reads one analysis: plain JSON, or NDJSON progress that ends with the same outcome.
import { expect, it, vi } from "vitest";
import { readAnalysis } from "@/components/verification/analysis-response";
import { browserResult } from "../fixtures/analysis/browser-results";

const failure = { status: "error", code: "SERVICE_UNAVAILABLE", message: "Mensaje.", category: "temporary_limit", retryAfterSeconds: 30 };
const waiting = { status: "waiting", retryAfterSeconds: 12 };
const encode = (...events: unknown[]) => events.map((event) => `${JSON.stringify(event)}\n`).join("");

function stream(text: string, size = text.length, status = 200) {
  const bytes = new TextEncoder().encode(text);
  return new Response(new ReadableStream({
    start(controller) {
      for (let at = 0; at < bytes.length; at += size) controller.enqueue(bytes.slice(at, at + size));
      controller.close();
    },
  }), { status, headers: { "Content-Type": "application/x-ndjson" } });
}

it("reads plain JSON and requires the status to match the outcome", async () => {
  const progress = vi.fn();
  expect(await readAnalysis(Response.json(browserResult("mixed")), progress)).toMatchObject({ status: "completed" });
  expect(await readAnalysis(Response.json(failure, { status: 503 }), progress)).toEqual(failure);
  await expect(readAnalysis(Response.json(failure), progress)).rejects.toThrow();
  await expect(readAnalysis(Response.json(browserResult("mixed"), { status: 503 }), progress)).rejects.toThrow();
  expect(progress).not.toHaveBeenCalled();
});

it.each([1, 7, 10_000])("reports progress in order and returns the outcome, in chunks of %i bytes", async (size) => {
  const progress = vi.fn();
  const result = await readAnalysis(stream(encode(waiting, { status: "processing" }, browserResult("mixed")), size), progress);
  expect(result).toEqual(browserResult("mixed"));
  expect(progress.mock.calls).toEqual([[waiting], [{ status: "processing" }]]);
  expect(await readAnalysis(stream(encode(waiting, failure), size), progress)).toEqual(failure);
});

it.each([
  ["a stream that ends early", encode(waiting)],
  ["an unknown event", encode({ status: "queued" })],
  ["extra fields", encode({ ...waiting, provider: "private" })],
  ["an unbounded wait", encode({ status: "waiting", retryAfterSeconds: 86_400 })],
  ["invalid JSON", "{\n"],
])("rejects %s", async (_name, text) => {
  await expect(readAnalysis(stream(text), () => {})).rejects.toThrow();
});

/** A response whose connection stays open, as when the server has not closed it. */
function open(text: string, { status = 200, onCancel = () => {} }: { status?: number; onCancel?: () => void | Promise<void> } = {}) {
  const cancel = vi.fn(onCancel);
  const body = new ReadableStream<Uint8Array>({
    start(controller) { if (text) controller.enqueue(new TextEncoder().encode(text)); }, cancel,
  });
  return { response: new Response(body, { status, headers: { "Content-Type": "application/x-ndjson" } }), cancel };
}

it.each([
  ["the outcome", encode(waiting, failure), true],
  ["the outcome followed by more data", `${encode(failure)}{`, true],
  ["invalid JSON", "{\n", false],
  ["an unknown event", encode({ status: "queued" }), false],
  ["invalid UTF-8", undefined, false],
] as const)("stops the transfer and releases the stream after %s", async (_name, text, accepted) => {
  const { response, cancel } = open(text ?? "");
  if (text === undefined) {
    const bytes = new ReadableStream<Uint8Array>({ start(controller) { controller.enqueue(new Uint8Array([0xff, 0x0a])); }, cancel });
    const invalid = new Response(bytes, { headers: { "Content-Type": "application/x-ndjson" } });
    await expect(readAnalysis(invalid, () => {})).rejects.toThrow();
    expect(invalid.body!.locked).toBe(false);
  } else {
    const run = readAnalysis(response, () => {});
    await (accepted ? expect(run).resolves.toEqual(failure) : expect(run).rejects.toThrow());
    expect(response.body!.locked).toBe(false);
  }
  expect(cancel).toHaveBeenCalledOnce();
});

it("stops the transfer when the progress callback fails, or when the status is not a success", async () => {
  const first = open(encode(waiting));
  await expect(readAnalysis(first.response, () => { throw new Error("callback"); })).rejects.toThrow("callback");
  expect(first.cancel).toHaveBeenCalledOnce();
  expect(first.response.body!.locked).toBe(false);
  const second = open(encode(failure), { status: 503 });
  await expect(readAnalysis(second.response, () => {})).rejects.toThrow("Invalid analysis response");
  expect(second.cancel).toHaveBeenCalledOnce();
});

it("keeps the outcome when stopping the transfer fails or never settles", async () => {
  for (const onCancel of [() => Promise.reject(new Error("cancel")), () => new Promise<void>(() => {})]) {
    expect(await readAnalysis(open(encode(failure), { onCancel }).response, () => {})).toEqual(failure);
  }
});

it("reports the original reason and releases the stream when the request is aborted", async () => {
  let source!: ReadableStreamDefaultController<Uint8Array>;
  const response = new Response(new ReadableStream<Uint8Array>({ start(controller) { source = controller; } }), {
    headers: { "Content-Type": "application/x-ndjson" },
  });
  const progress = vi.fn();
  const run = readAnalysis(response, progress);
  source.enqueue(new TextEncoder().encode(encode(waiting)));
  await vi.waitFor(() => expect(progress).toHaveBeenCalledOnce());
  const reason = new DOMException("aborted", "AbortError");
  source.error(reason);
  await expect(run).rejects.toBe(reason);
  expect(response.body!.locked).toBe(false);
});
