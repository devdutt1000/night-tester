import { describe, it, expect } from "vitest";
import {
  checkPasswordStrength,
  validatePasswordMatch,
  isPasswordCommon,
} from "../src/password-strength.js";
import type { PasswordStrengthResult } from "../src/password-strength.js";

const MISSING_LENGTH = "Password must be at least 8 characters long";
const MISSING_UPPER = "Include at least one uppercase letter";
const MISSING_NUMBER = "Include at least one number";
const MISSING_SPECIAL = "Include at least one special character";

describe("password-strength", () => {
  describe("checkPasswordStrength", () => {
    it("returns score 0 and a required message for empty input", () => {
      const result: PasswordStrengthResult = checkPasswordStrength("");
      expect(result).toEqual({
        score: 0,
        isStrong: false,
        feedback: ["Password is required"],
      });
    });

    it("returns the required message for null, undefined and non-string input", () => {
      const inputs = [
        null,
        undefined,
        12345678,
        { length: 10 },
      ] as unknown as string[];
      for (const input of inputs) {
        const result = checkPasswordStrength(input);
        expect(result.score).toBe(0);
        expect(result.isStrong).toBe(false);
        expect(result.feedback).toEqual(["Password is required"]);
      }
    });

    it("awards all four points and no feedback for a fully compliant password", () => {
      const result = checkPasswordStrength("Abcdef1!");
      expect(result.score).toBe(4);
      expect(result.isStrong).toBe(true);
      expect(result.feedback).toEqual([]);
    });

    it("reports every missing requirement for a short lowercase password", () => {
      const result = checkPasswordStrength("abc");
      expect(result.score).toBe(0);
      expect(result.isStrong).toBe(false);
      expect(result.feedback).toEqual([
        MISSING_LENGTH,
        MISSING_UPPER,
        MISSING_NUMBER,
        MISSING_SPECIAL,
      ]);
    });

    it("accepts exactly 8 characters as meeting the length requirement", () => {
      const result = checkPasswordStrength("Abcdef1!");
      expect("Abcdef1!".length).toBe(8);
      expect(result.feedback).not.toContain(MISSING_LENGTH);
    });

    it("rejects 7 characters for length while still scoring the other classes", () => {
      const result = checkPasswordStrength("Abcde1!");
      expect(result.score).toBe(3);
      expect(result.isStrong).toBe(true);
      expect(result.feedback).toEqual([MISSING_LENGTH]);
    });

    it("scores 2 and is not strong when only length and number are present", () => {
      const result = checkPasswordStrength("abcdefgh1");
      expect(result.score).toBe(2);
      expect(result.isStrong).toBe(false);
      expect(result.feedback).toEqual([MISSING_UPPER, MISSING_SPECIAL]);
    });

    it("scores 2 and is not strong when only length and special character are present", () => {
      const result = checkPasswordStrength("abcdefgh!");
      expect(result.score).toBe(2);
      expect(result.isStrong).toBe(false);
      expect(result.feedback).toEqual([MISSING_UPPER, MISSING_NUMBER]);
    });

    it("treats score 3 as strong when only the special character is missing", () => {
      const result = checkPasswordStrength("Abcdefgh1");
      expect(result.score).toBe(3);
      expect(result.isStrong).toBe(true);
      expect(result.feedback).toEqual([MISSING_SPECIAL]);
    });

    it("treats score 3 as strong when only the uppercase letter is missing", () => {
      const result = checkPasswordStrength("abcdefgh1!");
      expect(result.score).toBe(3);
      expect(result.isStrong).toBe(true);
      expect(result.feedback).toEqual([MISSING_UPPER]);
    });

    it("treats score 3 as strong when only the number is missing", () => {
      const result = checkPasswordStrength("Abcdefgh!");
      expect(result.score).toBe(3);
      expect(result.isStrong).toBe(true);
      expect(result.feedback).toEqual([MISSING_NUMBER]);
    });

    it("counts a space as a special character", () => {
      const result = checkPasswordStrength("Abcdefg 1");
      expect(result.score).toBe(4);
      expect(result.feedback).toEqual([]);
    });

    it("counts a non-ASCII letter as a special character", () => {
      const result = checkPasswordStrength("abcdefgh1é");
      expect(result.score).toBe(3);
      expect(result.isStrong).toBe(true);
      expect(result.feedback).toEqual([MISSING_UPPER]);
    });

    it("scores whitespace-only input by its special character only", () => {
      const result = checkPasswordStrength("   ");
      expect(result.score).toBe(1);
      expect(result.isStrong).toBe(false);
      expect(result.feedback).toEqual([
        MISSING_LENGTH,
        MISSING_UPPER,
        MISSING_NUMBER,
      ]);
    });

    it("does not treat uppercase-only input as having a number", () => {
      const result = checkPasswordStrength("ABCDEFGHIJ");
      expect(result.score).toBe(2);
      expect(result.feedback).toEqual([MISSING_NUMBER, MISSING_SPECIAL]);
    });

    it("returns a result whose feedback array is independent per call", () => {
      const first = checkPasswordStrength("abc");
      const second = checkPasswordStrength("abc");
      expect(first.feedback).not.toBe(second.feedback);
      expect(first).toEqual(second);
    });
  });

  describe("validatePasswordMatch", () => {
    it("returns true for identical non-empty passwords", () => {
      expect(validatePasswordMatch("secret1!", "secret1!")).toBe(true);
    });

    it("returns false for different passwords", () => {
      expect(validatePasswordMatch("secret1!", "secret2!")).toBe(false);
    });

    it("is case sensitive", () => {
      expect(validatePasswordMatch("Secret1!", "secret1!")).toBe(false);
    });

    it("does not trim whitespace before comparing", () => {
      expect(validatePasswordMatch("secret1!", "secret1! ")).toBe(false);
    });

    it("returns true for identical whitespace-only passwords", () => {
      expect(validatePasswordMatch("  ", "  ")).toBe(true);
    });

    it("returns false when both inputs are empty", () => {
      expect(validatePasswordMatch("", "")).toBe(false);
    });

    it("returns false when only the first input is empty", () => {
      expect(validatePasswordMatch("", "secret1!")).toBe(false);
    });

    it("returns false when only the second input is empty", () => {
      expect(validatePasswordMatch("secret1!", "")).toBe(false);
    });

    it("returns false for null or undefined inputs", () => {
      expect(
        validatePasswordMatch(null as unknown as string, "secret1!"),
      ).toBe(false);
      expect(
        validatePasswordMatch("secret1!", undefined as unknown as string),
      ).toBe(false);
      expect(
        validatePasswordMatch(
          null as unknown as string,
          null as unknown as string,
        ),
      ).toBe(false);
    });
  });

  describe("isPasswordCommon", () => {
    it("recognises each entry in the common list", () => {
      expect(isPasswordCommon("password123")).toBe(true);
      expect(isPasswordCommon("12345678")).toBe(true);
      expect(isPasswordCommon("qwertyuiop")).toBe(true);
      expect(isPasswordCommon("letmein1")).toBe(true);
    });

    it("matches case-insensitively", () => {
      expect(isPasswordCommon("PASSWORD123")).toBe(true);
      expect(isPasswordCommon("QwertyUIOP")).toBe(true);
      expect(isPasswordCommon("LetMeIn1")).toBe(true);
    });

    it("returns false for passwords not on the list", () => {
      expect(isPasswordCommon("correct-horse-battery")).toBe(false);
      expect(isPasswordCommon("password1234")).toBe(false);
    });

    it("does not trim surrounding whitespace", () => {
      expect(isPasswordCommon(" password123")).toBe(false);
      expect(isPasswordCommon("password123 ")).toBe(false);
    });

    it("returns false for the empty string", () => {
      expect(isPasswordCommon("")).toBe(false);
    });

    it("throws a TypeError for null or undefined input", () => {
      expect(() => isPasswordCommon(null as unknown as string)).toThrow(
        TypeError,
      );
      expect(() => isPasswordCommon(undefined as unknown as string)).toThrow(
        TypeError,
      );
    });

    it("throws a TypeError for non-string input", () => {
      expect(() => isPasswordCommon(12345678 as unknown as string)).toThrow(
        TypeError,
      );
    });
  });
});
