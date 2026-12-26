import { confirmPublicLanguage, rememberPublicLanguage } from "./public-locale.js";

// Shared by the React home page and the static guide. Keep native links and
// <details> usable even when the enhancement is not loaded.
export function bindPublicNavigation(header: HTMLElement) {
  const doc = header.ownerDocument;
  const menus = Array.from(header.querySelectorAll("details"));

  function dismissOutside(event: Event) {
    for (const menu of menus) {
      if (menu.open && !menu.contains(event.target as Node)) menu.open = false;
    }
  }
  function closeAndFocus(menu: HTMLDetailsElement) {
    menu.open = false;
    menu.querySelector("summary")?.focus({ preventScroll: true });
  }
  function escape(event: KeyboardEvent) {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    const open = menus.find(menu => menu.open);
    if (open) closeAndFocus(open);
  }
  function follow(event: MouseEvent) {
    const link = (event.target as Element).closest("a");
    const menu = link?.closest("details");
    if (!link || !menu) return;
    if (link.hreflang) {
      const hash = doc.location.hash;
      link.hash = hash && doc.getElementById(hash.slice(1)) ? hash : "";
      if (link.hasAttribute("aria-current") && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        closeAndFocus(menu);
        return;
      }
    }
    menu.open = false;
  }

  doc.dispatchEvent(new Event("koma:navigation-ready"));
  doc.addEventListener("click", rememberPublicLanguage);
  confirmPublicLanguage(header);
  doc.addEventListener("pointerdown", dismissOutside);
  doc.addEventListener("focusin", dismissOutside);
  doc.addEventListener("keydown", escape);
  header.addEventListener("click", follow);
  return () => {
    doc.removeEventListener("click", rememberPublicLanguage);
    doc.removeEventListener("pointerdown", dismissOutside);
    doc.removeEventListener("focusin", dismissOutside);
    doc.removeEventListener("keydown", escape);
    header.removeEventListener("click", follow);
  };
}
