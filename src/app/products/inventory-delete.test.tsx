import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_FIXTURES } from "@/testing/fixtures/products";
import {
  API_ORIGIN,
  getRequestLog,
  getRequestRecords,
  recordRequest,
} from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";
import { renderWithStore } from "@/testing/render";

import ProductsPage from "./(directory)/page";

const nav = vi.hoisted(() => ({
  search: "page=1",
  pathname: "/products",
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
}));

function renderRoute() {
  return renderWithStore(<ProductsPage />);
}

async function openDeleteFor(title: string) {
  const deleteButtons = await screen.findAllByRole("button", { name: `Delete ${title}` });
  const trigger = deleteButtons[0];
  if (!trigger) throw new Error(`Missing delete button for ${title}`);
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = await screen.findByRole("dialog", { name: "Delete product?" });
  return { trigger, dialog };
}

beforeEach(() => {
  nav.search = "page=1";
  nav.push.mockReset();
  nav.replace.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("products route integration: delete flows", () => {
  it("shows confirmation copy, focuses Cancel, and closes with Cancel or Escape without DELETE", async () => {
    renderRoute();
    const title = "Essence Mascara Lash Princess";
    const { trigger, dialog } = await openDeleteFor(title);

    expect(
      within(dialog).getByText(
        `${title} will be removed from the directory. Past transactions keep their lines.`,
      ),
    ).toBeInTheDocument();
    const cancel = within(dialog).getByRole("button", { name: "Cancel" });
    expect(document.activeElement).toBe(cancel);
    const deleteRequestsBefore = getRequestLog().filter((entry) =>
      entry.startsWith("DELETE"),
    ).length;

    fireEvent.click(cancel);
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Delete product?" })).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    const secondDialog = await screen.findByRole("dialog", { name: "Delete product?" });
    fireEvent.keyDown(secondDialog, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Delete product?" })).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(trigger);
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(
      deleteRequestsBefore,
    );
  });

  it("removes the only row optimistically, then shows the empty state with disabled pagination", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const onlyProduct = PRODUCT_FIXTURES[0];
    if (!onlyProduct) throw new Error("Expected a product fixture");
    const title = onlyProduct.title;
    let releaseDelete: (() => void) | null = null;
    server.use(
      http.get(`${API_ORIGIN}/products`, ({ request }) => {
        recordRequest(request);
        return HttpResponse.json({
          products: [onlyProduct],
          total: 1,
          skip: 0,
          limit: 12,
        });
      }),
      http.delete(`${API_ORIGIN}/products/:id`, async ({ request, params }) => {
        recordRequest(request);
        await new Promise<void>((resolve) => {
          releaseDelete = resolve;
        });
        return HttpResponse.json({ id: Number(params.id), title });
      }),
    );
    const { store } = renderRoute();
    await screen.findAllByRole("button", { name: `Delete ${title}` });
    const getsBefore = getRequestLog().filter((entry) => entry.startsWith("GET")).length;
    await openDeleteFor(title);
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Delete product?" })).getByRole("button", {
        name: "Delete",
      }),
    );

    await waitFor(() => expect(screen.queryByText(title)).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "No products match" })).toBeInTheDocument();
    await waitFor(() => expect(releaseDelete).not.toBeNull());
    expect(getRequestRecords().filter((record) => record.method === "DELETE")).toHaveLength(1);

    act(() => releaseDelete?.());
    expect(await screen.findByText("Product deleted")).toBeInTheDocument();
    expect(screen.getByText(`${title} removed from the directory.`)).toBeInTheDocument();
    expect(screen.getByText("0–0 of 0")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Next page" })[0]).toBeDisabled();
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBefore);
    expect(store.getState().filters.page).toBe(1);
  });

  it("rolls back an HTTP 500 delete failure and sends one DELETE for rapid Retry clicks", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const title = "Essence Mascara Lash Princess";
    let deleteCalls = 0;
    let releaseSecondDelete: (() => void) | null = null;
    server.use(
      http.delete(`${API_ORIGIN}/products/:id`, async ({ request, params }) => {
        deleteCalls += 1;
        recordRequest(request);
        if (deleteCalls === 1) {
          return HttpResponse.json({ message: "boom" }, { status: 500 });
        }
        await new Promise<void>((resolve) => {
          releaseSecondDelete = resolve;
        });
        return HttpResponse.json({ id: Number(params.id), title });
      }),
    );
    const { store } = renderRoute();
    await openDeleteFor(title);
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Delete product?" })).getByRole("button", {
        name: "Delete",
      }),
    );

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't delete product")).toBeInTheDocument();
    expect(within(alert).getByText("Rolled back to the previous list.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(title).length).toBeGreaterThan(0));
    expect(deleteCalls).toBe(1);
    expect(store.getState().filters.page).toBe(1);

    const retry = within(alert).getByRole("button", { name: "Retry" });
    act(() => {
      retry.click();
      retry.click();
    });
    await waitFor(() => expect(retry).toBeDisabled());
    await waitFor(() => expect(deleteCalls).toBe(2));
    expect(getRequestRecords().filter((record) => record.method === "DELETE")).toHaveLength(2);

    await waitFor(() => expect(releaseSecondDelete).not.toBeNull());
    act(() => releaseSecondDelete?.());

    expect(await screen.findByText("Product deleted")).toBeInTheDocument();
    expect(await screen.findByText(`${title} removed from the directory.`)).toBeInTheDocument();
    expect(deleteCalls).toBe(2);
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(2);
  });
});
