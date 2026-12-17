import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import { writeProductDraft } from "@/lib/product-draft-storage";
import {
  cloneProductFormValues,
  EMPTY_PRODUCT_FORM_VALUES,
  productToFormDefaults,
  toProductRequest,
} from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import { buildCreatedProduct } from "@/lib/session-product";
import { makeStore } from "@/store";
import type { AppStore } from "@/store";
import { patchProductCreate } from "@/store/api/cache-patch";
import { productsApi, toProduct } from "@/store/api/products-api";
import { saveDraft } from "@/store/product-draft-slice";
import type { ProductDraft } from "@/store/product-draft-slice";
import { PRODUCT_FIXTURES } from "@/testing/fixtures/products";
import {
  API_ORIGIN,
  getRequestLog,
  getRequestRecords,
  recordRequest,
  resetRequestLog,
} from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";
import type { Product, UpdateProductRequest } from "@/types/product.types";

import { useProductMutations } from "./use-product-mutations";

const SESSION_VALUES: ProductWizardFormValues = {
  ...EMPTY_PRODUCT_FORM_VALUES,
  title: "Session Lamp",
  brand: "Nova",
  category: "laptops",
  description: "A compact session lamp for a studio desk.",
  price: "49.99",
  stock: "8",
  discount: "5",
  weight: "1.5",
  width: "20",
  height: "12",
  depth: "8",
};

const SESSION_IDENTITY = { id: -41, sku: "LAP-NOV-SES-041" };

function makeSession(): { product: Product; request: UpdateProductRequest } {
  return {
    product: buildCreatedProduct(SESSION_VALUES, SESSION_IDENTITY),
    request: toProductRequest(SESSION_VALUES),
  };
}

function makeDraft(): ProductDraft {
  return {
    schemaVersion: 1,
    values: cloneProductFormValues(SESSION_VALUES),
    currentStep: 4,
    savedAt: "2026-12-17T00:00:00.000Z",
  };
}

async function preloadPage(store: AppStore): Promise<void> {
  await store.dispatch(productsApi.endpoints.getProducts.initiate({ limit: 12, skip: 0 }));
}

function cachedPage(store: AppStore) {
  const selected = productsApi.endpoints.getProducts.select({ limit: 12, skip: 0 })(
    store.getState(),
  );
  if (!selected.data) throw new Error("Expected cached products page");
  return selected.data;
}

function renderMutations(store: AppStore) {
  return renderHook(() => useProductMutations(), {
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });
}

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("useProductMutations — create", () => {
  it("submits one POST, keeps the optimistic row pending, then clears the draft and toasts", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    let releasePost: (() => void) | null = null;
    server.use(
      http.post(`${API_ORIGIN}/products/add`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        recordRequest(request, body);
        await new Promise<void>((resolve) => {
          releasePost = resolve;
        });
        return HttpResponse.json({ id: 195 }, { status: 201 });
      }),
    );
    const store = makeStore();
    await preloadPage(store);
    const { product, request } = makeSession();
    const draft = makeDraft();
    store.dispatch(saveDraft(draft));
    writeProductDraft(draft);
    const patch = patchProductCreate(store, product);
    resetRequestLog();

    const { result } = renderMutations(store);
    act(() => {
      const attempt = { product, request, patch };
      result.current.createProduct(attempt);
      result.current.createProduct(attempt);
    });

    await waitFor(() => {
      expect(result.current.pendingProductIds.has(product.id)).toBe(true);
    });
    expect(await waitFor(() => releasePost !== null)).toBeTruthy();
    expect(getRequestLog().filter((entry) => entry.startsWith("POST"))).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(0);

    act(() => releasePost?.());

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Product created");
    });
    expect(result.current.toast.active?.body).toBe("Session Lamp added to the directory.");
    expect(result.current.pendingProductIds.has(product.id)).toBe(false);
    expect(cachedPage(store).products[0]?.id).toBe(product.id);
    expect(cachedPage(store).total).toBe(195);
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();

    const posts = getRequestRecords().filter((entry) => entry.method === "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual(request);
  });

  it("rolls back a failed create, keeps the draft, then retries the same payload successfully", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    let releasePost: (() => void) | null = null;
    server.use(
      http.post(`${API_ORIGIN}/products/add`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        recordRequest(request, body);
        await new Promise<void>((resolve) => {
          releasePost = resolve;
        });
        return HttpResponse.json({ id: 195 }, { status: 201 });
      }),
    );
    const store = makeStore();
    await preloadPage(store);
    const { product, request } = makeSession();
    const draft = makeDraft();
    store.dispatch(saveDraft(draft));
    writeProductDraft(draft);
    const patch = patchProductCreate(store, product);
    resetRequestLog();

    const { result } = renderMutations(store);
    act(() => {
      result.current.createProduct({ product, request, patch });
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Couldn't create product");
    });
    expect(result.current.toast.active?.body).toBe(
      "Your draft is still saved in this tab. Try again.",
    );
    expect(result.current.toast.active?.actionLabel).toBe("Retry");
    expect(result.current.pendingProductIds.has(product.id)).toBe(false);
    expect(cachedPage(store).products.some((item) => item.id === product.id)).toBe(false);
    expect(cachedPage(store).total).toBe(194);
    expect(store.getState().draft.savedDraft).toEqual(draft);
    expect(localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(getRequestLog()).toHaveLength(0);

    vi.mocked(Math.random).mockReturnValue(0.99);
    act(() => {
      result.current.toast.active?.onAction?.();
    });

    await waitFor(() => {
      expect(result.current.pendingProductIds.has(product.id)).toBe(true);
    });
    expect(result.current.toast.active?.actionDisabled).toBe(true);
    await waitFor(() => expect(releasePost).not.toBeNull());
    act(() => releasePost?.());

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Product created");
    });
    expect(cachedPage(store).products[0]?.id).toBe(product.id);
    expect(cachedPage(store).total).toBe(195);
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    const posts = getRequestRecords().filter((entry) => entry.method === "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual(request);
  });
});

