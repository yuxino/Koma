import { useEffect, useState } from "react";
import { GITHUB_STAR_SNAPSHOT, describeStars, refreshGithubStars } from "../../shared/github-stars.js";
import { REPOSITORY_URL } from "../../shared/public-site.js";
import { RepositoryLink } from "../../shared/RepositoryLink.js";
import "../../shared/repository-link.css";

export function GithubStarLink({ language }: { language: "zh" | "en" }) {
  // The first render also works without a browser and always has a verified count.
  const [snapshot, setSnapshot] = useState(GITHUB_STAR_SNAPSHOT);
  useEffect(() => {
    const controller = new AbortController();
    void refreshGithubStars({ signal: controller.signal }).then(next => {
      if (!controller.signal.aborted) setSnapshot(next);
    });
    return () => controller.abort();
  }, []);

  return <RepositoryLink href={REPOSITORY_URL} {...describeStars(snapshot, language)} />;
}
