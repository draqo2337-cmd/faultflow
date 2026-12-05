import { useId, type ReactNode } from "react";
import { CATEGORY_LABELS } from "@/data/catalog";
import type { DiagnosticDiagramId } from "@/types/diagnostic";
import type { CatalogAppliance } from "@/types/catalog";

interface DiagramDefinition {
  title: string;
  caption: string;
}

const DEFINITIONS: Record<DiagnosticDiagramId, DiagramDefinition> = {
  "washer-drain-filter": {
    title: "Front-load washer drain filter locations",
    caption: "Illustrative front view: the emergency drain hose and coin-trap filter are commonly behind a lower access flap. Exact placement and procedure vary by model; follow the appliance manual and isolate power and water first.",
  },
  "water-inlet-screen": {
    title: "Washer water inlet screen locations",
    caption: "Illustrative flow path from the hot and cold shutoff valves through the fill hoses to the inlet-valve mesh screens. Turn off the taps and follow the model manual; do not open the washer cabinet or touch wiring.",
  },
  "dishwasher-sump-filter": {
    title: "Dishwasher filter, sump and pump-cover locations",
    caption: "Illustrative tub-floor view with the lower rack removed. Filter and pump-cover designs differ; clean or open only parts the exact model manual identifies as user-accessible, and never reach blindly into the sump.",
  },
  "dryer-airflow-vent": {
    title: "Dryer airflow and exhaust-vent path",
    caption: "Illustrative airflow path through the lint screen, transition duct, wall vent and exterior flap. Check only accessible parts; concealed or damaged ducting and any gas-dryer service belong to a qualified professional.",
  },
  "fridge-coils-airflow": {
    title: "Refrigerator airflow and condenser-coil checks",
    caption: "Illustrative interior vents, door-gasket paper check and lower condenser-coil area. Coil access is model-specific and may be technician-only; do not remove panels or touch fans, wiring or refrigerant components.",
  },
  "oven-breaker-sensor": {
    title: "Oven isolation controls and temperature-probe location",
    caption: "Orientation only: the accessible breaker or gas shutoff location depends on the home, and the probe is shown inside the oven cavity. Do not remove covers, touch wiring, test a sensor or approach a gas control if you smell gas.",
  },
  "ac-filter-clearance": {
    title: "Mini-split filter and outdoor-unit clearance",
    caption: "Illustrative indoor mesh filters and clear space around an outdoor condenser. Exact clearances come from the model manual; do not remove electrical covers, reach into fans or handle refrigerant lines.",
  },
  "rating-plate-locations": {
    title: "Appliance model and rating-plate locations",
    caption: "Common label areas are shown as a guide, not a guarantee. Look only at normally accessible surfaces and use the exact manual or manufacturer support to identify the model, E-Nr and serial number; locations vary by model and market.",
  },
};

function Label({ x, y, children, highlighted = false }: { x: number; y: number; children: ReactNode; highlighted?: boolean }) {
  return (
    <text x={x} y={y} fill="currentColor" stroke="none" fontSize="9" fontWeight={highlighted ? "800" : "600"} className={highlighted ? "text-primary-700" : undefined}>
      {children}
    </text>
  );
}

