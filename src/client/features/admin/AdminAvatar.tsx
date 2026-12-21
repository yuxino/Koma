import { useEffect, useState } from "react";
import { avatarInitial, type AdminOwner } from "./admin-dashboard.js";

export function AdminAvatar({ owner, size = 32, fallback }: { owner: Pick<AdminOwner, "login" | "name" | "avatarUrl"> | null; size?: number; fallback?: string }) {
  const [broken, setBroken] = useState(false);
  const label = owner?.name || owner?.login || fallback || "K";
  useEffect(() => { setBroken(false); }, [owner?.avatarUrl]);
  if (owner?.avatarUrl && !broken) {
    return <img className="admin-avatar" src={owner.avatarUrl} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  }
  return <span className="admin-avatar admin-avatar-fallback" style={{ width: size, height: size }} aria-hidden="true">{avatarInitial(owner?.name, owner?.login || fallback)}</span>;
}
