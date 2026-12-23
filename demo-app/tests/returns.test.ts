import { describe, it, expect } from "vitest";
import {
  createReturnRequest,
  evaluateReturnApproval,
  markReturnReceived,
  getReturnReasonLabel
} from "../src/returns.js";
import type { ReturnRequest } from "../src/returns.js";

const makeRequest = (overrides: Partial<ReturnRequest> = {}): ReturnRequest => ({
  id: "ret-1",
  orderId: "order-1",
  reason: "other",
  status: "requested",
  ...overrides
});

describe("createReturnRequest", () => {
  it("creates a request in the requested status", () => {
    const result = createReturnRequest("ret-1", "order-1", "damaged");
    expect(result).toEqual({
      id: "ret-1",
      orderId: "order-1",
      reason: "damaged",
      status: "requested"
    });
  });

  it("accepts every reason value", () => {
    const reasons: ReturnRequest["reason"][] = ["damaged", "wrong_item", "not_satisfied", "other"];
    for (const reason of reasons) {
      expect(createReturnRequest("ret-1", "order-1", reason).reason).toBe(reason);
    }
  });

  it("throws when id is empty", () => {
    expect(() => createReturnRequest("", "order-1", "other")).toThrow(
      "ID and Order ID required for return"
    );
  });

  it("throws when orderId is empty", () => {
    expect(() => createReturnRequest("ret-1", "", "other")).toThrow(
      "ID and Order ID required for return"
    );
  });

  it("throws when both id and orderId are empty", () => {
    expect(() => createReturnRequest("", "", "other")).toThrow(
      "ID and Order ID required for return"
    );
  });
});

describe("evaluateReturnApproval", () => {
  it("throws when days since delivery is negative", () => {
    expect(() => evaluateReturnApproval(makeRequest(), -1)).toThrow(
      "Days since delivery cannot be negative"
    );
  });

  it("approves a damaged item at day 0", () => {
    const result = evaluateReturnApproval(makeRequest({ reason: "damaged" }), 0);
    expect(result.status).toBe("approved");
  });

  it("approves a damaged item at exactly 30 days", () => {
    const result = evaluateReturnApproval(makeRequest({ reason: "damaged" }), 30);
    expect(result.status).toBe("approved");
  });

  it("rejects a damaged item after 30 days", () => {
    const result = evaluateReturnApproval(makeRequest({ reason: "damaged" }), 31);
    expect(result.status).toBe("rejected");
  });

  it("approves a non-damaged item at exactly 14 days", () => {
    const result = evaluateReturnApproval(makeRequest({ reason: "wrong_item" }), 14);
    expect(result.status).toBe("approved");
  });

  it("rejects a non-damaged item at 15 days", () => {
    const result = evaluateReturnApproval(makeRequest({ reason: "wrong_item" }), 15);
    expect(result.status).toBe("rejected");
  });

  it("approves a not_satisfied item within 14 days", () => {
    const result = evaluateReturnApproval(makeRequest({ reason: "not_satisfied" }), 5);
    expect(result.status).toBe("approved");
  });

  it("rejects an other-reason item after 14 days", () => {
    const result = evaluateReturnApproval(makeRequest({ reason: "other" }), 20);
    expect(result.status).toBe("rejected");
  });

  it("does not mutate the original request", () => {
    const request = makeRequest({ reason: "damaged" });
    const result = evaluateReturnApproval(request, 10);
    expect(result).not.toBe(request);
    expect(request.status).toBe("requested");
    expect(result.id).toBe(request.id);
    expect(result.orderId).toBe(request.orderId);
    expect(result.reason).toBe(request.reason);
  });
});

describe("markReturnReceived", () => {
  it("marks an approved return as received", () => {
    const approved = makeRequest({ status: "approved" });
    const result = markReturnReceived(approved);
    expect(result.status).toBe("received");
    expect(result.id).toBe(approved.id);
    expect(result.orderId).toBe(approved.orderId);
    expect(result.reason).toBe(approved.reason);
  });

  it("does not mutate the original request", () => {
    const approved = makeRequest({ status: "approved" });
    const result = markReturnReceived(approved);
    expect(result).not.toBe(approved);
    expect(approved.status).toBe("approved");
  });

  it.each(["requested", "rejected", "received"] as const)(
    "throws when status is %s",
    (status) => {
      expect(() => markReturnReceived(makeRequest({ status }))).toThrow(
        "Can only receive returns that have been approved"
      );
    }
  );
});

describe("getReturnReasonLabel", () => {
  it("returns the label for damaged", () => {
    expect(getReturnReasonLabel("damaged")).toBe("Item Damaged on Arrival");
  });

  it("returns the label for wrong_item", () => {
    expect(getReturnReasonLabel("wrong_item")).toBe("Wrong Item Received");
  });

  it("returns the label for not_satisfied", () => {
    expect(getReturnReasonLabel("not_satisfied")).toBe("Customer Dissatisfied");
  });

  it("returns the label for other", () => {
    expect(getReturnReasonLabel("other")).toBe("Other Reason");
  });

  it("returns Unknown for an unrecognized reason", () => {
    const invalid = "not-a-reason" as unknown as ReturnRequest["reason"];
    expect(getReturnReasonLabel(invalid)).toBe("Unknown");
  });
});