function DiagramArtwork({ id, arrowId, highlightAppliance }: { id: DiagnosticDiagramId; arrowId: string; highlightAppliance?: CatalogAppliance }) {
  switch (id) {
    case "washer-drain-filter":
      return (
        <g>
          <rect x="35" y="15" width="132" height="158" rx="9" />
          <rect x="47" y="27" width="108" height="17" rx="4" />
          <circle cx="101" cy="91" r="43" />
          <circle cx="101" cy="91" r="34" />
          <path d="M48 139h106v25H48z" />
          <rect x="60" y="145" width="33" height="13" rx="2" />
          <path d="M94 151h13c10 0 13-5 13-12" />
          <circle cx="137" cy="151" r="8" />
          <path d="M183 145h28" markerEnd={`url(#${arrowId})`} />
          <path d="M216 145h29" markerEnd={`url(#${arrowId})`} />
          <circle cx="268" cy="145" r="19" />
          <path d="M259 145h18m-9-9v18" />
          <Label x={42} y={185}>Washer front</Label>
          <Label x={38} y={137}>Lower access flap</Label>
          <Label x={45} y={174}>Emergency drain hose</Label>
          <Label x={228} y={119}>Coin-trap filter</Label>
          <Label x={226} y={177}>Impeller is behind filter</Label>
        </g>
      );
    case "water-inlet-screen":
      return (
        <g>
          <path d="M28 35v38m-10-28h20m-16 18h12" />
          <path d="M48 54h44v18H48z" />
          <path d="M92 63c24 0 22 47 47 47" />
          <path d="M28 105v38m-10-28h20m-16 18h12" />
          <path d="M48 124h44v18H48z" />
          <path d="M92 133c24 0 22-23 47-23" />
          <rect x="139" y="40" width="139" height="100" rx="9" />
          <path d="M153 54h111v72H153z" />
          <path d="M153 90h111" />
          <path d="M171 58v28m8-28v28m8-28v28m8-28v28m8-28v28m8-28v28m8-28v28" />
          <path d="M171 94v28m8-28v28m8-28v28m8-28v28m8-28v28m8-28v28m8-28v28" />
          <circle cx="239" cy="70" r="5" />
          <circle cx="239" cy="111" r="5" />
          <Label x={11} y={24}>Hot tap</Label>
          <Label x={8} y={158}>Cold tap</Label>
          <Label x={44} y={91}>Fill hose</Label>
          <Label x={154} y={32}>Rear of washer</Label>
          <Label x={158} y={153}>Inlet mesh screens</Label>
        </g>
      );
    case "dishwasher-sump-filter":
      return (
        <g>
          <path d="M32 37h256v112H32z" />
          <path d="M45 48h230v78H45z" />
          <path d="M53 57h214M53 72h214M53 87h214" strokeDasharray="4 5" />
          <path d="M32 149h256l-23 24H55z" />
          <ellipse cx="157" cy="143" rx="34" ry="16" />
          <ellipse cx="157" cy="143" rx="21" ry="10" />
          <path d="M148 134v18m6-18v18m6-18v18m6-18v18" />
          <path d="M191 143c18 0 26 9 26 18v8h-39" />
          <path d="M217 163h47v10h-47z" />
          <path d="M192 137h24" markerEnd={`url(#${arrowId})`} />
          <Label x={72} y={29}>Lower rack removed</Label>
          <Label x={112} y={182}>Cylindrical micro-filter</Label>
          <Label x={225} y={155}>Drain-pump cover</Label>
          <Label x={131} y={118}>Sump well</Label>
        </g>
      );
    case "dryer-airflow-vent":
      return (
        <g>
          <rect x="19" y="46" width="87" height="119" rx="8" />
          <circle cx="62" cy="112" r="28" />
          <path d="M34 60h57v12H34z" />
          <path d="M108 104h45c10 0 10-32 22-32h35" />
          <path d="M110 113h42c14 0 12-32 24-32h32" strokeDasharray="5 4" />
          <rect x="210" y="48" width="26" height="91" rx="4" />
          <path d="M236 91h27" />
          <path d="M263 70v42m0-42 13 8m-13-8-13 8m13 34 13-8m-13 8-13-8" />
          <path d="M122 96h20m-20 18h20m-20-36h20" markerEnd={`url(#${arrowId})`} />
          <Label x={29} y={39}>Dryer</Label>
          <Label x={32} y={91}>Lint screen</Label>
          <Label x={112} y={132}>Transition duct</Label>
          <Label x={204} y={157}>Wall vent</Label>
          <Label x={244} y={59}>Exterior flap</Label>
        </g>
      );
    case "fridge-coils-airflow":
      return (
        <g>
          <rect x="42" y="14" width="116" height="155" rx="7" />
          <path d="M42 90h116M151 14v155" />
          <path d="M56 78h34m-34 8h34" />
          <path d="M56 106h24m-24 8h24" />
          <path d="M124 76h20m-20 8h20" />
          <path d="M51 168v8m98-8v8" />
          <path d="M182 21v57m-7-48 7-9 7 9m-7 48 7-9m-7 9-7-9" />
          <path d="M40 49h-15" />
          <rect x="13" y="43" width="12" height="13" rx="2" />
          <path d="M13 49H6" markerEnd={`url(#${arrowId})`} />
          <rect x="201" y="103" width="76" height="44" rx="4" />
          <path d="M210 110c0 13 0 22 8 30m7-30c0 13 0 22 8 30m7-30c0 13 0 22 8 30m7-30c0 13 0 22 8 30" />
          <Label x={49} y={184}>Visible interior vents</Label>
          <Label x={191} y={16}>Paper test at gasket</Label>
          <Label x={202} y={162}>Condenser coils</Label>
          <Label x={88} y={28}>Fresh-food vents</Label>
        </g>
      );
    case "oven-breaker-sensor":
      return (
        <g>
          <rect x="18" y="34" width="112" height="120" rx="6" />
          <rect x="32" y="48" width="84" height="84" rx="3" />
          <path d="M41 59h66v57H41z" />
          <path d="M41 119h66" />
          <path d="M34 141h78" />
          <rect x="170" y="34" width="54" height="86" rx="4" />
          <path d="M187 54v39m19-39v39m-19-24h19" />
          <path d="M247 68h35v24h-35z" />
          <path d="M255 80h19m-10-8v16" />
          <path d="M224 82h18" markerEnd={`url(#${arrowId})`} />
          <path d="M92 65v38" strokeDasharray="3 4" />
          <circle cx="92" cy="103" r="5" />
          <Label x={28} y={25}>Oven cavity</Label>
          <Label x={39} y={149}>Interior temperature probe</Label>
          <Label x={168} y={25}>Accessible breaker</Label>
          <Label x={239} y={107}>Gas shutoff</Label>
          <Label x={162} y={140}>Exterior controls only</Label>
        </g>
      );
    case "ac-filter-clearance":
      return (
        <g>
          <rect x="18" y="34" width="119" height="55" rx="13" />
          <path d="M30 47h95v27H30z" />
          <path d="M39 53v15m9-15v15m9-15v15m9-15v15m9-15v15m9-15v15m9-15v15m9-15v15m9-15v15" />
          <path d="M40 90v11m19-11v11m19-11v11" markerEnd={`url(#${arrowId})`} />
          <rect x="198" y="49" width="89" height="100" rx="7" />
          <circle cx="242" cy="98" r="31" />
          <circle cx="242" cy="98" r="4" />
          <path d="M242 94c-12-21-20-7-8 2m12 2c24 0 18 16 1 8m-7-3c-12 21-22 10-8-3" />
          <path d="M190 40v-12m105 12V28m-105-4h105" />
          <path d="M190 162v12m105-12v12m-105 4h105" />
          <Label x={25} y={25}>Indoor head: lift front grille</Label>
          <Label x={40} y={120}>Washable mesh filters</Label>
          <Label x={196} y={163}>Outdoor condenser</Label>
          <Label x={201} y={21}>Keep model-manual clearance</Label>
        </g>
      );
    case "rating-plate-locations":
      return (
        <g>
          <rect x="13" y="30" width="64" height="91" rx="5" />
          <circle cx="45" cy="76" r="21" />
          <rect x="25" y="109" width="38" height="8" rx="2" />
          <rect x="94" y="34" width="70" height="85" rx="5" />
          <path d="M94 102h70" />
          <rect x="99" y="105" width="32" height="8" rx="1" />
          <rect x="181" y="29" width="57" height="93" rx="5" />
          <path d="M181 77h57" />
          <rect x="184" y="81" width="27" height="8" rx="1" />
          <rect x="255" y="34" width="51" height="86" rx="5" />
          <path d="M255 69h51" />
          <rect x="258" y="73" width="26" height="8" rx="1" />
          <Label x={9} y={141} highlighted={highlightAppliance === "washing-machine"}>Washer: door rim / rear panel</Label>
          <Label x={91} y={141} highlighted={highlightAppliance === "dishwasher"}>Dishwasher: door edge</Label>
          <Label x={178} y={141} highlighted={highlightAppliance === "refrigerator"}>Fridge: inner wall</Label>
          <Label x={251} y={141} highlighted={highlightAppliance === "oven-range"}>Oven: frame / drawer</Label>
          <Label x={8} y={162} highlighted={highlightAppliance === "dryer" || highlightAppliance === "microwave"}>Dryer / microwave: check the accessible frame or rear label</Label>
          <Label x={8} y={177} highlighted={highlightAppliance === "air-conditioner" || highlightAppliance === "small-appliances"}>Mini-split / small appliance: exterior label positions vary</Label>
          <Label x={8} y={192}>Do not remove covers to find labels. Check the exact manual.</Label>
        </g>
      );
  }
}

