"use client";

import { useMemo, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { BookOpen, CalendarDays, Download, Pencil, Plus, ShieldCheck, Trash2, Upload } from "lucide-react";
import { ApplianceQrSticker } from "@/components/tools/ApplianceQrSticker";
import { applianceCategories, brands } from "@/data/catalog";
import {
  buildApplianceModelFinderHref,
  createApplianceId,
  getMaintenanceTasks,
  isValidPurchaseDate,
  mergeImportedAppliances,
  MAX_PASSPORT_APPLIANCES,
  parsePassportJson,
  PASSPORT_STORAGE_KEY,
  serializePassport,
  type PassportAppliance,
} from "@/lib/tools/appliance-passport";
import type { CatalogAppliance } from "@/types/catalog";
import { useI18n } from "@/lib/i18n/i18n-context";

const INPUT_CLASS = "mt-1.5 block min-h-[48px] w-full rounded-md border border-line bg-canvas px-3 text-ink";

interface ApplianceDraft {
  nickname: string;
  brand: string;
  applianceType: CatalogAppliance | "";
  modelNumber: string;
  purchaseDate: string;
}

const EMPTY_DRAFT: ApplianceDraft = {
  nickname: "",
  brand: "",
  applianceType: "",
  modelNumber: "",
  purchaseDate: "",
};

interface MyAppliancesToolProps {
  prefill?: Partial<Pick<ApplianceDraft, "brand" | "applianceType" | "modelNumber">>;
}

const STORAGE_UNAVAILABLE = "\u0000faultflow-storage-unavailable";
const passportListeners = new Set<() => void>();

function getPassportSnapshot(): string {
  try {
    return window.localStorage.getItem(PASSPORT_STORAGE_KEY) ?? "";
  } catch {
    return STORAGE_UNAVAILABLE;
  }
}

function getServerPassportSnapshot(): string {
  return "";
}

function subscribeToPassport(listener: () => void): () => void {
  passportListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === PASSPORT_STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    passportListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function notifyPassportListeners(): void {
  for (const listener of passportListeners) listener();
}

function isFutureDate(value: string): boolean {
  if (!value) return false;
  const selected = new Date(`${value}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return selected > today;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

export function MyAppliancesTool({ prefill }: MyAppliancesToolProps) {
  const { t } = useI18n();
  const rawSnapshot = useSyncExternalStore(subscribeToPassport, getPassportSnapshot, getServerPassportSnapshot);
  const loaded = useSyncExternalStore(subscribeToPassport, () => true, () => false);
  const storageUnavailable = rawSnapshot === STORAGE_UNAVAILABLE;
  const parsedSnapshot = useMemo(
    () => !rawSnapshot || storageUnavailable ? { ok: true as const, appliances: [] } : parsePassportJson(rawSnapshot),
    [rawSnapshot, storageUnavailable],
  );
  const [fallbackAppliances, setFallbackAppliances] = useState<PassportAppliance[] | null>(null);
  const appliances = fallbackAppliances ?? (parsedSnapshot.ok ? parsedSnapshot.appliances : []);
  const invalidStoredData = fallbackAppliances === null && !storageUnavailable && !parsedSnapshot.ok;
  const storedDataError = invalidStoredData && !parsedSnapshot.ok
    ? `Saved passport could not be read: ${parsedSnapshot.error} Import a valid backup to recover, or clear this browser's saved data.`
    : "";
  const [draft, setDraft] = useState<ApplianceDraft>(() => ({ ...EMPTY_DRAFT, ...prefill }));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [storageMessage, setStorageMessage] = useState("");

  function saveRecords(next: PassportAppliance[]): void {
    const serialized = serializePassport(next);
    let persisted = true;
    try {
      window.localStorage.setItem(PASSPORT_STORAGE_KEY, serialized);
    } catch {
      persisted = false;
    }
    setFallbackAppliances(persisted ? null : next);
    notifyPassportListeners();
    setStorageMessage(persisted
      ? "Saved on this device only."
      : "Browser storage is unavailable. These changes may not persist after you leave this page.");
    setError("");
  }

  function handleDraftChange<K extends keyof ApplianceDraft>(key: K, value: ApplianceDraft[K]): void {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setError("");
    setStatus("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (invalidStoredData) return;
    if (!isValidPurchaseDate(draft.purchaseDate)) {
      setError("Enter a valid purchase date, or leave it blank if you do not know it.");
      return;
    }
    if (isFutureDate(draft.purchaseDate)) {
      setError("Purchase date cannot be in the future.");
      return;
    }

    const existing = editingId ? appliances.find((item) => item.id === editingId) : undefined;
    if (!existing && appliances.length >= MAX_PASSPORT_APPLIANCES) {
      setError(`A passport can contain up to ${MAX_PASSPORT_APPLIANCES} appliances.`);
      return;
    }
    const record: PassportAppliance = {
      id: existing?.id ?? createApplianceId(),
      nickname: draft.nickname.trim(),
      brand: draft.brand,
      applianceType: draft.applianceType as CatalogAppliance,
      modelNumber: draft.modelNumber.trim(),
      purchaseDate: draft.purchaseDate,
      completedTasks: existing?.completedTasks ?? {},
    };
    if (!record.nickname || !record.brand || !record.applianceType) {
      setError("Add a nickname, brand, and appliance type to save this appliance.");
      return;
    }

    const next = existing
      ? appliances.map((item) => item.id === existing.id ? record : item)
      : [...appliances, record];
    saveRecords(next);
    setDraft(EMPTY_DRAFT);
    setEditingId(null);
    setStatus(existing ? `${record.nickname} updated.` : `${record.nickname} added.`);
  }

  function handleEdit(appliance: PassportAppliance): void {
    setDraft({
      nickname: appliance.nickname,
      brand: appliance.brand,
      applianceType: appliance.applianceType,
      modelNumber: appliance.modelNumber,
      purchaseDate: appliance.purchaseDate,
    });
    setEditingId(appliance.id);
    setConfirmingDeleteId(null);
    setError("");
    setStatus(`Editing ${appliance.nickname}.`);
  }

  function cancelEdit(): void {
    setDraft(EMPTY_DRAFT);
    setEditingId(null);
    setError("");
    setStatus("Edit cancelled.");
  }

  function markTaskDone(appliance: PassportAppliance, taskId: string): void {
    const updated: PassportAppliance = {
      ...appliance,
      completedTasks: { ...appliance.completedTasks, [taskId]: new Date().toISOString() },
    };
    saveRecords(appliances.map((item) => item.id === appliance.id ? updated : item));
    setStatus(`${appliance.nickname} maintenance task marked done.`);
  }

  function deleteAppliance(id: string): void {
    const appliance = appliances.find((item) => item.id === id);
    saveRecords(appliances.filter((item) => item.id !== id));
    if (editingId === id) cancelEdit();
    setConfirmingDeleteId(null);
    setStatus(appliance ? `${appliance.nickname} deleted from this device.` : "Appliance deleted.");
  }

  function handleExport(): void {
    try {
      const blob = new Blob([serializePassport(appliances)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "faultflow-appliance-passport.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setStatus(`Exported a JSON backup of ${appliances.length} appliance${appliances.length === 1 ? "" : "s"}.`);
      setError("");
    } catch {
      setError("The browser could not create a download. Try another browser or copy your saved data before clearing this device.");
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    try {
      const parsed = parsePassportJson(await file.text());
      if (!parsed.ok) {
        setError(`Import failed: ${parsed.error} Your current passport was not changed.`);
        setStatus("");
        return;
      }
      const merged = mergeImportedAppliances(appliances, parsed.appliances);
      if (merged.length > MAX_PASSPORT_APPLIANCES) {
        setError(`This import would exceed the ${MAX_PASSPORT_APPLIANCES}-appliance limit. Your current passport was not changed.`);
        setStatus("");
        return;
      }
      saveRecords(merged);
      setStatus(`Imported ${parsed.appliances.length} appliance${parsed.appliances.length === 1 ? "" : "s"}. Matching IDs were updated; new IDs were added.`);
      setError("");
    } catch {
      setError("The selected file could not be read. Your current passport was not changed.");
      setStatus("");
    }
  }

  if (!loaded) {
    return (
      <p role="status" className="rounded-xl border border-line bg-canvas p-5 text-sm text-ink-soft">
        Loading your locally saved appliance passport…
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-canvas p-5 sm:p-6" aria-labelledby="passport-backup-title">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="passport-backup-title" className="text-lg font-semibold text-ink">Your data stays on this device</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-soft">No account or server storage is used. Export a JSON backup before clearing browser data or moving to another device.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleExport} disabled={invalidStoredData} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-line bg-canvas px-3 text-sm font-semibold text-ink hover:bg-canvas-muted disabled:cursor-not-allowed disabled:opacity-50">
              <Download aria-hidden="true" className="h-4 w-4" /> {t("tools.ui.passportExport")}
            </button>
            <label htmlFor="passport-import" className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-canvas px-3 text-sm font-semibold text-ink hover:bg-canvas-muted">
              <Upload aria-hidden="true" className="h-4 w-4" /> {t("tools.ui.passportImport")}
            </label>
            <input id="passport-import" type="file" accept="application/json,.json" onChange={handleImport} className="sr-only" aria-label={t("tools.ui.passportUploadLabel")} />
          </div>
        </div>
        <p className="mt-3 rounded-lg border border-safety-300 bg-safety-50 p-3 text-xs leading-5 text-ink-soft">Import merges appliances by ID: matching IDs are updated and new IDs are added. Export first if you want to preserve a separate copy.</p>
      </section>

      {(storageMessage || storageUnavailable) && <p role="status" className="text-sm text-ink-soft">{storageMessage || "Browser storage is unavailable. Entries can be used during this visit but may not persist after you leave."}</p>}
      {(error || storedDataError) && <p role="alert" className="rounded-lg border border-safety-300 bg-safety-50 p-3 text-sm leading-6 text-ink-soft">{error || storedDataError}</p>}
      {status && <p role="status" aria-live="polite" className="sr-only">{status}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-start">
        <section aria-labelledby="appliance-form-title" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
          <div className="flex items-center gap-2">
            {editingId ? <Pencil aria-hidden="true" className="h-5 w-5 text-primary-700" /> : <Plus aria-hidden="true" className="h-5 w-5 text-primary-700" />}
            <h2 id="appliance-form-title" className="text-lg font-semibold text-ink">{editingId ? t("tools.ui.editAppliance") : t("tools.ui.addApplianceHeading")}</h2>
          </div>
          {invalidStoredData && <p className="mt-3 text-sm leading-6 text-ink-soft">To avoid overwriting unreadable saved data, editing is paused until you import a valid backup.</p>}
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label htmlFor="passport-nickname" className="block text-sm font-medium text-ink">
              {t("tools.ui.nickname")}
              <input id="passport-nickname" required maxLength={80} value={draft.nickname} onChange={(event) => handleDraftChange("nickname", event.target.value)} className={INPUT_CLASS} placeholder="Kitchen fridge" disabled={invalidStoredData} />
            </label>
            <label htmlFor="passport-brand" className="block text-sm font-medium text-ink">
              {t("tools.brand")}
              <select id="passport-brand" required value={draft.brand} onChange={(event) => handleDraftChange("brand", event.target.value)} className={INPUT_CLASS} disabled={invalidStoredData}>
                <option value="">{t("tools.ui.chooseBrand")}</option>
                {brands.map((brand) => <option key={brand.slug} value={brand.slug}>{brand.name}</option>)}
              </select>
            </label>
            <label htmlFor="passport-type" className="block text-sm font-medium text-ink">
              {t("tools.ui.applianceTypeLabel")}
              <select id="passport-type" required value={draft.applianceType} onChange={(event) => handleDraftChange("applianceType", event.target.value as CatalogAppliance | "")} className={INPUT_CLASS} disabled={invalidStoredData}>
                <option value="">{t("tools.ui.chooseApplianceType")}</option>
                {applianceCategories.map((category) => <option key={category.slug} value={category.slug}>{category.label}</option>)}
              </select>
            </label>
            <label htmlFor="passport-model" className="block text-sm font-medium text-ink">
              {t("tools.ui.modelNumber")} <span className="font-normal text-ink-soft">{t("tools.ui.optional")}</span>
              <input id="passport-model" maxLength={120} value={draft.modelNumber} onChange={(event) => handleDraftChange("modelNumber", event.target.value)} className={INPUT_CLASS} placeholder="Usually on a label or in the manual" disabled={invalidStoredData} />
            </label>
            <label htmlFor="passport-purchase-date" className="block text-sm font-medium text-ink">
              {t("tools.ui.purchaseDate")} <span className="font-normal text-ink-soft">{t("tools.ui.optional")}</span>
              <input id="passport-purchase-date" type="date" value={draft.purchaseDate} onChange={(event) => handleDraftChange("purchaseDate", event.target.value)} className={INPUT_CLASS} disabled={invalidStoredData} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={invalidStoredData} className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-md bg-action px-4 font-semibold text-white hover:bg-action-hover disabled:cursor-not-allowed disabled:bg-canvas-muted disabled:text-ink-soft">
                <Plus aria-hidden="true" className="h-4 w-4" /> {editingId ? t("tools.ui.saveChanges") : t("tools.ui.addAppliance")}
              </button>
              {editingId && <button type="button" onClick={cancelEdit} className="min-h-[48px] rounded-md border border-line px-4 text-sm font-semibold text-ink hover:bg-canvas-muted">{t("tools.ui.cancel")}</button>}
            </div>
          </form>
        </section>

        <section aria-labelledby="saved-appliances-title" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">Your home inventory</p>
              <h2 id="saved-appliances-title" className="mt-1 text-2xl font-semibold tracking-tight text-ink">{t("tools.ui.savedAppliances")}</h2>
            </div>
            <span className="rounded-full bg-canvas-muted px-3 py-1 text-sm text-ink-soft">{appliances.length} saved</span>
          </div>

          {appliances.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-canvas p-6 sm:p-8">
              <BookOpen aria-hidden="true" className="h-7 w-7 text-primary-700" />
              <h3 className="mt-3 text-lg font-semibold text-ink">Your passport is ready for its first appliance</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-ink-soft">Add a nickname and type to create a local record, then keep model details and maintenance dates together.</p>
            </div>
          ) : (
            appliances.map((appliance) => {
              const brand = brands.find((item) => item.slug === appliance.brand);
              const category = applianceCategories.find((item) => item.slug === appliance.applianceType);
              const tasks = getMaintenanceTasks(appliance.applianceType);
              return (
                <article key={appliance.id} className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">{brand?.name ?? appliance.brand} · {category?.label ?? appliance.applianceType}</p>
                      <h3 className="mt-1 text-xl font-semibold text-ink">{appliance.nickname}</h3>
                      <dl className="mt-3 grid gap-x-5 gap-y-2 text-sm sm:grid-cols-2">
                        <div><dt className="inline text-ink-soft">Model: </dt><dd className="inline text-ink">{appliance.modelNumber || "Not recorded"}</dd></div>
                        <div><dt className="inline text-ink-soft">Purchased: </dt><dd className="inline text-ink">{appliance.purchaseDate ? formatDate(`${appliance.purchaseDate}T00:00:00`) : "Not recorded"}</dd></div>
                      </dl>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ApplianceQrSticker appliance={appliance} />
                      <button type="button" onClick={() => handleEdit(appliance)} aria-label={`${t("tools.ui.edit")} ${appliance.nickname}`} className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold text-ink hover:bg-canvas-muted">
                        <Pencil aria-hidden="true" className="h-4 w-4" /> {t("tools.ui.edit")}
                      </button>
                      <button type="button" onClick={() => setConfirmingDeleteId(appliance.id)} aria-label={`${t("tools.ui.delete")} ${appliance.nickname}`} className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold text-ink hover:border-safety-500 hover:bg-safety-50">
                        <Trash2 aria-hidden="true" className="h-4 w-4" /> {t("tools.ui.delete")}
                      </button>
                    </div>
                  </div>

                  {confirmingDeleteId === appliance.id && (
                    <div className="mt-4 rounded-lg border border-safety-300 bg-safety-50 p-3" role="group" aria-label={t("tools.ui.confirmDeleteAppliance", { name: appliance.nickname })}>
                      <p className="text-sm text-ink">Delete {appliance.nickname} and its maintenance history from this device?</p>
                      <div className="mt-2 flex gap-2">
                        <button type="button" onClick={() => deleteAppliance(appliance.id)} className="min-h-[44px] rounded-md bg-action px-3 text-sm font-semibold text-white hover:bg-action-hover">{t("tools.ui.deleteAppliance")}</button>
                        <button type="button" onClick={() => setConfirmingDeleteId(null)} className="min-h-[44px] rounded-md border border-line bg-canvas px-3 text-sm font-semibold text-ink">{t("tools.ui.keepIt")}</button>
                      </div>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                    <Link href={`/error-codes?brand=${encodeURIComponent(appliance.brand)}`} className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold text-primary-700 hover:bg-canvas-muted">
                      <BookOpen aria-hidden="true" className="h-4 w-4" /> {brand?.name ?? "Brand"} error codes
                    </Link>
                    <Link href={`${buildApplianceModelFinderHref(appliance)}#recall-known-issues`} className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold text-primary-700 hover:bg-canvas-muted">
                      Recall &amp; known-issue check
                    </Link>
                    <Link href="/tools/warranty-rights" className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold text-primary-700 hover:bg-canvas-muted">
                      <ShieldCheck aria-hidden="true" className="h-4 w-4" /> Warranty check
                    </Link>
                  </div>

                  <section className="mt-5 border-t border-line pt-4" aria-labelledby={`maintenance-${appliance.id}`}>
                    <div className="flex items-start gap-2">
                      <CalendarDays aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary-700" />
                      <div>
                        <h4 id={`maintenance-${appliance.id}`} className="font-semibold text-ink">Preventive maintenance</h4>
                        <p className="mt-1 text-xs leading-5 text-ink-soft">General reminders only. Check your exact model&apos;s manual and local conditions for the right schedule.</p>
                      </div>
                    </div>
                    <ul className="mt-3 divide-y divide-line">
                      {tasks.map((task) => {
                        const completedAt = appliance.completedTasks[task.id];
                        return (
                          <li key={task.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="max-w-2xl">
                              <p className="text-sm font-medium text-ink">{task.title}</p>
                              <p className="mt-1 text-xs font-medium text-primary-700">Suggested cadence: {task.cadence}</p>
                              <p className="mt-1 text-xs leading-5 text-ink-soft">{task.instructions}</p>
                              <p className="mt-1 text-xs text-ink-soft">{completedAt ? `Last marked done: ${formatDate(completedAt)}` : "No completion logged yet"}</p>
                            </div>
                            <button type="button" onClick={() => markTaskDone(appliance, task.id)} aria-label={`Mark done: ${task.title} for ${appliance.nickname}`} className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-md border border-line px-3 text-sm font-semibold text-ink hover:border-primary-500 hover:bg-canvas-muted">
                              <CalendarDays aria-hidden="true" className="h-4 w-4" /> {t("tools.ui.markDone")}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                </article>
              );
            })
          )}
        </section>
      </div>
      <aside className="rounded-xl border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-ink-soft">
        <strong className="text-ink">Safety reminder:</strong> Maintenance suggestions are general reminders, not model-specific service instructions. Follow the manufacturer&apos;s manual; disconnect power when the manual calls for it, and use a qualified professional for electrical, gas, refrigerant, inaccessible venting, or other hazardous work.
      </aside>
    </div>
  );
}
