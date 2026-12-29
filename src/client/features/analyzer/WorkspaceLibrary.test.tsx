// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { WorkspaceLibrary } from "./WorkspaceLibrary.js";

it.each([true, false])("handles a pre-delete poll after filtering when deletion succeeds = %s", async (deleted) => {
  const job = { id: "clip", title: "Clip", source: "upload", status: "done", createdAt: 100 };
  const jobs = [job, { ...job, id: "other", title: "Other", status: "failed" }];
  let finish!: (value: Response) => void;
  const pending = new Promise<Response>(resolve => { finish = resolve; });
  const request = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ jobs }))
    .mockReturnValueOnce(pending).mockResolvedValueOnce(Response.json({ jobs: [{ ...job, title: "New", id: "new" }] }));
  const onDelete = vi.fn(async () => deleted);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", request);
  const container = document.createElement("div");
  const root = createRoot(container);
  const focus = () => act(async () => { window.dispatchEvent(new Event("focus")); });
  const click = (label: string) => act(async () => {
    Array.from(container.querySelectorAll("button")).find(button => button.textContent === label)!.click();
  });
  const titles = () => Array.from(container.querySelectorAll("article h2"), node => node.textContent);
  try {
    await act(async () => root.render(<WorkspaceLibrary language="en" onOpen={vi.fn()} onNew={vi.fn()}
      onUnauthorized={vi.fn()} onClaimed={vi.fn()} onDelete={onDelete} legacyJobCount={0} />));
    await focus();
    await click("Complete");
    expect(request).toHaveBeenCalledTimes(2);
    expect(titles()).toEqual(["Clip"]);
    await click("Delete");
    expect(onDelete).toHaveBeenCalledWith("clip");
    expect(titles()).toEqual(deleted ? [] : ["Clip"]);
    await act(async () => finish(Response.json({ jobs: [{ ...job, title: "Old" }, { ...jobs[1], title: "Updated" }] })));
    expect(titles()).toEqual(deleted ? [] : ["Old"]);
    await click("Unfinished");
    expect(titles()).toEqual(["Updated"]);
    await click("Complete");
    await focus();
    expect(titles()).toEqual(["New"]);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
