import { describe, it, expect } from "vitest";
import {
  validateBillingEmailAddress,
  sanitizeBillingNote,
  formatBillingStatementHeader
} from "../src/billing-statement-utils.js";

describe("billing-statement-utils", () => {
  describe("validateBillingEmailAddress", () => {
    it("returns true for valid email addresses", () => {
      expect(validateBillingEmailAddress("test@example.com")).toBe(true);
      expect(validateBillingEmailAddress("user.name+tag@sub.domain.org")).toBe(true);
      expect(validateBillingEmailAddress("a@b.co")).toBe(true);
    });

    it("throws an error when email is falsy or not a string", () => {
      expect(() => validateBillingEmailAddress("" as any)).toThrowError(
        "Email must be a valid string"
      );
      expect(() => validateBillingEmailAddress(null as any)).toThrowError(
        "Email must be a valid string"
      );
      expect(() => validateBillingEmailAddress(undefined as any)).toThrowError(
        "Email must be a valid string"
      );
      expect(() => validateBillingEmailAddress(123 as any)).toThrowError(
        "Email must be a valid string"
      );
    });

    it("throws an error when email format is invalid", () => {
      expect(() => validateBillingEmailAddress("notanemail")).toThrowError(
        "Invalid email address format"
      );
      expect(() => validateBillingEmailAddress("missingatsign.com")).toThrowError(
        "Invalid email address format"
      );
      expect(() => validateBillingEmailAddress("@missinguser.com")).toThrowError(
        "Invalid email address format"
      );
      expect(() => validateBillingEmailAddress("user@.com")).toThrowError(
        "Invalid email address format"
      );
      expect(() => validateBillingEmailAddress("user@domain")).toThrowError(
        "Invalid email address format"
      );
    });
  });

  describe("sanitizeBillingNote", () => {
    it("returns empty string for falsy or empty inputs", () => {
      expect(sanitizeBillingNote("")).toBe("");
      expect(sanitizeBillingNote(null as any)).toBe("");
      expect(sanitizeBillingNote(undefined as any)).toBe("");
    });

    it("trims whitespace from notes", () => {
      expect(sanitizeBillingNote("   hello world   ")).toBe("hello world");
      expect(sanitizeBillingNote("\n\t important note \t\n")).toBe("important note");
    });

    it("truncates notes longer than 1000 characters", () => {
      const shortNote = "abc".repeat(10); // 30 chars
      expect(sanitizeBillingNote(shortNote)).toBe(shortNote);

      const longNote = "a".repeat(1200);
      const sanitized = sanitizeBillingNote(longNote);
      expect(sanitized.length).toBe(1000);
      expect(sanitized).toBe("a".repeat(1000));
    });
  });

  describe("formatBillingStatementHeader", () => {
    it("formats the statement header correctly", () => {
      expect(formatBillingStatementHeader("Acme Corp", "INV-001")).toBe(
        "Statement INV-001 issued by Acme Corp"
      );
      expect(formatBillingStatementHeader("TechInc", "S-9999")).toBe(
        "Statement S-9999 issued by TechInc"
      );
    });

    it("throws an error when company name or statement ID is missing or falsy", () => {
      expect(() => formatBillingStatementHeader("", "INV-001")).toThrowError(
        "Company name and statement ID required"
      );
      expect(() => formatBillingStatementHeader("Acme Corp", "")).toThrowError(
        "Company name and statement ID required"
      );
      expect(() => formatBillingStatementHeader("", "")).toThrowError(
        "Company name and statement ID required"
      );
      expect(() => formatBillingStatementHeader(null as any, "INV-001")).toThrowError(
        "Company name and statement ID required"
      );
      expect(() => formatBillingStatementHeader("Acme Corp", undefined as any)).toThrowError(
        "Company name and statement ID required"
      );
    });
  });
});
