import { komaStars, repositoryLabel } from "../../shared/github-stars.js";
import type { PublicLanguage } from "../../shared/public-site.js";
import { RepositoryLink, RepositoryStarLink } from "../../shared/RepositoryLink.js";
import "../../shared/repository-link.css";

export function GithubStarLink({ language }: { language: PublicLanguage }) {
  return <RepositoryStarLink source={komaStars} language={language} label={repositoryLabel(language)} />;
}

// Keep private routes independent of third-party requests and public counter state.
export function WorkspaceRepositoryLink({ language }: { language: PublicLanguage }) {
  const label = repositoryLabel(language);
  return <RepositoryLink href={komaStars.href} label={label} title={label} />;
}
