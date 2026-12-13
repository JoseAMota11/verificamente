import "server-only";

/** Upstash Redis over its REST API. One attempt, no redirects, and no detail ever leaves this module. */
const TIMEOUT_MS = 3_000;

export type SharedStore = {
  command: (args: readonly (string | number)[]) => Promise<unknown>;
};

export class SharedStoreError extends Error {
  constructor() {
    super("shared_store_unavailable");
    this.name = "SharedStoreError";
  }
}

/** Undefined when the deployment has not configured the store. Callers must then refuse the work. */
export function sharedStore(env: Record<string, string | undefined> = process.env): SharedStore | undefined {
  const url = env.UPSTASH_REDIS_REST_URL?.trim();
  const token = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token || !/^[\x21-\x7e]+$/u.test(token) || !URL.canParse(url) || new URL(url).protocol !== "https:") return;
  return {
    async command(args) {
      try {
        const response = await fetch(url, {
          method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS),
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify(args),
        });
        if (!response.ok) {
          void response.body?.cancel().catch(() => {});
          throw new SharedStoreError();
        }
        const body: unknown = await response.json();
        if (!body || typeof body !== "object" || !("result" in body)) throw new SharedStoreError();
        return body.result;
      } catch {
        throw new SharedStoreError();
      }
    },
  };
}

/** A Lua script runs atomically, with the Redis server clock as the one clock for every instance. */
export function evalScript(store: SharedStore, script: string, keys: readonly string[], args: readonly (string | number)[]) {
  return store.command(["EVAL", script, keys.length, ...keys, ...args]);
}
