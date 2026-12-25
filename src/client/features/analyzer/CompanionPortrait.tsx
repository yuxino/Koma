export function CompanionPortrait({ className = "" }: { className?: string }) {
  return <span className={`companion-portrait ${className}`.trim()} aria-hidden="true">
    <img src="/koma-family-logo-256.webp?v=4" alt="" width="256" height="256" decoding="async" />
  </span>;
}
