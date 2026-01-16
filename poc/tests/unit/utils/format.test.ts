import { describe, expect, it } from "vitest";
import {
  createSlug,
  formatDate,
  formatPrice,
  formatVenueType,
  truncateText,
} from "~/utils/format";

describe("Format Utilities", () => {
  describe("formatDate", () => {
    const testDate = new Date("2025-09-15T19:30:00Z");

    it("should format date with default options", () => {
      const result = formatDate(testDate);
      expect(result).toMatch(/Monday.*September.*15.*2025/);
      expect(result).toMatch(/19:30|7:30|09:30.*PM|9:30.*PM/); // Handle different time formats
    });

    it("should format date without time when includeTime is false", () => {
      const result = formatDate(testDate, { includeTime: false });
      expect(result).toMatch(/Monday.*September.*15.*2025/);
      expect(result).not.toMatch(/19:30|7:30|09:30|9:30|PM|AM/);
    });

    it("should format date without year when includeYear is false", () => {
      const result = formatDate(testDate, { includeYear: false });
      expect(result).toMatch(/Monday.*September.*15/);
      expect(result).not.toMatch(/2025/);
    });

    it("should handle different locales", () => {
      const result = formatDate(testDate, { locale: "de-DE" });
      expect(result).toMatch(/Montag/); // German for Monday
    });

    it("should handle edge case dates", () => {
      const newYear = new Date("2025-01-01T00:00:00Z");
      const result = formatDate(newYear);
      expect(result).toMatch(/January.*1/);
    });
  });

  describe("formatPrice", () => {
    it('should format zero price as "Free" by default', () => {
      expect(formatPrice(0)).toBe("Free");
    });

    it("should format zero price as currency when showFree is false", () => {
      const result = formatPrice(0, { showFree: false });
      expect(result).toMatch(/€0|EUR.*0/);
    });

    it("should format positive prices correctly", () => {
      const result = formatPrice(25.5);
      expect(result).toMatch(/25[.,]5|25\.50/); // Handle different decimal separators
      expect(result).toMatch(/€|EUR/);
    });

    it("should format whole numbers without unnecessary decimals", () => {
      const result = formatPrice(25);
      expect(result).toMatch(/€25|EUR.*25/);
      expect(result).not.toMatch(/25\.00/);
    });

    it("should handle different currencies", () => {
      const result = formatPrice(25, { currency: "USD" });
      expect(result).toMatch(/\$|USD/);
    });

    it("should handle large numbers", () => {
      const result = formatPrice(1000);
      expect(result).toMatch(/1[.,]000|1000/); // Handle different thousand separators
    });
  });

  describe("formatVenueType", () => {
    it("should format single word venue types", () => {
      expect(formatVenueType("THEATER")).toBe("Theater");
      expect(formatVenueType("CLUB")).toBe("Club");
      expect(formatVenueType("BAR")).toBe("Bar");
    });

    it("should format multi-word venue types with underscores", () => {
      expect(formatVenueType("CONCERT_HALL")).toBe("Concert Hall");
      expect(formatVenueType("SPORTS_VENUE")).toBe("Sports Venue");
      expect(formatVenueType("COMMUNITY_CENTER")).toBe("Community Center");
    });

    it("should handle already formatted strings", () => {
      expect(formatVenueType("Concert Hall")).toBe("Concert Hall");
      expect(formatVenueType("theater")).toBe("Theater");
    });

    it("should handle empty strings", () => {
      expect(formatVenueType("")).toBe("");
    });
  });

  describe("createSlug", () => {
    it("should create slug from simple text", () => {
      expect(createSlug("Summer Jazz Festival")).toBe("summer-jazz-festival");
      expect(createSlug("Opera Gala Night")).toBe("opera-gala-night");
    });

    it("should handle special characters", () => {
      expect(createSlug("Jazz & Blues Festival")).toBe("jazz-blues-festival");
      expect(createSlug("Rock'n'Roll Night!")).toBe("rocknroll-night");
    });

    it("should handle multiple spaces and hyphens", () => {
      expect(createSlug("Summer    Music   Festival")).toBe(
        "summer-music-festival",
      );
      expect(createSlug("Event---With--Hyphens")).toBe("event-with-hyphens");
    });

    it("should handle leading and trailing spaces", () => {
      expect(createSlug("  Summer Festival  ")).toBe("summer-festival");
    });

    it("should handle unicode and extended Latin characters", () => {
      // French characters
      expect(createSlug("Café Concert")).toBe("cafe-concert");
      expect(createSlug("Théâtre Français")).toBe("theatre-francais");
      expect(createSlug("Naïve Music")).toBe("naive-music");
      expect(createSlug("Cœur Festival")).toBe("coeur-festival"); // œ → oe

      // German characters
      expect(createSlug("Müller Theater")).toBe("muller-theater");
      expect(createSlug("Bühne für Alle")).toBe("buhne-fur-alle");
      expect(createSlug("Größtes Festival")).toBe("grosstes-festival"); // ß → ss

      // Spanish characters
      expect(createSlug("Niño Festival")).toBe("nino-festival");
      expect(createSlug("Año Nuevo Concierto")).toBe("ano-nuevo-concierto");

      // Portuguese characters
      expect(createSlug("São Paulo Show")).toBe("sao-paulo-show");
      expect(createSlug("Coração Festival")).toBe("coracao-festival");

      // Turkish characters
      expect(createSlug("İstanbul Concert")).toBe("istanbul-concert");
      expect(createSlug("Çeşme Festival")).toBe("cesme-festival");

      // Nordic characters
      expect(createSlug("Øresund Festival")).toBe("oresund-festival"); // ø → o
      expect(createSlug("Åland Music")).toBe("aland-music"); // å → a
      expect(createSlug("Malmö Theater")).toBe("malmo-theater"); // ö → o
      expect(createSlug("Aarhus Æblefest")).toBe("aarhus-aeblefest"); // æ → ae

      // Croatian/Vietnamese
      expect(createSlug("Đorđe Festival")).toBe("dorde-festival"); // đ → d

      // Mixed characters
      expect(createSlug("Café & Théâtre")).toBe("cafe-theatre");
      expect(createSlug("Müller's Bühne!")).toBe("mullers-buhne");
    });

    it("should handle characters without Latin equivalents", () => {
      // Cyrillic characters (should be removed since no Latin equivalent)
      expect(createSlug("Москва Concert")).toBe("concert");

      // Arabic characters (should be removed)
      expect(createSlug("العربية Festival")).toBe("festival");

      // Chinese characters (should be removed)
      expect(createSlug("北京 Music")).toBe("music");

      // Mixed with Latin
      expect(createSlug("Berlin 北京 Festival")).toBe("berlin-festival");
    });

    it("should handle empty strings", () => {
      expect(createSlug("")).toBe("");
    });

    it("should handle numbers", () => {
      expect(createSlug("Festival 2025")).toBe("festival-2025");
    });
  });

  describe("truncateText", () => {
    const longText =
      "This is a very long text that should be truncated when it exceeds the maximum length";

    it("should truncate text longer than maxLength", () => {
      const result = truncateText(longText, 20);
      expect(result.length).toBeLessThanOrEqual(23); // 20 + '...'
      expect(result.endsWith("...")).toBe(true);
      expect(result.startsWith("This is a very long")).toBe(true);
    });

    it("should not truncate text shorter than maxLength", () => {
      const shortText = "Short text";
      const result = truncateText(shortText, 20);
      expect(result).toBe(shortText);
      expect(result.endsWith("...")).toBe(false);
    });

    it("should handle text exactly at maxLength", () => {
      const exactText = "Exactly twenty chars";
      const result = truncateText(exactText, 20);
      expect(result).toBe(exactText);
      expect(result.endsWith("...")).toBe(false);
    });

    it("should handle empty strings", () => {
      expect(truncateText("", 10)).toBe("");
    });

    it("should handle zero maxLength", () => {
      const result = truncateText("Some text", 0);
      expect(result).toBe("...");
    });

    it("should handle very small maxLength", () => {
      const result = truncateText("Some text", 3);
      expect(result).toBe("Som...");
    });

    it("should trim whitespace before adding ellipsis", () => {
      const textWithSpaces = "Text with   ";
      const result = truncateText(textWithSpaces, 8);
      expect(result).toBe("Text wit...");
    });
  });
});
