type Endpoint = "/api/auth/session" | "/api/admin/session";

interface PendingSession {
  endpoint: Endpoint;
  signal: AbortSignal;
  response: Promise<Response | Error>;
}

let pending: PendingSession | undefined;

function request(endpoint: Endpoint, signal: AbortSignal) {
  return fetch(endpoint, { signal, credentials: "same-origin", cache: "no-store" });
}

// Start alongside the route chunk. No session is saved in HTML, storage, or a shared cache.
export function startSessionRequest(endpoint: Endpoint) {
  const signal = AbortSignal.timeout(8000);
  pending = {
    endpoint,
    signal,
    response: request(endpoint, signal).catch(() => new Error("Session unavailable"))
  };
}

export async function readSessionResponse(endpoint: Endpoint, signal: AbortSignal): Promise<Response> {
  // StrictMode discards the first effect before its microtasks run.
  await Promise.resolve();
  signal.throwIfAborted();
  const initial = pending;
  if (!initial || initial.endpoint !== endpoint) return request(endpoint, signal);
  pending = undefined;
  if (initial.signal.aborted) return request(endpoint, signal);
  const result = await initial.response;
  signal.throwIfAborted();
  if (result instanceof Error) throw result;
  return result;
}
