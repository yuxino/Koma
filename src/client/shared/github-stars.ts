import type { PublicLanguage } from "./public-site.js";
import { createRepositoryStars, starRepositories } from "./repositoryStars.js";

// Shared by the public React header and the non-React guide. No request until subscribed.
export const komaStars = createRepositoryStars(starRepositories.koma, { shields: true });

export function repositoryLabel(language: PublicLanguage) {
  return language === "zh" ? "在 GitHub 上查看 Koma" : "View Koma on GitHub";
}
