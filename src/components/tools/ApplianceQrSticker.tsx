"use client";

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { applianceCategories, brandBySlug } from "@/data/catalog";
import { buildApplianceModelFinderHref, type PassportAppliance } from "@/lib/tools/appliance-passport";

function isolatePrintLabel(label: HTMLElement): () => void {
  const hiddenSiblings = new Set<HTMLElement>();
  const ancestors = new Set<HTMLElement>();
  let current: HTMLElement | null = label;

  while (current) {
    const parentElement: HTMLElement | null = current.parentElement;
    if (!parentElement) break;
    for (const sibling of Array.from(parentElement.children)) {
      if (sibling !== current) {
        const element = sibling as HTMLElement;
        element.classList.add("faultflow-print-hidden");
        hiddenSiblings.add(element);
      }
    }
    if (current !== label) {
      current.classList.add("faultflow-print-ancestor");
      ancestors.add(current);
    }
    if (parentElement === document.body) break;
    current = parentElement;
  }

  return () => {
    for (const element of hiddenSiblings) element.classList.remove("faultflow-print-hidden");
    for (const element of ancestors) element.classList.remove("faultflow-print-ancestor");
  };
}

export function ApplianceQrSticker({ appliance }: { appliance: PassportAppliance }) {
  const [printing, setPrinting] = useState(false);
  const [origin, setOrigin] = useState("");
  const [status, setStatus] = useState("");
  const brandName = brandBySlug(appliance.brand)?.name ?? appliance.brand;
  const categoryName = applianceCategories.find((item) => item.slug === appliance.applianceType)?.label ?? appliance.applianceType;
  const destination = buildApplianceModelFinderHref(appliance);

  useEffect(() => {
    if (!printing || !origin) return;
    const label = document.getElementById("faultflow-print-label");
    if (!label) {
      const missingLabelTimer = window.setTimeout(() => {
        setPrinting(false);
        setStatus("The label could not be prepared for printing. Please try again.");
      }, 0);
      return () => window.clearTimeout(missingLabelTimer);
    }
    document.body.classList.add("faultflow-printing-label");
    const restoreLayout = isolatePrintLabel(label);
    const afterPrint = () => {
      setPrinting(false);
      setStatus("Print dialog closed. You can print this label again whenever you need it.");
    };
    window.addEventListener("afterprint", afterPrint);
    const timeout = window.setTimeout(() => {
      if (typeof window.print === "function") window.print();
    }, 80);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("afterprint", afterPrint);
      document.body.classList.remove("faultflow-printing-label");
      restoreLayout();
    };
  }, [printing, origin]);

  function startPrint(): void {
    setOrigin(window.location.origin);
    setStatus("");
    setPrinting(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={startPrint}
        aria-label={`Print QR sticker for ${appliance.nickname}`}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-line px-3 text-sm font-semibold text-primary-700 hover:bg-canvas-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
      >
        <Printer aria-hidden="true" className="h-4 w-4" /> Print QR Sticker
      </button>
      {status && <span role="status" className="sr-only">{status}</span>}
      {printing && origin && (
        <article
          id="faultflow-print-label"
          aria-label={`Printable QR appliance label for ${appliance.nickname}`}
          className="hidden rounded-xl border-2 border-slate-900 bg-white p-4 text-slate-950"
        >
          <div className="flex items-center gap-4">
            <QRCodeSVG
              value={`${origin}${destination}`}
              size={160}
              level="M"
              marginSize={4}
              title={`QR code linking to FaultFlow model guidance for ${appliance.nickname}`}
              bgColor="#ffffff"
              fgColor="#000000"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-600">FaultFlow appliance passport</p>
              <h2 className="mt-2 break-words text-xl font-bold leading-tight text-slate-950">{appliance.nickname}</h2>
              <p className="mt-2 break-words text-sm font-semibold text-slate-900">{brandName}{appliance.modelNumber ? ` · ${appliance.modelNumber}` : ""}</p>
              <p className="mt-1 text-xs text-slate-700">{categoryName}</p>
              <p className="mt-3 text-xs leading-4 text-slate-700">Scan for model guidance and cited error-code resources.</p>
            </div>
          </div>
          <p className="mt-3 border-t border-slate-300 pt-2 text-[10px] leading-4 text-slate-700">
            Maintenance reminder: follow your exact model&apos;s manual. QR data includes brand, appliance type, and model number only.
          </p>
        </article>
      )}
    </>
  );
}
