import { komaStars, repositoryLabel } from "../../shared/github-stars.js";
import { bindRepositoryStars } from "../../shared/repositoryStars.js";
import { bindPublicNavigation } from "./public-navigation.js";

const header = document.querySelector<HTMLElement>(".koma-masthead");
if (header) {
  bindPublicNavigation(header);
  const link = header.querySelector<HTMLAnchorElement>("a.repository-link[data-product-stars]");
  if (link) {
    const language = document.documentElement.lang.startsWith("zh") ? "zh" : "en";
    bindRepositoryStars(link, komaStars, language, repositoryLabel(language));
  }
}
