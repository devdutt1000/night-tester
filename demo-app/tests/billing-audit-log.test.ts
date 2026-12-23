import { describe, it, expect } from "vitest";
import {
  generateAuditLogMessage,
  validateAuditMetadata,
  sanitizeAuditReason
} from "../src/billing-audit-log.js";

describe("billing-audit-log", () => {
  describe("generateAuditLogMessage", () => {
    it("generates correct audit log message when valid parameters are provided", () => {
      const msg = generateAuditLogMessage("CREATE", "user_123", "target_456");
      expect(msg).toBe("[AUDIT] Action 'CREATE' performed by 'user_123' on target 'target_456'.");
    });

    it("throws an error when action is missing, empty, or falsy", () => {
      expect(() => generateAuditLogMessage("", "user_123", "target_456")).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
      // @ts-ignore
      expect(() => generateAuditLogMessage(null, "user_123", "target_456")).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
      // @ts-ignore
      expect(() => generateAuditLogMessage(undefined, "user_123", "target_456")).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
    });

    it("throws an error when actorId is missing, empty, or falsy", () => {
      // @ts-ignore
      expect(() => generateAuditLogMessage("CREATE", "", "target_456")).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
      // @ts-ignore
      expect(() => generateAuditLogMessage("CREATE", null, "target_456")).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
      // @ts-ignore
      expect(() => generateAuditLogMessage("CREATE", undefined, "target_456")).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
    });

    it("throws an error when targetId is missing, empty, or falsy", () => {
      // @ts-ignore
      expect(() => generateAuditLogMessage("CREATE", "user_123", "")).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
      // @ts-ignore
      expect(() => generateAuditLogMessage("CREATE", "user_123", null)).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
      // @ts-ignore
      expect(() => generateAuditLogMessage("CREATE", "user_123", undefined)).toThrow(
        "Action, actor ID, and target ID required for audit log"
      );
    });
  });

  describe("validateAuditMetadata", () => {
    it("returns true when non-empty metadata object is provided", () => {
      const metadata: Record<string, string> = { key: "value" };
      expect(validateAuditMetadata(metadata)).toBe(true);
    });

    it("throws an error when metadata is null or undefined", () => {
      // @ts-ignore
      expect(() => validateAuditMetadata(null)).toThrow("Audit metadata cannot be empty");
      // @ts-ignore
      expect(() => validateAuditMetadata(undefined)).toThrow("Audit metadata cannot be empty");
    });

    it("throws an error when metadata object is empty", () => {
      expect(() => validateAuditMetadata({})).toThrow("Audit metadata cannot be empty");
    });
  });

  describe("sanitizeAuditReason", () => {
    it("returns 'No reason provided' when reason is empty, null, or undefined", () => {
      expect(sanitizeAuditReason("")).toBe("No reason provided");
      // @ts-ignore
      expect(sanitizeAuditReason(null)).toBe("No reason provided");
      // @ts-ignore
      expect(sanitizeAuditReason(undefined)).toBe("No reason provided");
    });

    it("trims whitespace from reason string", () => {
      expect(sanitizeAuditReason("   some reason   ")).toBe("some reason");
    });

    it("slices reason to 250 characters max", () => {
      const longReason = "a".repeat(300);
      const sanitized = sanitizeAuditReason(longReason);
      expect(sanitized.length).toBe(250);
      expect(sanitized).toBe("a".repeat(250));
    });

    it("trims and slices correctly when reason is long and has whitespace", () => {
      const longReason = "  " + "b".repeat(300) + "  ";
      const sanitized = sanitizeAuditReason(longReason);
      expect(sanitized.length).toBe(250);
      expect(sanitized).toBe("b".repeat(250));
    });
  });
});
