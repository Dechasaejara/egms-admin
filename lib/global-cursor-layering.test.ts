import { readFileSync } from "node:fs";
import path from "node:path";
import { transform } from "lightningcss";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "..");
const SELECT_POPOVER_Z = 2147483646;
const CURSOR_Z = 2147483647;

function read(rel: string) {
  return readFileSync(path.join(ROOT, rel), "utf8");
}

function compile(css: string) {
  return transform({
    filename: "layering.css",
    code: Buffer.from(css),
    minify: true,
  }).code.toString();
}

function firstZIndex(css: string, selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const blocks = css.matchAll(new RegExp(`${escaped}\\s*\\{([^}]+)\\}`, "g"));
  for (const block of blocks) {
    const value = block[1]?.match(/z-index:\s*([^;]+)/)?.[1]?.trim();
    if (value) return value;
  }
  return null;
}

describe("global cursor stacking", () => {
  it("keeps a literal cursor z-index above compiled Select popovers", () => {
    const globals = read("app/globals.css");
    const ds = read("node_modules/@dechasaejara/react/styles.css");
    const compiledGlobals = compile(globals);
    const compiledDs = compile(ds);

    expect(firstZIndex(compiledGlobals, ".egms-cursor")).toBe(String(CURSOR_Z));
    expect(firstZIndex(compiledDs, ".agency-select-popover--portal")).toBe(
      String(SELECT_POPOVER_Z),
    );
    expect(CURSOR_Z).toBeGreaterThan(SELECT_POPOVER_Z);

    // Custom properties with max-int values are truncated by LightningCSS, so the
    // cursor rule must not depend on var(--z-cursor).
    expect(compiledGlobals).toContain("--z-cursor:2147480000");
    expect(globals).toMatch(/\.egms-cursor\s*\{[^}]*z-index:\s*2147483647;/);
    expect(globals).not.toMatch(/\.egms-cursor\s*\{[^}]*z-index:\s*var\(--z-cursor\)/);
  });

  it("keeps the cursor click-through and promoted above overlay stacking contexts", () => {
    const globals = read("app/globals.css");
    const cursor = read("components/ui/GlobalCursor.tsx");

    expect(globals).toMatch(/\.egms-cursor\s*\{[^}]*pointer-events:\s*none;/);
    expect(globals).toContain(".egms-cursor[popover]");
    expect(globals).toContain(".egms-cursor[popover]:popover-open");
    expect(cursor).toContain('popover="manual"');
    expect(cursor).toContain("showPopover()");
    expect(cursor).toContain("createPortal");
    expect(cursor).toContain("document.body");
    expect(cursor).toContain('document.querySelector("dialog[open]")');
  });

  it("documents that portaled Select menus mount under .agency-root, not the cursor host", () => {
    const select = read(
      "node_modules/@dechasaejara/react/dist/esm/components/select.js",
    );
    expect(select).toContain('document.querySelector(".agency-root")');
    expect(select).toContain("agency-select-popover--portal");
  });
});