export function DiagnosticDiagram({ id, highlightAppliance }: { id: DiagnosticDiagramId; highlightAppliance?: CatalogAppliance }) {
  const reactId = useId();
  const titleId = `${reactId}-title`;
  const descriptionId = `${reactId}-description`;
  const arrowId = `${reactId}-arrow`;
  const definition = DEFINITIONS[id];
  const caption = highlightAppliance
    ? `${definition.caption} Common areas associated with ${CATEGORY_LABELS[highlightAppliance].toLocaleLowerCase()} are emphasized; this remains an illustrative guide.`
    : definition.caption;

  return (
    <details className="mt-5 overflow-hidden rounded-lg border border-line bg-canvas">
      <summary className="min-h-12 cursor-pointer list-none px-4 py-3 text-sm font-semibold text-ink marker:content-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-600">
        View diagram: {definition.title}
      </summary>
      <figure className="border-t border-line bg-canvas-muted p-3 sm:p-5">
        <svg
          role="img"
          aria-label={definition.title}
          aria-labelledby={`${titleId} ${descriptionId}`}
          viewBox="0 0 320 202"
          className="mx-auto h-auto w-full max-w-2xl text-ink"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <title id={titleId}>{definition.title}</title>
          <desc id={descriptionId}>{caption}</desc>
          <defs>
            <marker id={arrowId} markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0 0 7 3.5 0 7" fill="currentColor" stroke="none" />
            </marker>
          </defs>
          <DiagramArtwork id={id} arrowId={arrowId} highlightAppliance={highlightAppliance} />
        </svg>
        <figcaption className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-ink-soft">
          {caption}
        </figcaption>
      </figure>
    </details>
  );
}
