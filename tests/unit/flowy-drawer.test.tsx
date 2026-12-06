import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FlowyDrawer } from "@/components/mascot/FlowyDrawer";
import { triageIndex } from "@/lib/search/triage-index";

const drawerState = vi.hoisted(() => ({
  pathname: "/",
  isOpen: true,
  isEmergencyPage: false,
  setOpen: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => drawerState.pathname }));
vi.mock("@/components/mascot/FlowyProvider", () => ({ useFlowy: () => drawerState }));

beforeEach(() => {
  drawerState.pathname = "/";
  drawerState.isOpen = true;
  drawerState.isEmergencyPage = false;
  drawerState.setOpen.mockClear();
});

describe("FlowyDrawer context actions", () => {
  it("keeps its dock logical and bounds the drawer within a 375px viewport", () => {
    render(<FlowyDrawer />);
    const drawer = screen.getByRole("dialog", { name: "Flowy Helper" });
    expect(drawer).toHaveClass("end-0", "text-ink", "w-[min(23rem,calc(100vw-2rem))]", "max-h-[min(75svh,42rem)]");
    expect(drawer).toHaveAttribute("aria-modal", "false");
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
