import type { Language, TranslationKey } from "./translations";

export type Translate = (
  key: TranslationKey,
  params?: Record<string, string | number>
) => string;

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message.trim();
  if (typeof error === "string") return error.trim();
  return "";
}

/**
 * Keep user-facing errors in the selected app language.
 * Known API/backend messages are mapped to stable translation keys.
 */
export function localizeErrorMessage(
  error: unknown,
  language: Language,
  t: Translate
): string {
  const message = messageOf(error);
  const normalized = message.toLowerCase();

  if (!message) return t("errors.generic");

  if (
    /network request failed|failed to fetch|fetch failed|econnrefused|connection refused|timed out|সার্ভারে সংযোগ করা যাচ্ছে না/.test(
      normalized
    )
  ) {
    return t("errors.network");
  }

  if (
    /মোবাইল নম্বর অথবা পাসওয়ার্ড|incorrect phone number or password|invalid credentials/.test(
      normalized
    )
  ) {
    return t("errors.invalidCredentials");
  }

  if (
    /এই মোবাইল নম্বরে আগে থেকেই অ্যাকাউন্ট আছে|already exists with this mobile|phone already registered/.test(
      normalized
    )
  ) {
    return t("errors.phoneAlreadyRegistered");
  }

  if (/কোনো সক্রিয় দোকান নেই|no active shop/.test(normalized)) {
    return t("errors.noActiveShop");
  }

  if (/দোকানটি সক্রিয় নেই|shop is currently inactive|shop is inactive/.test(normalized)) {
    return t("errors.shopInactive");
  }

  if (/গ্রাহক পাওয়া যায়নি|customer not found/.test(normalized)) {
    return t("errors.customerNotFound");
  }

  if (
    /সঠিক টাকার পরিমাণ|amount must be a positive integer|enter a valid amount/.test(
      normalized
    )
  ) {
    return t("errors.invalidAmount");
  }

  if (/গ্রাহকের নাম লিখুন|customer name is required/.test(normalized)) {
    return t("errors.customerNameRequired");
  }

  const statusMatch = normalized.match(/(?:api|http) error\s*(\d{3})/);
  const status = statusMatch ? Number(statusMatch[1]) : null;

  if (status === 401) return t("errors.unauthorized");
  if (status === 403) return t("errors.forbidden");
  if (status === 404) return t("errors.notFound");
  if (status === 409) return t("errors.conflict");
  if (status === 422 || status === 400) return t("errors.invalidData");
  if (status === 429) return t("errors.rateLimited");
  if (status !== null && status >= 500) return t("errors.server");

  const containsBangla = /[\u0980-\u09FF]/.test(message);

  // Never leak a message in the opposite language into the UI.
  if (language === "en" && containsBangla) return t("errors.generic");
  if (language === "bn" && !containsBangla) return t("errors.generic");

  return message;
}
