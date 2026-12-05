import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ModelScopeBadge } from "@/components/catalog/ModelScopeBadge";

describe("ModelScopeBadge", () => {
  it("explains when a manufacturer source cites model series", () => {
    render(<ModelScopeBadge confidence="model_series_cited" />);

    expect(screen.getByLabelText(/Model series cited/i)).toBeInTheDocument();
    expect(screen.getByText("Model series cited")).toBeInTheDocument();
  });

  it("warns when the manufacturer source gives general brand guidance", () => {
    render(<ModelScopeBadge confidence="brand_wide_general" />);

    expect(screen.getByLabelText(/does not name exact affected model series/i)).toBeInTheDocument();
    expect(screen.getByText("General brand guidance")).toBeInTheDocument();
  });
});
