/**
 * Formats a date for display in the events calendar
 */
export function formatDate(
  date: Date,
  options?: {
    includeTime?: boolean;
    includeYear?: boolean;
    locale?: string;
  },
): string {
  const {
    includeTime = true,
    includeYear = true,
    locale = "en-US",
  } = options || {};

  const formatOptions: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  };

  if (includeYear) {
    formatOptions.year = "numeric";
  }

  if (includeTime) {
    formatOptions.hour = "2-digit";
    formatOptions.minute = "2-digit";
  }

  return new Intl.DateTimeFormat(locale, formatOptions).format(date);
}

/**
 * Formats a price for display in euros
 */
export function formatPrice(
  price: number,
  options?: {
    showFree?: boolean;
    currency?: string;
    locale?: string;
  },
): string {
  const { showFree = true, currency = "EUR", locale = "en-US" } = options || {};

  if (price === 0 && showFree) {
    return "Free";
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price);
}

/**
 * Formats venue type for display
 */
export function formatVenueType(type: string): string {
  return type
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

/**
 * Creates a URL-friendly slug from a string
 */
export function createSlug(text: string): string {
  return (
    text
      .toLowerCase()
      // Handle special cases that don't normalize properly
      .replace(/ß/g, "ss") // German eszett
      .replace(/æ/g, "ae") // Nordic/Old English
      .replace(/œ/g, "oe") // French
      .replace(/ø/g, "o") // Nordic
      .replace(/å/g, "a") // Nordic
      .replace(/đ/g, "d") // Croatian/Vietnamese
      // Normalize unicode characters (NFD = decompose accented characters)
      .normalize("NFD")
      // Remove diacritics/accents but keep the base letters
      .replace(/[\u0300-\u036f]/g, "")
      // Remove characters that aren't letters, numbers, spaces, or hyphens
      .replace(/[^\w\s-]/g, "")
      // Replace spaces with hyphens
      .replace(/\s+/g, "-")
      // Replace multiple hyphens with single hyphen
      .replace(/--+/g, "-")
      // Remove leading and trailing hyphens
      .replace(/^-+|-+$/g, "")
      // Final trim
      .trim()
  );
}

/**
 * Truncates text to a specified length with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return text.slice(0, maxLength).trim() + "...";
}
