import { createElement as h } from "react";

// Force renders the same control in its static Vite template. No hydration,
// font download or request to an image service is needed for either icon.
const mark =
  "M12 .7a11.3 11.3 0 0 0-3.6 22c.6.1.8-.3.8-.7v-2.4c-3.2.7-3.9-1.3-3.9-1.3-.5-1.4-1.2-1.7-1.2-1.7-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.7 2.6 1.2 3.2.9.1-.7.4-1.2.7-1.5-2.5-.3-5.2-1.3-5.2-5.8 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.5.1-3 0 0 1-.3 3.2 1.1a11 11 0 0 1 5.8 0c2.2-1.4 3.2-1.1 3.2-1.1.6 1.5.2 2.7.1 3 .8.9 1.2 1.9 1.2 3.2 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.3c0 .4.2.8.8.7A11.3 11.3 0 0 0 12 .7Z";
const star =
  "M11.1 2.85a1 1 0 0 1 1.8 0l2.78 5.64 6.21.9a1 1 0 0 1 .55 1.71l-4.5 4.38 1.06 6.19a1 1 0 0 1-1.45 1.05L12 19.8l-5.55 2.92A1 1 0 0 1 5 21.67l1.06-6.19-4.5-4.38a1 1 0 0 1 .55-1.71l6.21-.9Z";

interface Props {
  href: string;
  count: string;
  label: string;
  title: string;
  eventName?: string;
}

export function RepositoryLink({ href, count, label, title, eventName }: Props) {
  return h(
    "a",
    {
      className: "repository-link",
      href,
      target: "_blank",
      rel: "noopener noreferrer",
      "aria-label": label,
      title,
      "data-meow-event": eventName,
      dir: "ltr",
    },
    h(
      "svg",
      { "aria-hidden": true, width: 19, height: 19, viewBox: "0 0 24 24", fill: "currentColor" },
      h("path", { d: mark }),
    ),
    h(
      "span",
      { className: "star-count", "aria-hidden": true },
      h(
        "svg",
        { width: 14, height: 14, viewBox: "0 0 24 24", fill: "currentColor" },
        h("path", { d: star }),
      ),
      h("span", { "data-star-count": "" }, count),
    ),
  );
}
