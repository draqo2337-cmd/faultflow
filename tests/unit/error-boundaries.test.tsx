import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ErrorBoundary from "@/app/error";
import GlobalError from "@/app/global-error";
import NotFound from "@/app/not-found";

describe("route recovery pages", () => {
  it("offers a retry and homepage link without rendering the underlying error", async () => {
    const reset = vi.fn();
    render(<ErrorBoundary error={new Error("private database detail")} reset={reset} />);
    await screen.findByRole("alert");
    expect(screen.getByText("This page could not be loaded")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to homepage" })).toHaveAttribute("href", "/");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.queryByText(/private database detail/)).not.toBeInTheDocument();
  });

  it("renders a standalone global-error document with safe recovery actions", () => {
    const html = renderToStaticMarkup(
      <GlobalError error={new Error("secret runtime detail")} reset={vi.fn()} />,
    );
    expect(html).toContain("Unexpected error | FaultFlow");
    expect(html).toContain("role=\"alert\"");
    expect(html).toContain("Try again");
    expect(html).toContain("href=\"/\"");
    expect(html).not.toContain("secret runtime detail");
  });

  it("keeps the custom 404 helpful with search and published diagnostics", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { name: "Diagnostic page not found" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Search for your fault/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the homepage" })).toHaveAttribute("href", "/");
  });
});
