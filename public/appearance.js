// Runs before styles and the first paint, including on prerendered routes.
(() => {
  const key = "appearance";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  let choice;
  try {
    choice = localStorage.getItem(key);
  } catch {
    /* Private browsing. */
  }
  const apply = () => {
    const dark = choice === "dark" || (choice !== "light" && system.matches);
    root.dataset.theme = dark ? "dark" : "light";
    const color = document.querySelector('meta[name="theme-color"]');
    if (color) color.content = dark ? "#161817" : "#fcfcfa";
  };
  apply();
  system.addEventListener("change", apply);
  addEventListener("storage", (event) => {
    if (event.key === key || !event.key) {
      choice = event.newValue;
      apply();
    }
  });

  let changing = false;
  document.addEventListener("click", (event) => {
    const trigger = event.target instanceof Element && event.target.closest(".theme-toggle");
    if (!trigger || changing) return;
    choice = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(key, choice);
    } catch {
      /* Keep the tab's choice. */
    }
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const x = rect.x + rect.width / 2;
    const y = rect.y + rect.height / 2;
    const r = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
    changing = true;
    root.classList.add("theme-change");
    const transition = document.startViewTransition(apply);
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [0, r].map((n) => `circle(${n}px at ${x}px ${y}px)`) },
          {
            pseudoElement: "::view-transition-new(root)",
            duration: 460,
            easing: "cubic-bezier(.22,.61,.36,1)",
          },
        );
      })
      .catch(apply);
    transition.finished
      .finally(() => {
        root.classList.remove("theme-change");
        changing = false;
      })
      .catch(apply);
  });
})();
