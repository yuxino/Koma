import { describeStars, refreshGithubStars } from "../../shared/github-stars.js";
import { bindPublicNavigation } from "./public-navigation.js";

const header = document.querySelector<HTMLElement>(".koma-masthead");
if (header) {
  bindPublicNavigation(header);
  const link = header.querySelector<HTMLAnchorElement>("a.repository-link");
  const count = link?.querySelector("[data-star-count]");
  if (link && count) {
    const language = document.documentElement.lang.startsWith("zh") ? "zh" : "en";
    void refreshGithubStars().then(snapshot => {
      const stars = describeStars(snapshot, language);
      count.textContent = stars.count;
      link.title = stars.title;
      link.setAttribute("aria-label", stars.label);
    });
  }
}
