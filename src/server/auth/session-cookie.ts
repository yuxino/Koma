export const SESSION_COOKIE = "koma_session";
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
export function readTokenCookie(header: string | undefined, name: string): string | null {
  for (const part of String(header || "").split(";")) {
    const index = part.indexOf("=");
    if (index < 0 || part.slice(0, index).trim() !== name) continue;
    const token = part.slice(index + 1).trim();
    return TOKEN_PATTERN.test(token) ? token : null;
  }
  return null;
}

// A presentation hint only; authentication always requires server-side verification.
export function hasAccountSessionCookie(header: string | undefined): boolean {
  return readTokenCookie(header, SESSION_COOKIE) !== null;
}
