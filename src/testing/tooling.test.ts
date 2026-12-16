// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const root = process.cwd();

function readJson(relativePath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(root, relativePath), "utf8")) as Record<string, unknown>;
}

describe("repo tooling contract", () => {
  it("sets the prettier layout options the convention requires", () => {
    const prettier = readJson(".prettierrc");

    expect(prettier.printWidth).toBe(100);
    expect(prettier.singleAttributePerLine).toBe(true);
  });

  it("wires every verification script", () => {
    const pkg = readJson("package.json");
    const scripts = pkg.scripts as Record<string, string>;

    for (const name of [
      "dev",
      "build",
      "start",
      "lint",
      "typecheck",
      "format:check",
      "test",
      "test:e2e",
      "verify:security",
      "verify",
    ]) {
      expect(scripts[name], name).toBeTruthy();
    }

    expect(scripts.verify).toContain("npm run lint");
    expect(scripts.verify).toContain("npm run typecheck");
    expect(scripts.verify).toContain("npm run format:check");
    expect(scripts.verify).toContain("npm run test");
    expect(scripts.verify).toContain("npm run build");
    expect(scripts.verify).toContain("npm run verify:security");
  });

  it("turns on the strict compiler flags", () => {
    const tsconfig = readJson("tsconfig.json");
    const compilerOptions = tsconfig.compilerOptions as Record<string, unknown>;

    expect(compilerOptions.strict).toBe(true);
    expect(compilerOptions.noImplicitAny).toBe(true);
    expect(compilerOptions.noUncheckedIndexedAccess).toBe(true);
    expect(compilerOptions.noImplicitOverride).toBe(true);
  });
});
