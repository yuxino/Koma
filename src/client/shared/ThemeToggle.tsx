export function ThemeToggle({ language }: { language: string }) {
  const label = language.startsWith("zh") ? "切换明暗模式" : "Toggle light and dark mode";
  return (
    <button type="button" className="theme-toggle" aria-label={label} title={label}>
      <svg className="day-icon" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none">
        <circle cx="12" cy="12" r="4.4" /><path d="M12 1v2.5M12 20.5V23M1 12h2.5M20.5 12H23M4.2 4.2 6 6m12 12 1.8 1.8m0-15.6L18 6M6 18l-1.8 1.8" />
      </svg>
      <svg className="night-icon" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none">
        <path d="M20.8 14.2A9 9 0 0 1 9.8 3.1a9 9 0 1 0 11 11Z"/><path d="m17 2 .8 3.2L21 6l-3.2.8L17 10l-.8-3.2L13 6l3.2-.8Z" fill="currentColor" strokeWidth=".7" />
      </svg>
    </button>
  );
}
