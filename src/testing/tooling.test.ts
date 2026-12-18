// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import vitestConfig from "../../vitest.config";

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
      "test:coverage",
      "test:e2e",
      "verify:security",
      "verify",
    ]) {
      expect(scripts[name], name).toBeTruthy();
    }

    expect(scripts["test:coverage"]).toBe("vitest run --coverage");

    expect(scripts.verify).toContain("npm run lint");
    expect(scripts.verify).toContain("npm run typecheck");
    expect(scripts.verify).toContain("npm run format:check");
    expect(scripts.verify).toContain("npm run test");
    expect(scripts.verify).toContain("npm run build");
    expect(scripts.verify).toContain("npm run verify:security");
  });

  it("measures coverage on the validation, helper and Redux scope with 80 thresholds", () => {
    const coverage = vitestConfig.test?.coverage;

    expect(coverage).toBeDefined();
    expect(coverage?.provider).toBe("v8");
    expect(coverage?.reportsDirectory).toBe("coverage");
    expect(coverage?.reporter).toEqual(["text", "text-summary", "json-summary"]);
    expect(coverage?.include).toEqual([
      "src/lib/**",
      "src/store/**",
      "src/app/products/**/_lib/**",
    ]);
    expect(coverage?.exclude).toEqual(["src/lib/fonts.ts", "**/*.test.{ts,tsx}"]);
    expect(coverage?.thresholds).toEqual({
      statements: 80,
      branches: 80,
      functions: 80,
      lines: 80,
    });
  });

  it("keeps unhandled MSW frames as errors in the test setup", () => {
    const setup = readFileSync(path.join(root, "src/testing/setup.ts"), "utf8");

    expect(setup).toContain('server.listen({ onUnhandledFrame: "error" })');
    expect(setup).not.toContain("onUnhandledRequest");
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
