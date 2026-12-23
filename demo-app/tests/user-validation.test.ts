import { describe, it, expect } from "vitest";
import {
  createUser,
  validateUserPermissions,
  sanitizeUserName,
  isUserActiveAdmin,
} from "../src/user-validation.js";
import type { User } from "../src/types.js";

const makeUser = (role?: User["role"]): User => ({
  id: "u-1",
  email: "someone@example.com",
  name: "Someone",
  role,
});

describe("createUser", () => {
  it("returns a user with the given id, role and normalized fields", () => {
    const user = createUser("u-1", "  Alice@Example.COM ", "  Alice Smith  ", "admin");
    expect(user).toEqual({
      id: "u-1",
      email: "alice@example.com",
      name: "Alice Smith",
      role: "admin",
    });
  });

  it("passes through a customer and a guest role unchanged", () => {
    expect(createUser("c-1", "c@x.io", "C", "customer").role).toBe("customer");
    expect(createUser("g-1", "g@x.io", "G", "guest").role).toBe("guest");
  });

  it("allows an undefined role", () => {
    const user = createUser("u-2", "u@x.io", "U", undefined);
    expect(user.role).toBeUndefined();
  });

  it("throws when id is empty", () => {
    expect(() => createUser("", "a@x.io", "A", "customer")).toThrow(
      "ID, email, and name are required",
    );
  });

  it("throws when email is empty", () => {
    expect(() => createUser("u-1", "", "A", "customer")).toThrow(
      "ID, email, and name are required",
    );
  });

  it("throws when name is empty", () => {
    expect(() => createUser("u-1", "a@x.io", "", "customer")).toThrow(
      "ID, email, and name are required",
    );
  });

  it("throws when the email has no @ sign", () => {
    expect(() => createUser("u-1", "alice.example.com", "A", "customer")).toThrow(
      "Invalid email format for user",
    );
  });

  it("checks the required fields before the email format", () => {
    expect(() => createUser("u-1", "", "A", "customer")).toThrow(
      "ID, email, and name are required",
    );
  });

  it("accepts a whitespace-only name, storing it trimmed to empty", () => {
    const user = createUser("u-1", "a@x.io", "   ", "customer");
    expect(user.name).toBe("");
  });
});

describe("validateUserPermissions", () => {
  it("returns false when there is no user", () => {
    expect(validateUserPermissions(undefined as unknown as User, "guest")).toBe(false);
    expect(validateUserPermissions(null as unknown as User, "customer")).toBe(false);
  });

  it("always grants an admin, for any required role", () => {
    const admin = makeUser("admin");
    expect(validateUserPermissions(admin, "admin")).toBe(true);
    expect(validateUserPermissions(admin, "customer")).toBe(true);
    expect(validateUserPermissions(admin, "guest")).toBe(true);
  });

  it("grants a role matching the required role exactly", () => {
    expect(validateUserPermissions(makeUser("customer"), "customer")).toBe(true);
    expect(validateUserPermissions(makeUser("guest"), "guest")).toBe(true);
  });

  it("lets a customer access guest-required resources", () => {
    expect(validateUserPermissions(makeUser("customer"), "guest")).toBe(true);
  });

  it("denies a customer when admin is required", () => {
    expect(validateUserPermissions(makeUser("customer"), "admin")).toBe(false);
  });

  it("denies a guest when customer or admin is required", () => {
    expect(validateUserPermissions(makeUser("guest"), "customer")).toBe(false);
    expect(validateUserPermissions(makeUser("guest"), "admin")).toBe(false);
  });

  it("denies a user with no role", () => {
    expect(validateUserPermissions(makeUser(undefined), "customer")).toBe(false);
    expect(validateUserPermissions(makeUser(undefined), "guest")).toBe(false);
  });
});

describe("sanitizeUserName", () => {
  it("trims surrounding whitespace", () => {
    expect(sanitizeUserName("  Bob  ")).toBe("Bob");
  });

  it("removes angle brackets anywhere in the name", () => {
    expect(sanitizeUserName("<Bob>")).toBe("Bob");
    expect(sanitizeUserName("Bo<b>b")).toBe("Bobb");
  });

  it("trims before stripping and keeps other characters", () => {
    expect(sanitizeUserName("  <Ann> O'Neil & Co  ")).toBe("Ann O'Neil & Co");
  });

  it("returns an empty string for a whitespace-only name", () => {
    expect(sanitizeUserName("   ")).toBe("");
  });

  it("throws when the name is empty", () => {
    expect(() => sanitizeUserName("")).toThrow("Name required");
  });

  it("throws when the name is not a string", () => {
    expect(() => sanitizeUserName(42 as unknown as string)).toThrow("Name required");
    expect(() => sanitizeUserName(null as unknown as string)).toThrow("Name required");
  });
});

describe("isUserActiveAdmin", () => {
  it("returns true for an admin", () => {
    expect(isUserActiveAdmin(makeUser("admin"))).toBe(true);
  });

  it("returns false for a customer or guest", () => {
    expect(isUserActiveAdmin(makeUser("customer"))).toBe(false);
    expect(isUserActiveAdmin(makeUser("guest"))).toBe(false);
  });

  it("returns false for a user with no role", () => {
    expect(isUserActiveAdmin(makeUser(undefined))).toBe(false);
  });

  it("returns a falsy value when there is no user", () => {
    expect(isUserActiveAdmin(undefined as unknown as User)).toBeFalsy();
    expect(isUserActiveAdmin(null as unknown as User)).toBeFalsy();
  });
});
