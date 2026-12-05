export interface SymptomSynonym {
  id: string;
  phrases: readonly string[];
  /** Only codes already represented in FaultFlow's source-backed catalog or trees. */
  codes: readonly string[];
  /** Existing symptom vocabulary used for diagnostic trees without a displayed code. */
  keywords: readonly string[];
}

/** Homeowner phrasing → existing FaultFlow code/tree vocabulary. */
export const SYMPTOM_SYNONYMS: readonly SymptomSynonym[] = [
  {
    id: "drainage",
    phrases: [
      "water sitting in bottom",
      "water sitting at bottom",
      "standing water",
      "water left in washer",
      "wont empty",
      "will not empty",
      "wont drain",
      "will not drain",
      "not draining",
    ],
    codes: ["E18", "5E", "5C", "F11", "E20", "F21", "E24", "E25", "i20", "i30"],
    keywords: ["drainage", "drain pump", "water left in the tub", "not draining"],
  },
  {
    id: "unbalanced-spin",
    phrases: ["not spinning", "washer not spinning", "banging", "washer banging", "unbalanced load"],
    codes: ["UE", "uE"],
    keywords: ["unbalanced", "spin cycle", "load balance"],
  },
  {
    id: "warm-fridge-cold-freezer",
    phrases: [
      "freezer cold fridge warm",
      "freezer is cold fridge is warm",
      "fridge warm freezer cold",
      "refrigerator warm freezer cold",
    ],
    codes: ["22E", "22C"],
    keywords: ["evaporator fan", "fresh food compartment warm", "airflow damper"],
  },
  {
    id: "dryer-not-drying",
    phrases: ["clothes still wet", "taking forever", "dryer takes too long", "clothes take too long to dry", "not drying"],
    codes: ["d80", "d90", "d95", "AF"],
    keywords: ["dryer airflow", "restricted exhaust", "not drying"],
  },
  {
    id: "leak-on-floor",
    phrases: ["leaking on floor", "water leaking on floor", "puddle under appliance", "leak under washer", "water on floor"],
    codes: ["E15", "F70", "E01", "i30"],
    keywords: ["anti flood", "basepan water", "leak detection"],
  },
];

/** Lowercase, remove accents and normalize punctuation and whitespace. */
export function normalizeSearchPhrase(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Ignore spaces and punctuation for short displayed codes such as `4 C` or `Er IF`. */
export function normalizeErrorCode(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Split grouped diagnostic labels without splitting punctuation internal to a code. */
export function splitErrorCodeValues(value: string): string[] {
  return value.split(/[/,;|]+/).map((part) => part.trim()).filter(Boolean);
}

export function findSymptomSynonym(query: string): SymptomSynonym | undefined {
  const normalizedQuery = normalizeSearchPhrase(query);
  if (!normalizedQuery) return undefined;
  return SYMPTOM_SYNONYMS.find((synonym) => synonym.phrases.some(
    (phrase) => normalizeSearchPhrase(phrase) === normalizedQuery,
  ));
}
