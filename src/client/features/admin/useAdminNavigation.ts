import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { adminPage, type AdminPage } from "./admin-dashboard.js";

// Keep filters, scroll positions and job identifiers in memory, not in links or storage.
export function useAdminNavigation() {
  const [page, setPage] = useState(() => adminPage(window.location.hash));
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const positions = useRef<Partial<Record<AdminPage, number>>>({});
  const account = useRef<string | null>(null);
  const destination = useRef<AdminPage | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const detail = useRef<{ entry: number; id: string } | null>(null);
  const sequence = useRef(0);

  useEffect(() => {
    function changePage() {
      const next = adminPage(window.location.hash);
      if (next === page) return;
      positions.current[page] = window.scrollY;
      destination.current = next;
      setSelectedJobId(null);
      setPage(next);
    }
    function restore(event: PopStateEvent) {
      const current = detail.current;
      setSelectedJobId(current && event.state?.adminDetail === current.entry ? current.id : null);
    }
    const scroll = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    window.addEventListener("hashchange", changePage);
    window.addEventListener("popstate", restore);
    return () => {
      window.history.scrollRestoration = scroll;
      window.removeEventListener("hashchange", changePage);
      window.removeEventListener("popstate", restore);
    };
  }, [page]);

  useLayoutEffect(() => {
    if (destination.current !== page) return;
    destination.current = null;
    window.scrollTo(0, positions.current[page] ?? 0);
    const owner = page === "users" && account.current
      ? Array.from(document.querySelectorAll<HTMLElement>(".admin-user-cell")).find((item) => item.dataset.account === account.current)
      : null;
    (owner || document.querySelector<HTMLElement>(".admin-heading h1"))?.focus({ preventScroll: true });
  }, [page]);

  useLayoutEffect(() => {
    if (selectedJobId || !trigger.current) return;
    const node = trigger.current;
    trigger.current = null;
    if (node.isConnected) node.focus({ preventScroll: true });
    else document.querySelector<HTMLInputElement>(".admin-search input")?.focus();
  }, [selectedJobId]);

  function fromAccount(id: string) {
    account.current = id;
    positions.current.jobs = 0;
    window.location.hash = "admin-jobs";
  }

  function showDetails(id: string, button: HTMLElement) {
    trigger.current = button;
    detail.current = { entry: ++sequence.current, id };
    window.history.pushState({ adminDetail: sequence.current }, "");
    setSelectedJobId(id);
  }

  function closeDetails() {
    setSelectedJobId(null);
    if (detail.current && window.history.state?.adminDetail === detail.current.entry) window.history.back();
  }

  function resetNavigation() {
    positions.current = {};
    account.current = null;
    trigger.current = null;
    detail.current = null;
    setSelectedJobId(null);
  }
  return { page, selectedJobId, fromAccount, showDetails, closeDetails, resetNavigation };
}
