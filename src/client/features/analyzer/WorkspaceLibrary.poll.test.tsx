// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WorkspaceLibrary } from "./WorkspaceLibrary.js";

const fetchJobs = vi.fn<typeof fetch>();
const remove = vi.fn<(id: string) => Promise<boolean>>();
const unauthorized = vi.fn();
const container = document.createElement("div");
let root: Root | undefined;
const titles = () => Array.from(container.querySelectorAll("article h2"), node => node.textContent);
const alert = () => container.querySelector("[role=alert] p")?.textContent;
const focus = () => act(async () => { window.dispatchEvent(new Event("focus")); });
const click = (label: string) => act(async () => {
  Array.from(container.querySelectorAll("button")).find(button => button.textContent === label)!.click();
});

function list(...ids: string[]) {
  return Response.json({ jobs: ids.map(id => ({ id, title: id, source: "upload", status: "done", createdAt: 1 })) });
}

function deferPoll() {
  let resolve!: (value: Response) => void;
  fetchJobs.mockReturnValueOnce(new Promise<Response>(done => { resolve = done; }));
  return (response: Response) => act(async () => resolve(response));
}

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchJobs.mockReset().mockResolvedValueOnce(list("A", "B")));
  remove.mockReset().mockResolvedValue(true);
  unauthorized.mockReset();
  root = createRoot(container);
  await act(async () => root!.render(<WorkspaceLibrary language="en" onOpen={vi.fn()} onNew={vi.fn()}
    onUnauthorized={unauthorized} onClaimed={vi.fn()} onDelete={remove} legacyJobCount={0} />));
});

afterEach(async () => {
  await act(async () => root?.unmount());
  vi.unstubAllGlobals();
});

it("serializes overlapping focus events and handles deletions in two consecutive polls", async () => {
  const first = deferPoll();
  await focus();
  await focus();
  expect(fetchJobs).toHaveBeenCalledTimes(2);
  await click("Delete");
  await first(list("A", "B", "C"));
  expect(titles()).toEqual(["B", "C"]);
  const second = deferPoll();
  await focus();
  await click("Delete");
  await second(list("B", "C", "D"));
  expect(titles()).toEqual(["C", "D"]);
  expect(remove.mock.calls).toEqual([["A"], ["B"]]);
});

it("keeps a delete failure visible when an older refresh succeeds, then allows retry", async () => {
  const finish = deferPoll();
  await focus();
  remove.mockRejectedValueOnce(new Error("Delete failed"));
  await click("Delete");
  const failure = alert();
  expect(failure).toBeTruthy();
  await finish(list("A", "B", "C"));
  expect(titles()).toEqual(["A", "B", "C"]);
  expect(alert()).toBe(failure);
  await click("Delete");
  expect(titles()).toEqual(["B", "C"]);
  expect(alert()).toBeUndefined();
});

it("clears a failed delete after a successful retry without waiting for another poll", async () => {
  remove.mockRejectedValueOnce(new Error("Delete failed"));
  await click("Delete");
  expect(alert()).toBeTruthy();
  await click("Delete");
  expect(alert()).toBeUndefined();
  expect(titles()).toEqual(["B"]);
});

it("ignores an old view's data without clearing a newer refresh's deletion tracking", async () => {
  let deleted!: (success: boolean) => void;
  remove.mockReturnValueOnce(new Promise<boolean>(resolve => { deleted = resolve; }));
  const old = deferPoll();
  await focus();
  await click("Delete");
  await click("Find moments");
  const current = deferPoll();
  await click("Browse videos");
  expect(fetchJobs.mock.calls[1][1]?.signal?.aborted).toBe(true);
  await old(list("Obsolete"));
  expect(titles()).toEqual([]);
  await act(async () => deleted(true));
  await current(list("A", "C"));
  expect(titles()).toEqual(["C"]);
});

it.each(["view", "unmount"])("ignores late unauthorized responses after leaving via %s", async exit => {
  const finish = deferPoll();
  await focus();
  if (exit === "view") await click("Find moments");
  else {
    await act(async () => root!.unmount());
    root = undefined;
  }
  expect(fetchJobs.mock.calls[1][1]?.signal?.aborted).toBe(true);
  await finish(new Response(null, { status: 401 }));
  await focus();
  expect(unauthorized).not.toHaveBeenCalled();
  expect(fetchJobs).toHaveBeenCalledTimes(2);
});

it("still reports a current unauthorized response", async () => {
  fetchJobs.mockResolvedValueOnce(new Response(null, { status: 401 }));
  await focus();
  expect(unauthorized).toHaveBeenCalledTimes(1);
});

it("allows an explicit reload after deletion fails without retrying the mutation", async () => {
  remove.mockRejectedValueOnce(new Error("Delete failed"));
  await click("Delete");
  fetchJobs.mockResolvedValueOnce(list("A", "Updated"));
  await click("Reload");
  expect(titles()).toEqual(["A", "Updated"]);
  expect(alert()).toBeUndefined();
  expect(remove).toHaveBeenCalledTimes(1);
});

it("recovers from a failed poll without hiding the next successful list", async () => {
  fetchJobs.mockRejectedValueOnce(new Error("Refresh failed"));
  await focus();
  expect(alert()).toBeTruthy();
  expect(titles()).toEqual(["A", "B"]);
  fetchJobs.mockResolvedValueOnce(list("A", "Updated"));
  await focus();
  expect(titles()).toEqual(["A", "Updated"]);
  expect(alert()).toBeUndefined();
});

it("does not clear a failure for A when deleting B succeeds", async () => {
  remove.mockRejectedValueOnce(new Error("Delete failed"));
  await click("Delete");
  const failure = alert();
  expect(failure).toBeTruthy();
  await act(async () => {
    container.querySelectorAll<HTMLButtonElement>(".library-row-actions .text-button")[1].click();
  });
  expect(titles()).toEqual(["A"]);
  expect(alert()).toBe(failure);
});
