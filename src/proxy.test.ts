// @vitest-environment node
import { NextRequest } from "next/server";

import { describe, expect, it } from "vitest";

import { config, proxy } from "./proxy";

function directive(csp: string, name: string): string {
  const found = csp
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(name));
  return found ?? "";
}

describe("proxy security headers", () => {
  it("sets a nonce-based script-src without unsafe-inline or unsafe-eval", () => {
    const request = new NextRequest("https://stockroom.example/products?page=1");
    const response = proxy(request);
    const csp = response.headers.get("content-security-policy") ?? "";
    const scriptSrc = directive(csp, "script-src");

    expect(scriptSrc).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
    expect(scriptSrc).toContain("'strict-dynamic'");
    expect(scriptSrc).not.toContain("unsafe-inline");
    expect(scriptSrc).not.toContain("unsafe-eval");
  });

  it("locks down every remaining directive", () => {
    const request = new NextRequest("https://stockroom.example/");
    const csp = proxy(request).headers.get("content-security-policy") ?? "";

    expect(directive(csp, "default-src")).toBe("default-src 'self'");
    expect(directive(csp, "style-src")).toBe("style-src 'self' 'unsafe-inline'");
    expect(directive(csp, "img-src")).toContain("https://cdn.dummyjson.com");
    expect(directive(csp, "connect-src")).toContain("https://dummyjson.com");
    expect(directive(csp, "font-src")).toBe("font-src 'self'");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "base-uri")).toBe("base-uri 'self'");
    expect(directive(csp, "form-action")).toBe("form-action 'self'");
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
  });

  it("mirrors the nonce and CSP onto the forwarded request and baseline headers onto the response", () => {
    const request = new NextRequest("https://stockroom.example/");
    const response = proxy(request);
    const csp = response.headers.get("content-security-policy") ?? "";
    const nonce = csp.match(/'nonce-([A-Za-z0-9+/=]+)'/)?.[1];

    expect(nonce).toBeTruthy();
    expect(response.headers.get("x-middleware-request-x-nonce")).toBe(nonce);
    expect(response.headers.get("x-middleware-request-content-security-policy")).toBe(csp);
    expect(response.headers.get("strict-transport-security")).toContain("max-age=");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  });

  it("draws a fresh nonce per request", () => {
    const first = proxy(new NextRequest("https://stockroom.example/")).headers.get(
      "content-security-policy",
    );
    const second = proxy(new NextRequest("https://stockroom.example/")).headers.get(
      "content-security-policy",
    );

    expect(first).not.toBe(second);
  });

  it("is wired through a config matcher", () => {
    expect(Array.isArray(config.matcher)).toBe(true);
    expect(config.matcher.length).toBeGreaterThan(0);
  });
});
