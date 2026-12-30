// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AdminApp from "./AdminApp.js";

let root: Root;
const fetchMock = vi.fn<typeof fetch>();
const get = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const click = async (selector: string) => act(async () => get(selector).click());
const toggle = () => click(".header-actions .header-button");

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock.mockReset());
  localStorage.setItem("koma-language", "en");
  root = createRoot(document.body.appendChild(document.createElement("div")));
});

afterEach(async () => {
  await act(async () => root.unmount());
  document.body.replaceChildren();
  localStorage.removeItem("koma-language");
  vi.unstubAllGlobals();
});

function deferredResponse() {
  let resolve!: (value: Response) => void;
  const promise = new Promise<Response>(done => { resolve = done; });
  return { promise, resolve };
}

async function mount(page: string, data?: Response, pending?: Promise<Response>) {
  history.replaceState(null, "", "/admin#admin-" + page);
  fetchMock.mockResolvedValueOnce(Response.json({ enabled: true, authenticated: Boolean(data) }));
  if (data) fetchMock.mockResolvedValueOnce(data);
  if (pending) fetchMock.mockReturnValueOnce(pending);
  await act(async () => root.render(<AdminApp />));
}

it.each([
  [401, "ignored", "管理员密码不正确。", "Incorrect administrator password."],
  [429, "登录尝试过多", "登录尝试过多", "Too many sign-in attempts. Please try again later."],
  [503, "登录尝试过多 <filtered>", "请求失败，请重试。 (HTTP 503)", "Request failed. Try again. (HTTP 503)"]
] as const)("localizes a delayed %i login error without another request", async (status, error, zh, en) => {
  await mount("jobs");
  const pending = deferredResponse();
  fetchMock.mockReturnValueOnce(pending.promise);
  await act(async () => {
    const input = get("input[name=password]");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "fixture");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await click("form [type=submit]");
  expect(fetchMock.mock.calls[1][0]).toBe("/api/admin/login");
  await toggle();
  await act(async () => pending.resolve(Response.json({ error }, { status })));
  expect(get("[role=alert]").textContent).toBe(zh);
  await toggle();
  expect(get("[role=alert]").textContent).toBe(en);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("keeps an in-flight save and translates the confirmation on each switch", async () => {
  const mock = { provider: "mock", model: "", baseUrl: "" };
  const next = { provider: "test", model: "demo", baseUrl: "https://example.invalid" };
  const settings = {
    source: "admin", providers: { asr: mock, vision: mock },
    options: { asr: ["mock", "test"], vision: ["mock"] }, presets: { asr: { test: next }, vision: {} }
  };
  const pending = deferredResponse();
  await mount("providers", Response.json(settings), pending.promise);
  await act(async () => {
    const select = document.querySelector("select")!;
    select.value = "test";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await click(".provider-actions [type=submit]");
  expect(fetchMock.mock.calls[2]).toMatchObject(["/api/admin/settings", { method: "PUT" }]);
  await toggle();
  await act(async () => pending.resolve(Response.json({ ...settings, providers: { asr: next, vision: mock } })));
  expect(get(".provider-actions [role=status]").textContent).toBe("模型设置已保存。");
  await toggle();
  expect(get(".provider-actions [role=status]").textContent).toBe("Provider settings saved.");
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it("keeps progress and the active filter while a long job refreshes across languages", async () => {
  const job = { id: "a", title: "Clip", source: "upload", status: "processing", stage: "transcribing", percent: 23, owner: null };
  const response = (percent: number) => Response.json({ jobs: [{ ...job, percent }, { ...job, id: "b", status: "done" }] });
  const pending = deferredResponse();
  await mount("jobs", response(23), pending.promise);
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
    Array.from(document.querySelectorAll("button")).find(button => button.textContent?.startsWith("Processing"))!.click();
  });
  expect(get("progress").getAttribute("aria-label")).toBe("Transcribing");
  await toggle();
  expect(get("progress").getAttribute("value")).toBe("23");
  await act(async () => pending.resolve(response(67)));
  expect(get("progress").getAttribute("aria-label")).toBe("语音转写");
  expect(get("progress").getAttribute("value")).toBe("67");
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it("ignores a previous jobs response after visiting accounts and returning", async () => {
  vi.stubGlobal("scrollTo", vi.fn());
  const stale = deferredResponse();
  const list = (title: string) => Response.json({ jobs: [{ id: "a", title, status: "done", owner: null, source: "url" }] });
  await mount("jobs", list("First"), stale.promise);
  await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
  const navigate = async (page: string, data: Response) => {
    fetchMock.mockResolvedValueOnce(data);
    await act(async () => {
      history.replaceState(null, "", "#admin-" + page);
      window.dispatchEvent(new Event("hashchange"));
    });
  };
  await navigate("users", Response.json({ users: [] }));
  await navigate("jobs", list("Latest"));
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
  await act(async () => stale.resolve(list("Obsolete")));
  expect(get("tbody").textContent).toContain("Latest");
  expect(get("tbody").textContent).not.toContain("Obsolete");
});

it.each([200, 503])("keeps a delayed %i save result on the providers page", async status => {
  vi.stubGlobal("scrollTo", vi.fn());
  const mock = { provider: "mock", model: "", baseUrl: "" };
  const next = { provider: "test", model: "demo", baseUrl: "https://example.invalid" };
  const settings = {
    source: "admin", providers: { asr: mock, vision: mock },
    options: { asr: ["mock", "test"], vision: ["mock"] }, presets: { asr: { test: next }, vision: {} }
  };
  const pending = deferredResponse();
  const navigate = async (page: string) => act(async () => {
    history.replaceState(null, "", "#admin-" + page);
    window.dispatchEvent(new Event("hashchange"));
  });
  await mount("providers", Response.json(settings), pending.promise);
  await act(async () => {
    const select = document.querySelector("select")!;
    select.value = "test";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await click(".provider-actions [type=submit]");
  expect(fetchMock.mock.calls[2]).toMatchObject(["/api/admin/settings", { method: "PUT" }]);
  fetchMock.mockResolvedValueOnce(Response.json({ jobs: [] }));
  await navigate("jobs");
  expect(get(".admin-job-table")).toBeTruthy();
  const result = status === 200 ? { ...settings, providers: { asr: next, vision: mock } } : { error: "synthetic" };
  await act(async () => pending.resolve(Response.json(result, { status })));
  expect.soft(document.querySelector(".admin-context [role=status], .admin-main [role=alert]")).toBeNull();
  await navigate("providers");
  expect(document.querySelector("select")!.value).toBe("test");
  expect(get(".provider-actions [type=submit]").hasAttribute("disabled")).toBe(status === 200);
  expect(document.querySelector(status === 200 ? ".provider-actions [role=status]" : "[role=alert]")?.textContent)
    .toBe(status === 200 ? "Provider settings saved." : "Request failed. Try again. (HTTP 503)");
  expect(fetchMock).toHaveBeenCalledTimes(4);
});
