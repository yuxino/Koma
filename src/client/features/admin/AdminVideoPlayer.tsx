import { WorkspacePlayer } from "../../shared/vido/WorkspacePlayer.js";
import { useEffect, useState } from "react";
import { classifyVideoProbe } from "./admin-dashboard.js";

type PlayerState = "missing" | "loading" | "ready" | "unsupported" | "unauthorized" | "failed";

export function AdminVideoPlayer({ language = "en", jobId, mediaAvailable, mimeType, videoUrl, labels }: {
  language?: "zh" | "en";
  jobId: string;
  mediaAvailable: boolean;
  mimeType?: string | null;
  videoUrl?: string | null;
  labels: { missing: string; loading: string; unsupported: string; unauthorized: string; failed: string };
}) {
  const src = videoUrl || `/api/admin/jobs/${encodeURIComponent(jobId)}/video`;
  const [state, setState] = useState<PlayerState>(mediaAvailable ? "loading" : "missing");

  useEffect(() => {
    if (!mediaAvailable) { setState("missing"); return undefined; }
    let cancelled = false;
    setState("loading");
    void fetch(src, { credentials: "same-origin", cache: "no-store", redirect: "manual", headers: { Range: "bytes=0-0" } })
      .then((response) => { if (!cancelled) setState(classifyVideoProbe(response.status, response.type)); })
      .catch(() => { if (!cancelled) setState("failed"); });
    return () => { cancelled = true; };
  }, [jobId, mediaAvailable, src]);

  if (state === "missing") return <PlayerMessage text={labels.missing} />;
  if (state === "unauthorized") return <PlayerMessage text={labels.unauthorized} />;
  if (state === "failed") return <PlayerMessage text={labels.failed} />;
  if (state === "unsupported") return <PlayerMessage text={labels.unsupported} />;
  return <div className="admin-video-stage">
    {state === "loading" && <p className="admin-video-status" role="status">{labels.loading}</p>}
    <WorkspacePlayer
      language={language}
      aria-label={language === "zh" ? "任务视频" : "Job video"}
      key={src}
      src={src}
      preload="metadata"
      data-mime={mimeType || "video/mp4"}
      onLoadedMetadata={() => setState("ready")}
      onError={() => setState("unsupported")}
    >
      {labels.unsupported}
    </WorkspacePlayer>
  </div>;
}

function PlayerMessage({ text }: { text: string }) {
  return <div className="admin-video-empty" role="status"><strong>{text}</strong></div>;
}
