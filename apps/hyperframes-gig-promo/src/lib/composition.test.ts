import { describe, expect, test } from "bun:test";
import {
  ASPECTS,
  DEFAULT_DETAILS,
  DURATION,
  THEMES,
  escapeHtml,
  generateCompositionHtml,
} from "./composition";

describe("generateCompositionHtml", () => {
  const html = generateCompositionHtml(DEFAULT_DETAILS, "speakeasy-gold", "9:16");

  test("includes the default gig details", () => {
    for (const v of Object.values(DEFAULT_DETAILS)) expect(html).toContain(escapeHtml(v));
  });

  test("is a HyperFrames composition with timing attributes", () => {
    expect(html).toContain('data-composition-id="gig-promo"');
    expect(html).toContain('data-width="1080"');
    expect(html).toContain('data-height="1920"');
    expect((html.match(/data-track-index="/g) ?? []).length).toBe(4);
    expect((html.match(/class="clip/g) ?? []).length).toBe(4);
    expect(html).toContain('data-start="4"');
    expect(html).toContain('data-start="8"');
    expect(html).toContain("window.__timelines['gig-promo'] = tl");
    expect(html).toContain(`tl.set({}, {}, ${DURATION})`);
  });

  test("respects aspect ratio dimensions", () => {
    for (const a of ASPECTS) {
      const out = generateCompositionHtml(DEFAULT_DETAILS, "neon-honky-tonk", a.id);
      expect(out).toContain(`data-width="${a.width}"`);
      expect(out).toContain(`data-height="${a.height}"`);
    }
  });

  test("each theme produces distinct styling", () => {
    const outs = THEMES.map((t) => generateCompositionHtml(DEFAULT_DETAILS, t.id, "1:1"));
    expect(new Set(outs).size).toBe(THEMES.length);
    expect(outs[1]).toContain("Monoton");
    expect(outs[2]).toContain("#ffe600");
  });

  test("escapes user input", () => {
    expect(escapeHtml(`<b>"x" & 'y'</b>`)).toBe("&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;");
    const out = generateCompositionHtml({ ...DEFAULT_DETAILS, venue: "<script>alert(1)</script>" });
    expect(out).not.toContain("<script>alert(1)</script>");
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});
