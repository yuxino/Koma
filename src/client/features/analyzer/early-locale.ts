import { rememberPublicLanguage } from "./public-locale.js";

// Native links work before hydration, even while the main and guide chunks are in flight.
document.addEventListener("click", rememberPublicLanguage);
document.addEventListener("koma:navigation-ready", () => {
  document.removeEventListener("click", rememberPublicLanguage);
}, { once: true });
