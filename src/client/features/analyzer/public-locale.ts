import { confirmLocaleArrival, markLocaleChoice } from "../../shared/localeArrival.js";

// A document bubble listener runs after React has accepted or cancelled a sample switch.
export function rememberPublicLanguage(event: MouseEvent) {
  const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>(".koma-masthead .language-picker a[hreflang]");
  if (!link || event.defaultPrevented || link.hasAttribute("aria-current")) return;
  const doc = link.ownerDocument;
  // Native links can be tapped before the header has attached its section handler.
  const hash = doc.location.hash;
  if (!link.hash && hash && doc.getElementById(hash.slice(1))) link.hash = hash;
  markLocaleChoice(event, { current: doc.documentElement.lang, locale: link.lang, href: link.href });
}

export function confirmPublicLanguage(header: HTMLElement) {
  confirmLocaleArrival(() => {
    const selected = header.querySelector<HTMLAnchorElement>('.language-picker a[aria-current="page"]');
    return selected && {
      locale: selected.lang,
      label: selected.textContent ?? "",
      scene: header.querySelector(".language-picker .railway-window")
    };
  });
}
