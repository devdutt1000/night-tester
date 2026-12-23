import { describe, it, expect } from "vitest";
import {
  validateEmail,
  extractEmailDomain,
  isCorporateEmail,
  maskEmailAddress,
} from "../src/email-validation.js";

describe("email-validation", () => {
  describe("validateEmail", () => {
    it("returns false for non-string or empty inputs", () => {
      // @ts-ignore
      expect(validateEmail(null)).toBe(false);
      // @ts-ignore
      expect(validateEmail(undefined)).toBe(false);
      // @ts-ignore
      expect(validateEmail(12345)).toBe(false);
      expect(validateEmail("")).toBe(false);
      expect(validateEmail("   ")).toBe(false);
    });

    it("returns false for emails exceeding 254 characters", () => {
      const longUser = "a".repeat(250);
      const longEmail = `${longUser}@example.com`;
      expect(longEmail.length).toBeGreaterThan(254);
      expect(validateEmail(longEmail)).toBe(false);
    });

    it("returns true for valid email addresses", () => {
      const validEmails = [
        "test@example.com",
        "user.name@domain.co.uk",
        "user+tag@sub.domain.org",
        "123@456.net",
        "a_b-c%d@domain.io",
      ];
      for (const email of validEmails) {
        expect(validateEmail(email)).toBe(true);
      }
    });

    it("trims whitespace from emails before validating", () => {
      expect(validateEmail("  test@example.com  ")).toBe(true);
    });

    it("returns false for invalid email formats", () => {
      const invalidEmails = [
        "plainaddress",
        "@missingusername.com",
        "username@.com",
        "username@domain",
        "username@domain.c",
      ];
      for (const email of invalidEmails) {
        expect(validateEmail(email)).toBe(false);
      }
    });
  });

  describe("extractEmailDomain", () => {
    it("extracts the domain name in lowercase for valid emails", () => {
      expect(extractEmailDomain("user@EXAMPLE.com")).toBe("example.com");
      expect(extractEmailDomain("test@sub.domain.org")).toBe("sub.domain.org");
    });

    it("throws an error for invalid email addresses", () => {
      expect(() => extractEmailDomain("invalid-email")).toThrowError("Invalid email address");
      // @ts-ignore
      expect(() => extractEmailDomain(null)).toThrowError("Invalid email address");
    });
  });

  describe("isCorporateEmail", () => {
    it("returns true if domain is not in forbidden domains", () => {
      const forbidden = ["gmail.com", "yahoo.com", "hotmail.com"];
      expect(isCorporateEmail("user@company.com", forbidden)).toBe(true);
    });

    it("returns false if domain is in forbidden domains", () => {
      const forbidden = ["gmail.com", "yahoo.com"];
      expect(isCorporateEmail("user@gmail.com", forbidden)).toBe(false);
      expect(isCorporateEmail("test@yahoo.com", forbidden)).toBe(false);
    });
  });

  describe("maskEmailAddress", () => {
    it("masks email addresses with local part length > 2 correctly", () => {
      expect(maskEmailAddress("john.doe@example.com")).toBe("j***e@example.com");
      expect(maskEmailAddress("ab@example.com")).toBe("***@example.com");
      expect(maskEmailAddress("a@example.com")).toBe("***@example.com");
      expect(maskEmailAddress("abcd@example.com")).toBe("a***d@example.com");
    });

    it("throws an error for invalid email addresses", () => {
      expect(() => maskEmailAddress("invalid-email")).toThrowError("Invalid email for masking");
      // @ts-ignore
      expect(() => maskEmailAddress(null)).toThrowError("Invalid email for masking");
    });
  });
});
