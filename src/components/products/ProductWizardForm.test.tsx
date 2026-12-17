import { useState } from "react";

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProductWizardForm } from "@/components/products/ProductWizardForm";
import { useProductWizardForm } from "@/hooks/use-product-wizard-form";
import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";
import { renderWithStore } from "@/testing/render";

const VALID_VALUES: ProductWizardFormValues = {
  ...EMPTY_PRODUCT_FORM_VALUES,
  title: "Desk lamp",
  brand: "Lume",
  category: "home-decoration",
  description: "A warm brass desk lamp for evening reading.",
  price: "19.99",
  stock: "5",
  discount: "10",
  variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" }],
  weight: "1.2",
  width: "20",
  height: "30",
  depth: "12",
};

function renderForm(options: {
  initialStep: ProductWizardStep;
  defaultValues: ProductWizardFormValues;
  onSubmit?: (values: ProductWizardFormValues) => void;
  onStepChange?: (step: ProductWizardStep) => void;
}) {
  function Harness() {
    const [step, setStep] = useState<ProductWizardStep>(options.initialStep);
    const methods = useProductWizardForm({
      mode: "create",
      defaultValues: options.defaultValues,
    });

    return (
      <ProductWizardForm
        methods={methods}
        mode="create"
        currentStep={step}
        categoryLabel="Home Decoration"
        onStepChange={(next) => {
          setStep(next);
          options.onStepChange?.(next);
        }}
        onSubmit={options.onSubmit ?? vi.fn()}
      />
    );
  }

  return renderWithStore(<Harness />);
}

describe("ProductWizardForm", () => {
  it("jumps from Review to Step 1 with visible errors, focuses Product title and does not submit", async () => {
    const onSubmit = vi.fn();
    const onStepChange = vi.fn();
    renderForm({
      initialStep: 4,
      defaultValues: { ...VALID_VALUES, title: "Al" },
      onSubmit,
      onStepChange,
    });

    fireEvent.click(screen.getByRole("button", { name: "Save product" }));

    const title = await screen.findByLabelText("Product title");
    expect(title).toHaveValue("Al");
    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    await waitFor(() => expect(title).toHaveFocus());
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("focuses the later duplicate SKU field instead of the row color field and does not advance", async () => {
    const onSubmit = vi.fn();
    const onStepChange = vi.fn();
    renderForm({
      initialStep: 2,
      defaultValues: {
        ...VALID_VALUES,
        variations: [
          { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" },
          { color: "Blue", size: "L", sku: "sku-red-1001", extraPrice: "3" },
        ],
      },
      onSubmit,
      onStepChange,
    });

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Duplicate SKU code")).toBeInTheDocument();
    const duplicateSku = await screen.findByRole("textbox", { name: "SKU code 2" });
    await waitFor(() => expect(duplicateSku).toHaveFocus());
    expect(onStepChange).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits valid values once when Save product is pressed on Review", async () => {
    const onSubmit = vi.fn();
    renderForm({ initialStep: 4, defaultValues: VALID_VALUES, onSubmit });

    fireEvent.click(screen.getByRole("button", { name: "Save product" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith(VALID_VALUES);
  });
});
