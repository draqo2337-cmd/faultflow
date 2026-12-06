import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MyAppliancesTool } from "@/components/tools/MyAppliancesTool";
import { MyAppliancesPrefilledForm } from "@/components/tools/MyAppliancesPrefilledForm";
import {
  PASSPORT_STORAGE_KEY,
  serializePassport,
  type PassportAppliance,
} from "@/lib/tools/appliance-passport";

const savedWasher: PassportAppliance = {
  id: "washer-1",
  nickname: "Laundry washer",
  brand: "bosch",
  applianceType: "washing-machine",
  modelNumber: "WAT28400UC",
  purchaseDate: "2021-06-15",
  completedTasks: {},
};

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

async function addWasher(user: ReturnType<typeof userEvent.setup>, nickname = "Laundry washer") {
  await user.type(screen.getByLabelText("Nickname"), nickname);
  await user.selectOptions(screen.getByLabelText("Brand"), "bosch");
  await user.selectOptions(screen.getByLabelText("Appliance type"), "washing-machine");
  await user.type(screen.getByLabelText(/model number/i), "WAT28400UC");
  await user.type(screen.getByLabelText(/purchase date/i), "2021-06-15");
  await user.click(screen.getByRole("button", { name: "Add appliance" }));
}

describe("MyAppliancesTool", () => {
  it("renders the same loading state on the server without reading localStorage", () => {
    const getItem = vi.spyOn(window.localStorage, "getItem");
    const markup = renderToString(<MyAppliancesTool />);
    expect(markup).toContain("Loading your locally saved appliance passport");
    expect(getItem).not.toHaveBeenCalled();
  });

  it("hydrates the server placeholder into saved records without hydration warnings", async () => {
    window.localStorage.setItem(PASSPORT_STORAGE_KEY, serializePassport([savedWasher]));
    const container = document.createElement("div");
    container.innerHTML = renderToString(<MyAppliancesTool />);
    const recoverableErrors: unknown[] = [];
    const root = hydrateRoot(container, <MyAppliancesTool />, {
      onRecoverableError: (hydrationError) => recoverableErrors.push(hydrationError),
    });
    await waitFor(() => expect(container.textContent).toContain("Laundry washer"));

    expect(container.textContent).not.toContain("Loading your locally saved appliance passport");
    expect(recoverableErrors).toEqual([]);
    root.unmount();
  });

  it("shows a useful empty state and privacy-first backup controls", () => {
    render(<MyAppliancesTool />);
    expect(screen.getByRole("heading", { name: /your passport is ready for its first appliance/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /export json backup/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/choose an appliance passport json backup/i)).toBeInTheDocument();
    expect(screen.getByText(/no account or server storage is used/i)).toBeInTheDocument();
  });

  it("accepts quick-add values without saving a record automatically", () => {
    render(<MyAppliancesTool prefill={{ brand: "miele", applianceType: "washing-machine", modelNumber: "WCA030" }} />);

    expect(screen.getByLabelText("Brand")).toHaveValue("miele");
    expect(screen.getByLabelText("Appliance type")).toHaveValue("washing-machine");
    expect(screen.getByLabelText(/model number/i)).toHaveValue("WCA030");
    expect(screen.getByLabelText("Nickname")).toHaveValue("");
    expect(screen.getByText(/passport is ready for its first appliance/i)).toBeInTheDocument();
    expect(window.localStorage.getItem(PASSPORT_STORAGE_KEY)).toBeNull();
  });

  it("validates query-based quick-add fields on the My Appliances route", async () => {
    const form = await MyAppliancesPrefilledForm({ searchParams: Promise.resolve({ brand: "miele", appliance: "washing-machine", model: "WCA030" }) });
    render(form);
    expect(screen.getByLabelText("Brand")).toHaveValue("miele");
    expect(screen.getByLabelText("Appliance type")).toHaveValue("washing-machine");
    expect(screen.getByLabelText(/model number/i)).toHaveValue("WCA030");
    expect(window.localStorage.getItem(PASSPORT_STORAGE_KEY)).toBeNull();
  });

  it("rejects invalid and repeated query parameters instead of guessing a prefill", async () => {
    const form = await MyAppliancesPrefilledForm({
      searchParams: Promise.resolve({ brand: ["miele", "bosch"], appliance: "../../invalid", model: ["WCA030", "other"] }),
    });
    render(form);
    expect(screen.getByLabelText("Brand")).toHaveValue("");
    expect(screen.getByLabelText("Appliance type")).toHaveValue("");
    expect(screen.getByLabelText(/model number/i)).toHaveValue("");
    expect(window.localStorage.getItem(PASSPORT_STORAGE_KEY)).toBeNull();
  });

  it("adds an appliance, shows brand-filtered links and stores it locally", async () => {
    const user = userEvent.setup();
    render(<MyAppliancesTool />);
    await addWasher(user);

    expect(screen.getByRole("heading", { name: "Laundry washer" })).toBeInTheDocument();
    expect(screen.getByText("WAT28400UC")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /bosch error codes/i })).toHaveAttribute("href", "/error-codes?brand=bosch");
    expect(screen.getByRole("link", { name: /recall & known-issue check/i })).toHaveAttribute("href", "/tools/model-finder?brand=bosch&appliance=washing-machine&model=WAT28400UC#recall-known-issues");
    expect(screen.getByRole("button", { name: /print qr sticker for laundry washer/i })).toHaveClass("min-h-[44px]");
    expect(screen.getByRole("link", { name: /warranty check/i })).toHaveAttribute("href", "/tools/warranty-rights");
    expect(screen.getByText(/saved on this device only/i)).toBeInTheDocument();

    const stored = window.localStorage.getItem(PASSPORT_STORAGE_KEY);
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored ?? "{}").appliances).toMatchObject([{
      id: expect.any(String),
      nickname: "Laundry washer",
      brand: "bosch",
      applianceType: "washing-machine",
      modelNumber: "WAT28400UC",
      purchaseDate: "2021-06-15",
    }]);
    expect(screen.getAllByRole("button", { name: /mark done:/i })).toHaveLength(2);
  });

  it("supports keyboard form submission with Enter", async () => {
    const user = userEvent.setup();
    render(<MyAppliancesTool />);
    await user.type(screen.getByLabelText("Nickname"), "Keyboard washer");
    await user.selectOptions(screen.getByLabelText("Brand"), "bosch");
    await user.selectOptions(screen.getByLabelText("Appliance type"), "washing-machine");
    const submit = screen.getByRole("button", { name: "Add appliance" });
    submit.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: "Keyboard washer" })).toBeInTheDocument();
  });

  it("records a maintenance timestamp and preserves it when editing the appliance", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(PASSPORT_STORAGE_KEY, serializePassport([savedWasher]));
    render(<MyAppliancesTool />);

    await user.click(screen.getByRole("button", { name: /mark done: clean the drain-pump filter/i }));
    expect(screen.getByText(/last marked done:/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit Laundry washer" }));
    const nickname = screen.getByLabelText("Nickname");
    await user.clear(nickname);
    await user.type(nickname, "Utility-room washer");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(screen.getByRole("heading", { name: "Utility-room washer" })).toBeInTheDocument();
    expect(screen.getByText(/last marked done:/i)).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(PASSPORT_STORAGE_KEY) ?? "{}").appliances[0].nickname).toBe("Utility-room washer");
  });

  it("deletes only after the user confirms the local removal", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(PASSPORT_STORAGE_KEY, serializePassport([savedWasher]));
    render(<MyAppliancesTool />);

    await user.click(screen.getByRole("button", { name: "Delete Laundry washer" }));
    expect(screen.getByRole("group", { name: /confirm deletion of laundry washer/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep it" }));
    expect(screen.getByRole("heading", { name: "Laundry washer" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete Laundry washer" }));
    await user.click(screen.getByRole("button", { name: "Delete appliance" }));
    expect(screen.getByRole("heading", { name: /your passport is ready for its first appliance/i })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(PASSPORT_STORAGE_KEY) ?? "{}").appliances).toEqual([]);
  });

  it("imports a JSON backup by merging IDs and exports a downloadable JSON file", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(PASSPORT_STORAGE_KEY, serializePassport([{ ...savedWasher, id: "local-2", nickname: "Existing fridge", applianceType: "refrigerator" }]));
    render(<MyAppliancesTool />);

    const backup = serializePassport([savedWasher]);
    const file = new File([backup], "faultflow-backup.json", { type: "application/json" });
    Object.defineProperty(file, "text", { configurable: true, value: async () => backup });
    await user.upload(screen.getByLabelText(/choose an appliance passport json backup/i), file);
    expect(screen.getByRole("heading", { name: "Laundry washer" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Existing fridge" })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(PASSPORT_STORAGE_KEY) ?? "{}").appliances).toHaveLength(2);

    const createObjectURL = vi.fn(() => "blob:faultflow-backup");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    await user.click(screen.getByRole("button", { name: /export json backup/i }));
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:faultflow-backup");
  });

  it("rejects a malformed import without overwriting existing local data", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(PASSPORT_STORAGE_KEY, serializePassport([savedWasher]));
    render(<MyAppliancesTool />);
    const invalid = "{ nope";
    const file = new File([invalid], "broken.json", { type: "application/json" });
    Object.defineProperty(file, "text", { configurable: true, value: async () => invalid });
    await user.upload(screen.getByLabelText(/choose an appliance passport json backup/i), file);

    expect(screen.getByRole("alert")).toHaveTextContent(/import failed: that file is not valid json/i);
    expect(screen.getByRole("heading", { name: "Laundry washer" })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(PASSPORT_STORAGE_KEY) ?? "{}").appliances).toHaveLength(1);
  });

  it("pauses edits for unreadable stored data until a valid backup is imported", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(PASSPORT_STORAGE_KEY, "broken saved JSON");
    render(<MyAppliancesTool />);
    expect(screen.getByRole("alert")).toHaveTextContent(/saved passport could not be read/i);
    expect(screen.getByRole("button", { name: "Add appliance" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /export json backup/i })).toBeDisabled();

    const backup = serializePassport([savedWasher]);
    const file = new File([backup], "recovery.json", { type: "application/json" });
    Object.defineProperty(file, "text", { configurable: true, value: async () => backup });
    await user.upload(screen.getByLabelText(/choose an appliance passport json backup/i), file);
    expect(screen.getByRole("heading", { name: "Laundry washer" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps new records usable in memory when the browser refuses a storage write", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    render(<MyAppliancesTool />);
    await addWasher(user, "Session-only washer");
    expect(screen.getByRole("heading", { name: "Session-only washer" })).toBeInTheDocument();
    expect(screen.getByText(/browser storage is unavailable/i)).toBeInTheDocument();
  });

  it("blocks a future purchase date without saving a record", async () => {
    const user = userEvent.setup();
    render(<MyAppliancesTool />);
    await user.type(screen.getByLabelText("Nickname"), "Future appliance");
    await user.selectOptions(screen.getByLabelText("Brand"), "bosch");
    await user.selectOptions(screen.getByLabelText("Appliance type"), "washing-machine");
    await user.type(screen.getByLabelText(/purchase date/i), "2099-01-01");
    await user.click(screen.getByRole("button", { name: "Add appliance" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/cannot be in the future/i);
    expect(window.localStorage.getItem(PASSPORT_STORAGE_KEY)).toBeNull();
  });
});
