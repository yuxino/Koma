import { describe, expect, it } from "vitest";
import { findWorkspaceMoments, normalizeWorkspaceQuery } from "./workspace-search.js";
const row = { id: "job", title: "file.mp4", createdAt: 1, result: {
  title: "Review", durationMs: 12_000, summary: "A private review", transcript: [
    { startMs: 0, text: "start with title" },
    { startMs: 4000, text: "Make the CHECKOUT button easier to find." }
  ], chapters: [{ startMs: 4000, title: "Action clarity", summary: "Improve button." }], frames: [{atMs: 8000, caption: "Contrast check"}], tags: [{atMs: 8000, label: "Accessibility"}],
  internalSecret: "must not match", extractedData: { private: "do-not-match" }
}};
describe("private lexical workspace search", () => {
  it("keeps original evidence types and precise millisecond positions", () => {
    expect(findWorkspaceMoments(row, " checkout ")?.moments).toEqual([{kind:"transcript",text:"Make the CHECKOUT button easier to find.",atMs:4000}]);
    expect(findWorkspaceMoments(row, "clarity")?.moments[0]).toMatchObject({kind:"chapter",atMs:4000});
    expect(findWorkspaceMoments(row, "contrast")?.moments[0]).toMatchObject({kind:"frame",atMs:8000});
    expect(findWorkspaceMoments(row, "accessibility")?.moments[0]).toMatchObject({kind:"tag",atMs:8000});
    expect(findWorkspaceMoments(row, "file.mp4")?.moments[0]).toMatchObject({kind:"title",atMs:null});
  });
  it("does not search arbitrary model output, internal fields or full serialized records", () => {
    expect(findWorkspaceMoments(row, "do-not-match")).toBeNull();
    expect(findWorkspaceMoments(row, "must not match")).toBeNull();
    expect(findWorkspaceMoments(row, "%")).toBeNull();
  });
  it("limits matches and clips long snippets around the query", () => {
    const result = {durationMs:12000,transcript:Array.from({length:10},(_,i)=>({startMs:i*1000,text:"x".repeat(300)+" checkout "+"y".repeat(300)}))};
    const hit = findWorkspaceMoments({...row,result},"checkout")!;
    expect(hit.moments).toHaveLength(4);
    expect(hit.moments[0].text).toContain("checkout");
    expect(hit.moments[0].text.length).toBeLessThan(180);
    expect(hit.moments[0].text.startsWith("…")).toBe(true);
  });
  it("handles malformed old results and invalid timestamps", () => {
    const hit=findWorkspaceMoments({...row,result:{durationMs:1000,transcript:[null,{startMs:9000,text:"hello"}]}},"hello");
    expect(hit?.moments[0].atMs).toBeNull();
    expect(findWorkspaceMoments({...row,result:null},"file")?.moments[0].atMs).toBeNull();
  });
  it("accepts single-character multilingual terms and rejects oversized or control-laden queries", () => {
    expect(normalizeWorkspaceQuery(" 字 ")).toBe("字");
    expect(normalizeWorkspaceQuery("a".repeat(121))).toBeNull();
    expect(normalizeWorkspaceQuery("a\n b")).toBeNull();
    expect(normalizeWorkspaceQuery("")).toBeNull();
    expect(normalizeWorkspaceQuery(null)).toBeNull();
  });
});
