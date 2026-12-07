import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FlowyDrawer } from "@/components/mascot/FlowyDrawer";
import { I18nProvider } from "@/lib/i18n/i18n-context";
import { triageIndex } from "@/lib/search/triage-index";
import { THEME_FLOWY_OPT_OUT_STORAGE_KEY } from "@/lib/theme";

const drawerState = vi.hoisted(() => ({
  pathname: "/",
  isOpen: true,
  isEmergencyPage: false,
  safetyMode: false,
  mood: "idle",
  prop: "none",
  setOpen: vi.fn(),
  toggleSnooze: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => drawerState.pathname }));
vi.mock("@/components/mascot/FlowyProvider", () => ({ useFlowy: () => drawerState }));

beforeEach(() => {
  window.localStorage.clear();
  drawerState.pathname = "/";
  drawerState.isOpen = true;
  drawerState.isEmergencyPage = false;
  drawerState.safetyMode = false;
  drawerState.mood = "idle";
  drawerState.prop = "none";
  drawerState.setOpen.mockClear();
  drawerState.toggleSnooze.mockClear();
});

describe("FlowyDrawer context actions", () => {
  it("keeps its dock logical and bounds the drawer within a 375px viewport", () => {
    render(<FlowyDrawer />);
    const drawer = screen.getByRole("dialog", { name: "Flowy Helper" });
    expect(drawer).toHaveClass("end-0", "text-ink", "w-[min(23rem,calc(100vw-2rem))]", "max-h-[min(75svh,42rem)]");
    expect(drawer).toHaveAttribute("aria-modal", "false");
  });

  it("shows the mobile avatar and persists a request to rest Flowy", async () => {
    const user = userEvent.setup();
    render(<FlowyDrawer />);
    expect(screen.getByTestId("flowy-helper-drawer").querySelector(".flowy-character")).toHaveClass("h-10", "w-10", "sm:hidden");
    await user.click(screen.getByRole("button", { name: "Rest Flowy" }));
    expect(drawerState.setOpen).toHaveBeenCalledWith(false);
    expect(drawerState.toggleSnooze).toHaveBeenCalledOnce();
  });

  it("localizes the resume state, triage controls, and route-aware shortcut chips", () => {
    render(<I18nProvider initialLocale="es"><FlowyDrawer /></I18nProvider>);
    expect(screen.getByRole("heading", { name: "Asistente Flowy" })).toBeInTheDocument();
    expect(screen.getByText("Consejo: puedes arrastrarme o acariciarme suavemente la cabeza.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Código o síntoma del electrodoméstico" })).toHaveAttribute("placeholder", "p. ej., lavadora LG UE o Bosch E18");
    expect(screen.getByRole("navigation", { name: "Accesos rápidos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Contar luces parpadeantes/ })).toHaveAttribute("href", "/tools/blink-counter");
  });

  it("persists the accessible theme opt-out checkbox and localizes its label", async () => {
    const user = userEvent.setup();
    render(<FlowyDrawer />);
    const checkbox = await screen.findByRole("checkbox", { name: "Don't touch the site theme" });
    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(window.localStorage.getItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY)).toBe("1");
    await user.click(checkbox);
    expect(window.localStorage.getItem(THEME_FLOWY_OPT_OUT_STORAGE_KEY)).toBeNull();

    render(<I18nProvider initialLocale="fa"><FlowyDrawer /></I18nProvider>);
    expect(await screen.findByRole("checkbox", { name: "دست به تم سایت نزن" })).toBeInTheDocument();
    expect(screen.getByText("نکته: می‌توانی من را جابه‌جا کنی یا آرام روی سرم دست بکشی.")).toBeInTheDocument();
  });

  it("explains that a technician brief is available after the diagnostic is complete", async () => {
    const tree = triageIndex.trees[0];
    drawerState.pathname = tree.href;
    const user = userEvent.setup();
    render(<FlowyDrawer />);
    await user.click(screen.getByRole("button", { name: "Copy Technician Brief" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Complete the guided diagnosis/);
    expect(drawerState.setOpen).not.toHaveBeenCalled();
  });

  it("invokes the existing technician-brief copy control and closes the drawer", async () => {
    const tree = triageIndex.trees[0];
    drawerState.pathname = tree.href;
    const user = userEvent.setup();
    const copy = vi.fn();
    render(
      <>
        <section aria-labelledby="resolution-technician-brief-title">
          <h2 id="resolution-technician-brief-title">Technician brief</h2>
          <button type="button" onClick={copy}>Copy</button>
        </section>
        <FlowyDrawer />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Copy Technician Brief" }));
    expect(copy).toHaveBeenCalledOnce();
    expect(drawerState.setOpen).toHaveBeenCalledWith(false);
    expect(screen.getByRole("status")).toHaveTextContent(/copy requested/i);
  });
});
