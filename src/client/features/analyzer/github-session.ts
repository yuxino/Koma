import { readSessionResponse } from "../../shared/session-request.js";
import { useCallback, useEffect, useRef, useState } from "react";

export interface GithubSession {
  enabled: boolean;
  authenticated: boolean;
  user?: { id: string; login: string; name: string | null; avatarUrl: string };
  legacyJobCount?: number;
}

export function isGithubSession(value: unknown): value is GithubSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<GithubSession>;
  if (typeof session.enabled !== "boolean" || typeof session.authenticated !== "boolean") return false;
  return !session.authenticated || Boolean(session.user && typeof session.user.id === "string" && typeof session.user.login === "string");
}

export function useGithubSession(expectedSession = false) {
  const [session, setSession] = useState<GithubSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [expired, setExpired] = useState(false);
  const [revision, setRevision] = useState(0);
  const requestRevision = useRef(0);
  const authenticatedRef = useRef(false);
  const expectedSessionRef = useRef(expectedSession);
  const refresh = useCallback(() => {
    setLoading(current => current || !authenticatedRef.current);
    setRevision(value => value + 1);
  }, []);
  const expire = useCallback(() => {
    requestRevision.current += 1;
    authenticatedRef.current = false;
    setSession((current) => ({ enabled: current?.enabled ?? true, authenticated: false }));
    setExpired(true);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let fetching = false;
    async function readSession() {
      if (fetching) return;
      fetching = true;
      const expectedRevision = requestRevision.current;
      const timeout = AbortSignal.timeout(8000);
      const signal = AbortSignal.any([controller.signal, timeout]);
      try {
        const response = await readSessionResponse("/api/auth/session", signal);
        if (!response.ok) throw new Error("Session unavailable");
        const next: unknown = await response.json();
        if (!isGithubSession(next)) throw new Error("Session unavailable");
        if (!signal.aborted && expectedRevision === requestRevision.current) {
          if ((authenticatedRef.current || expectedSessionRef.current) && !next.authenticated) setExpired(true);
          expectedSessionRef.current = false;
          authenticatedRef.current = next.authenticated;
          setSession(next);
          setUnavailable(false);
          if (next.authenticated) setExpired(false);
        }
      } catch {
        if (!controller.signal.aborted && expectedRevision === requestRevision.current) setUnavailable(true);
      } finally {
        fetching = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void readSession();
    const focus = () => { if (document.visibilityState === "visible") void readSession(); };
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", focus);
    return () => { controller.abort(); window.removeEventListener("focus", focus); document.removeEventListener("visibilitychange", focus); };
  }, [revision]);

  const logout = useCallback(async () => {
    const response = await fetch("/api/auth/session", { method: "DELETE", headers: { "X-Koma-Client": "1" } });
    if (!response.ok && response.status !== 401) throw new Error("logout_failed");
    requestRevision.current += 1;
    authenticatedRef.current = false;
    setSession((current) => ({ enabled: current?.enabled ?? true, authenticated: false }));
    setExpired(false);
  }, []);

  return { session, loading, unavailable, expired, expire, refresh, logout };
}
