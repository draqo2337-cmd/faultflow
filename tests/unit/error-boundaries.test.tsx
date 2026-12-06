import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ErrorBoundary from "@/app/error";
import GlobalError from "@/app/global-error";
import NotFound from "@/app/not-found";
import { I18nProvider } from "@/lib/i18n/i18n-context";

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

  it("keeps the custom 404 branded with instant triage, search, and recovery routes", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { name: "Oops—Flowy unplugged this page!" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Find a cited answer" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Appliance code or symptom" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Search all FaultFlow pages/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Error-code library" })).toHaveAttribute("href", "/error-codes");
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("href", "/tools");
    expect(screen.getByText("Browse the published diagnostics")).toBeInTheDocument();
  });

  it("uses the active locale for branded 404 recovery and triage controls", () => {
    render(<I18nProvider initialLocale="es"><NotFound /></I18nProvider>);
    expect(screen.getByRole("heading", { name: "¡Vaya! Flowy desenchufó esta página." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Encontrar una respuesta con fuentes" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Código o síntoma del electrodoméstico" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Buscar en todas las páginas de FaultFlow/ })).toBeInTheDocument();
  });
});
