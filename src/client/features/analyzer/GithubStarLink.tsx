import { useEffect, useState } from "react";
import { type StarSnapshot, describeStars, watchGithubStars } from "../../shared/github-stars.js";
import { REPOSITORY_URL } from "../../shared/public-site.js";
import { RepositoryLink } from "../../shared/RepositoryLink.js";
import "../../shared/repository-link.css";

export function GithubStarLink({ language }: { language: "zh" | "en" }) {
  const [snapshot, setSnapshot] = useState<StarSnapshot | null>(null);
  useEffect(() => watchGithubStars(setSnapshot), [language]);

  return <RepositoryLink href={REPOSITORY_URL} {...describeStars(snapshot, language)} />;
}
