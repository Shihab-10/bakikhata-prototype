import type { Language } from "./translations";

export type DemoCustomerFields = {
  name: string;
  alias?: string | null;
  area?: string | null;
  phone?: string | null;
};

const DEMO_CUSTOMERS: Record<
  string,
  { name: string; alias: string; area: string }
> = {
  "01712000001": {
    name: "Sami",
    alias: "Market",
    area: "Market Road",
  },
  "01712000002": {
    name: "Rahim",
    alias: "Corner Shop",
    area: "Corner",
  },
  "01712000003": {
    name: "Rima",
    alias: "School",
    area: "Near the School",
  },
  "01712000004": {
    name: "Kashem Bhai",
    alias: "Mosque Lane",
    area: "Uttarpara",
  },
};

const DEMO_NAMES: Record<string, string> = {
  "সামি": "Sami",
  "রহিম": "Rahim",
  "রিমা": "Rima",
  "কাশেম ভাই": "Kashem Bhai",
};

const DEMO_NOTES: Record<string, string> = {
  "আগের বাকি": "Previous due",
  "নগদ জমা": "Cash payment",
  "দোকানের বাকি": "Shop credit",
  "খাতা বাকি": "Ledger due",
  "আগের হিসাব": "Previous balance",
};

export function getDemoCustomerFields(
  customer: DemoCustomerFields,
  language: Language,
  isDemo: boolean
): DemoCustomerFields {
  if (!isDemo || language === "bn") return customer;

  const seeded = customer.phone
    ? DEMO_CUSTOMERS[customer.phone.replace(/\D/g, "")]
    : undefined;

  if (seeded) return seeded;

  return {
    ...customer,
    name: DEMO_NAMES[customer.name] ?? customer.name,
  };
}

export function getDemoCustomerName(
  name: string | undefined,
  language: Language,
  isDemo: boolean
): string | undefined {
  if (!name || !isDemo || language === "bn") return name;
  return DEMO_NAMES[name] ?? name;
}

export function getDemoNote(
  note: string | null | undefined,
  language: Language,
  isDemo: boolean
): string | null | undefined {
  if (!note || !isDemo || language === "bn") return note;

  const voicePrefix = /^(?:ভয়েস|Voice)\s*:\s*/;
  if (voicePrefix.test(note)) {
    return `Voice: ${note.replace(voicePrefix, "")}`;
  }

  return DEMO_NOTES[note] ?? note;
}
