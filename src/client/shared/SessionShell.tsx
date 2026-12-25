type Language = "en" | "zh";

interface SessionShellProps {
  language?: Language;
  onRetry?: () => void;
  failure?: "session" | "admin" | "page";
  label?: string;
}

// Used for the initial private HTML, React's session restore, and the first
// authenticated data request. The shape is determined by the URL alone.
export function SessionShell({ language, onRetry, failure = "session", label }: SessionShellProps) {
  const zh = language === "zh";
  const title = failure === "page" ? (zh ? "页面加载失败" : "Couldn’t load the page")
    : failure === "admin" ? (zh ? "暂时无法读取管理员会话" : "Couldn’t restore the administrator session")
    : (zh ? "暂时无法恢复会话" : "Couldn’t restore your session");
  return <div className="session-bootstrap-shell">
    <header className="session-bootstrap-header">
      <div>
        <img src="/koma-mark.webp" width="38" height="38" alt="" /><strong>Koma</strong>
        {!onRetry && <><span className="session-nav" aria-hidden="true"><i /><i /></span>
          <span className="session-tools" aria-hidden="true"><i /><i /><i /></span></>}
      </div>
    </header>
    <main aria-busy={!onRetry}>
      {onRetry ? <section className="session-bootstrap-retry" role="alert">
        <h1>{title}</h1>
        {failure === "session" && <p>{zh ? "重试不会退出账号。" : "Retrying won’t sign you out."}</p>}
        <button type="button" onClick={onRetry}>{zh ? "重试" : "Retry"}</button>
      </section> : <LoadingContent label={label ?? "Restoring session / 正在恢复会话"} />}
    </main>
  </div>;
}

export function LoadingContent({ label, result = false }: { label: string; result?: boolean }) {
  return <div className={result ? "session-preview result-preview" : "session-preview"} role="status" aria-label={label}>
    <div aria-hidden="true" className="session-heading"><i /><i /></div>
    <div aria-hidden="true" className="session-panel">
      <div className="session-source"><i /><span /></div>
      <div className="session-fields"><i /><i /><span /><i /></div>
      <div className="session-action"><i /><i /></div>
    </div>
  </div>;
}
