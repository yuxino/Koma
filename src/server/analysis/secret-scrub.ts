/** Remove API keys and bearer tokens from messages that may be shown, stored, or logged. */
export function scrubSecrets(message: string, secrets: readonly string[] = []): string {
  let safe = message;
  for (const secret of secrets) {
    if (secret) safe = safe.split(secret).join("[redacted]");
  }
  return safe
    .replace(/Bearer\s+[^\s,;]+/gi, "Bearer [redacted]")
    .replace(/\b(?:sk|key|gsk|xai)-?[A-Za-z0-9._-]{8,}\b/gi, "[redacted]")
    .replace(/\bAIza[A-Za-z0-9._-]{8,}\b/g, "[redacted]");
}
