import { describe, expect, it } from "vitest";
import vercel from "../../vercel.json";
import { RESUME_URLS, resumeDownload } from "./resume";

// iOS Safari ignores the download attribute on a PDF: the server has to say "attachment"
describe("résumé download", () => {
  it.each(Object.values(RESUME_URLS))("%s?download is served as an attachment, the plain URL is not", (url) => {
    expect(resumeDownload(url)).toBe(`${url}?download`);
    const rule = vercel.headers.find((h) => h.source === url);
    expect(rule?.has).toEqual([{ type: "query", key: "download" }]);
    const file = url.slice(1);
    expect(rule?.headers).toContainEqual({ key: "Content-Disposition", value: `attachment; filename="${file}"` });
  });
});
