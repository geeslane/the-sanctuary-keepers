import { describe, expect, it } from "vitest";
import { articleBodyToHtml, cleanArticleHtml, uniqueSlug } from "@/lib/article-admin";
import { sanitizeArticleHtml } from "@/lib/article-sanitizer";

// The shape the article editor produces for text with a picture and a video in between.
const editorHtml = [
  "<h2>Walking in holiness</h2>",
  '<p>First <strong>paragraph</strong> with a <a target="_blank" rel="noopener noreferrer" href="https://example.org">link</a>.</p>',
  '<img src="https://res.cloudinary.com/demo/image/upload/sample.jpg" alt="">',
  "<p>Second paragraph.</p>",
  '<div data-youtube-video=""><iframe width="640" height="360" allowfullscreen="true" src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=1"></iframe></div>',
  "<p>Closing paragraph.</p>",
].join("");

describe("article content from the editor", () => {
  it("keeps pictures and videos in place when saved and shown", () => {
    const saved = cleanArticleHtml(articleBodyToHtml(editorHtml));
    const shown = document.createElement("div");
    shown.innerHTML = sanitizeArticleHtml(saved);

    expect(Array.from(shown.children).map((node) => node.tagName)).toEqual(["H2", "P", "IMG", "P", "DIV", "P"]);
    expect(shown.querySelector("img")?.getAttribute("src")).toBe("https://res.cloudinary.com/demo/image/upload/sample.jpg");
    expect(shown.querySelector("iframe")?.getAttribute("src")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=1");
    expect(shown.querySelector("a")?.getAttribute("href")).toBe("https://example.org");
  });

  it("drops scripts and frames from other sites", () => {
    const shown = sanitizeArticleHtml(cleanArticleHtml(`${editorHtml}<script>alert(1)</script><iframe src="https://example.org/embed/x"></iframe>`));

    expect(shown).not.toContain("<script");
    expect(shown).not.toContain("example.org/embed");
  });
});

describe("uniqueSlug", () => {
  it("uses the title when the address is free", () => {
    expect(uniqueSlug("Walking in Holiness", [])).toBe("walking-in-holiness");
  });

  it("adds a number when the address is taken", () => {
    expect(uniqueSlug("Walking in Holiness", ["walking-in-holiness", "walking-in-holiness-2"])).toBe("walking-in-holiness-3");
  });

  it("falls back to a plain address when the title has no usable letters", () => {
    expect(uniqueSlug("!!!", ["article"])).toBe("article-2");
  });

  it("stays within 80 characters", () => {
    const title = "word ".repeat(30);
    const first = uniqueSlug(title, []);
    const second = uniqueSlug(title, [first]);

    expect(second.length).toBeLessThanOrEqual(80);
    expect(second).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*-2$/);
  });
});
