import type { Language } from "../i18n/translations";

const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";

function localeFor(language: Language): string {
  return language === "bn" ? "bn-BD" : "en-BD";
}

function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (digit) =>
    String(BANGLA_DIGITS.indexOf(digit))
  );
}

export function localizeDigits(value: string, language: Language): string {
  if (language === "en") return value;
  return value.replace(/\d/g, (digit) =>
    BANGLA_DIGITS[Number(digit)] ?? digit
  );
}

export function formatNumber(value: number, language: Language): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(localeFor(language), {
    maximumFractionDigits: 2,
  }).format(safeValue);
}

export function formatMoneyMinor(
  minor: number,
  language: Language = "bn"
): string {
  const safeMinor = Number.isFinite(minor) ? Math.trunc(minor) : 0;
  const amount = Math.abs(safeMinor) / 100;
  const digits = new Intl.NumberFormat(localeFor(language), {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

  return `${safeMinor < 0 ? "−" : ""}৳ ${digits}`;
}

export function formatDate(
  date: string,
  language: Language = "bn"
): string {
  try {
    // Anchor date-only values at UTC noon so the Dhaka calendar date stays stable.
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    const parsed = match
      ? new Date(
          Date.UTC(
            Number(match[1]),
            Number(match[2]) - 1,
            Number(match[3]),
            12
          )
        )
      : new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return localizeDigits(date, language);
    }

    return new Intl.DateTimeFormat(localeFor(language), {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Dhaka",
    }).format(parsed);
  } catch {
    return localizeDigits(date, language);
  }
}

export function todayISO(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "00";
  const day = parts.find((part) => part.type === "day")?.value ?? "00";
  return `${year}-${month}-${day}`;
}

export function toPaisa(takaText: string): number {
  const cleaned = normalizeDigits(takaText)
    .replace(/[\s,৳]/g, "")
    .trim();

  // Accept whole taka or up to two paisa decimal places; reject malformed input.
  if (!/^\d+(?:\.\d{0,2})?$/.test(cleaned)) return 0;

  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return 0;

  const paisa = Math.round(value * 100);
  return Number.isSafeInteger(paisa) ? paisa : 0;
}