describe("useProductMutations — session-local edit and delete", () => {
  it("updates a session-local product without PATCH and announces the new values", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = makeStore();
    await preloadPage(store);
    const { product, request } = makeSession();
    patchProductCreate(store, product);
    resetRequestLog();

    const { result } = renderMutations(store);
    const changed: UpdateProductRequest = {
      ...request,
      title: "Session Lamp Edited",
      price: 59.5,
    };
    act(() => {
      result.current.updateProduct(product, changed);
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Product updated");
    });
    expect(result.current.toast.active?.body).toBe("Session Lamp Edited - $59.50");
    const updated = cachedPage(store).products.find((item) => item.id === product.id);
    expect(updated?.title).toBe("Session Lamp Edited");
    expect(updated?.price).toBe(59.5);
    expect(updated?.isSessionLocal).toBe(true);
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(0);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(0);
  });

  it("rolls back a failed session-local update, then retries locally without PATCH", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const store = makeStore();
    await preloadPage(store);
    const { product, request } = makeSession();
    patchProductCreate(store, product);
    resetRequestLog();

    const { result } = renderMutations(store);
    const changed: UpdateProductRequest = {
      ...request,
      title: "Session Lamp Edited",
      price: 59.5,
    };
    act(() => {
      result.current.updateProduct(product, changed);
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Couldn't update product");
    });
    expect(result.current.toast.active?.body).toBe("Rolled back to the previous values.");
    const rolledBack = cachedPage(store).products.find((item) => item.id === product.id);
    expect(rolledBack?.title).toBe("Session Lamp");
    expect(rolledBack?.price).toBe(49.99);
    expect(rolledBack?.isSessionLocal).toBe(true);
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(0);

    vi.mocked(Math.random).mockReturnValue(0.99);
    act(() => {
      result.current.toast.active?.onAction?.();
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Product updated");
    });
    const retried = cachedPage(store).products.find((item) => item.id === product.id);
    expect(retried?.title).toBe("Session Lamp Edited");
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(0);
  });

  it("deletes a session-local product without DELETE and restores total", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = makeStore();
    await preloadPage(store);
    const { product } = makeSession();
    patchProductCreate(store, product);
    resetRequestLog();

    const { result } = renderMutations(store);
    act(() => {
      result.current.deleteProduct(product);
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Product deleted");
    });
    expect(result.current.toast.active?.body).toBe("Session Lamp removed from the directory.");
    expect(cachedPage(store).products.some((item) => item.id === product.id)).toBe(false);
    expect(cachedPage(store).total).toBe(194);
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(0);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(0);
  });

  it("restores a failed session-local delete, then retries locally without DELETE", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const store = makeStore();
    await preloadPage(store);
    const { product } = makeSession();
    patchProductCreate(store, product);
    resetRequestLog();

    const { result } = renderMutations(store);
    act(() => {
      result.current.deleteProduct(product);
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Couldn't delete product");
    });
    expect(result.current.toast.active?.body).toBe("Rolled back to the previous list.");
    expect(cachedPage(store).products.some((item) => item.id === product.id)).toBe(true);
    expect(cachedPage(store).total).toBe(195);
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(0);

    vi.mocked(Math.random).mockReturnValue(0.99);
    act(() => {
      result.current.toast.active?.onAction?.();
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Product deleted");
    });
    expect(cachedPage(store).products.some((item) => item.id === product.id)).toBe(false);
    expect(cachedPage(store).total).toBe(194);
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(0);
  });
});

describe("useProductMutations — API products stay networked", () => {
  it("sends PATCH for an API product edit", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = makeStore();
    await preloadPage(store);
    const raw = PRODUCT_FIXTURES[0];
    if (!raw) throw new Error("Expected a product fixture");
    const product = toProduct(raw);
    const request = toProductRequest({
      ...productToFormDefaults(product),
      title: "API Product Updated",
    });
    resetRequestLog();

    const { result } = renderMutations(store);
    act(() => {
      result.current.updateProduct(product, request);
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Product updated");
    });
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(1);
  });

  it("sends DELETE for an API product delete", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = makeStore();
    await preloadPage(store);
    const raw = PRODUCT_FIXTURES[0];
    if (!raw) throw new Error("Expected a product fixture");
    const product = toProduct(raw);
    resetRequestLog();

    const { result } = renderMutations(store);
    act(() => {
      result.current.deleteProduct(product);
    });

    await waitFor(() => {
      expect(result.current.toast.active?.title).toBe("Product deleted");
    });
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(1);
  });
});
