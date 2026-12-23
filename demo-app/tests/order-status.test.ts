import { describe, it, expect } from "vitest";
import {
  transitionOrderStatus,
  isOrderModifiable,
  isOrderCancellable,
  getStatusDisplayName,
  OrderStatus
} from "../src/order-status.js";

describe("order-status", () => {
  describe("transitionOrderStatus", () => {
    it("pending + pay -> paid", () => {
      expect(transitionOrderStatus("pending", "pay")).toBe("paid");
    });

    it("pending + cancel -> cancelled", () => {
      expect(transitionOrderStatus("pending", "cancel")).toBe("cancelled");
    });

    it("pending rejects ship and deliver", () => {
      expect(() => transitionOrderStatus("pending", "ship")).toThrow(
        "Invalid status transition from 'pending' with action 'ship'"
      );
      expect(() => transitionOrderStatus("pending", "deliver")).toThrow(
        "Invalid status transition from 'pending' with action 'deliver'"
      );
    });

    it("paid + ship -> shipped", () => {
      expect(transitionOrderStatus("paid", "ship")).toBe("shipped");
    });

    it("paid + cancel -> cancelled", () => {
      expect(transitionOrderStatus("paid", "cancel")).toBe("cancelled");
    });

    it("paid rejects pay and deliver", () => {
      expect(() => transitionOrderStatus("paid", "pay")).toThrow(
        "Invalid status transition from 'paid' with action 'pay'"
      );
      expect(() => transitionOrderStatus("paid", "deliver")).toThrow(
        "Invalid status transition from 'paid' with action 'deliver'"
      );
    });

    it("shipped + deliver -> delivered", () => {
      expect(transitionOrderStatus("shipped", "deliver")).toBe("delivered");
    });

    it("shipped rejects pay, ship and cancel", () => {
      expect(() => transitionOrderStatus("shipped", "pay")).toThrow(
        "Invalid status transition from 'shipped' with action 'pay'"
      );
      expect(() => transitionOrderStatus("shipped", "ship")).toThrow(
        "Invalid status transition from 'shipped' with action 'ship'"
      );
      expect(() => transitionOrderStatus("shipped", "cancel")).toThrow(
        "Invalid status transition from 'shipped' with action 'cancel'"
      );
    });

    it("delivered is terminal and rejects every action", () => {
      const actions = ["pay", "ship", "deliver", "cancel"] as const;
      for (const action of actions) {
        expect(() => transitionOrderStatus("delivered", action)).toThrow(
          `Invalid status transition from 'delivered' with action '${action}'`
        );
      }
    });

    it("cancelled is terminal and rejects every action", () => {
      const actions = ["pay", "ship", "deliver", "cancel"] as const;
      for (const action of actions) {
        expect(() => transitionOrderStatus("cancelled", action)).toThrow(
          `Invalid status transition from 'cancelled' with action '${action}'`
        );
      }
    });

    it("throws Unknown status for an unrecognised status value", () => {
      expect(() =>
        transitionOrderStatus("bogus" as OrderStatus, "pay")
      ).toThrow("Unknown status: bogus");
    });

    it("throws an Error instance", () => {
      expect(() => transitionOrderStatus("pending", "ship")).toThrow(Error);
    });
  });

  describe("isOrderModifiable", () => {
    it("is true only for pending", () => {
      expect(isOrderModifiable("pending")).toBe(true);
    });

    it("is false for every other status", () => {
      const others: OrderStatus[] = ["paid", "shipped", "delivered", "cancelled"];
      for (const status of others) {
        expect(isOrderModifiable(status)).toBe(false);
      }
    });

    it("is false for an unknown status", () => {
      expect(isOrderModifiable("bogus" as OrderStatus)).toBe(false);
    });
  });

  describe("isOrderCancellable", () => {
    it("is true for pending and paid", () => {
      expect(isOrderCancellable("pending")).toBe(true);
      expect(isOrderCancellable("paid")).toBe(true);
    });

    it("is false for shipped, delivered and cancelled", () => {
      expect(isOrderCancellable("shipped")).toBe(false);
      expect(isOrderCancellable("delivered")).toBe(false);
      expect(isOrderCancellable("cancelled")).toBe(false);
    });

    it("is false for an unknown status", () => {
      expect(isOrderCancellable("bogus" as OrderStatus)).toBe(false);
    });
  });

  describe("getStatusDisplayName", () => {
    it("returns the display name for each known status", () => {
      expect(getStatusDisplayName("pending")).toBe("Pending Payment");
      expect(getStatusDisplayName("paid")).toBe("Paid & Processing");
      expect(getStatusDisplayName("shipped")).toBe("Out for Delivery");
      expect(getStatusDisplayName("delivered")).toBe("Delivered Successfully");
      expect(getStatusDisplayName("cancelled")).toBe("Cancelled");
    });

    it("returns Unknown for an unrecognised status", () => {
      expect(getStatusDisplayName("bogus" as OrderStatus)).toBe("Unknown");
    });
  });
});
