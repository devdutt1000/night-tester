import { describe, it, expect } from "vitest";
import {
  WarehouseItem,
  BinLocation,
  PickListItem,
  PackingBox,
  CarrierOption,
  DeliverySlot
} from "../src/warehouse-types.js";

describe("warehouse-types", () => {
  it("allows creating valid WarehouseItem objects", () => {
    const item: WarehouseItem = {
      sku: "SKU-100",
      quantity: 12,
      weightKg: 2.5,
      volumeCubicMeters: 0.04,
      isFragile: false,
      zone: "A"
    };
    expect(item.sku).toBe("SKU-100");
    expect(item.quantity).toBe(12);
    expect(item.weightKg).toBe(2.5);
    expect(item.volumeCubicMeters).toBe(0.04);
    expect(item.isFragile).toBe(false);
    expect(item.zone).toBe("A");

    const fragile: WarehouseItem = { ...item, isFragile: true, quantity: 0 };
    expect(fragile.isFragile).toBe(true);
    expect(fragile.quantity).toBe(0);
  });

  it("allows creating valid BinLocation objects", () => {
    const bin: BinLocation = {
      binId: "BIN-A-01-02-03",
      zone: "A",
      aisle: 1,
      rack: 2,
      shelf: 3,
      maxWeightKg: 500,
      currentWeightKg: 120,
      isAvailable: true
    };
    expect(bin.binId).toBe("BIN-A-01-02-03");
    expect(bin.aisle).toBe(1);
    expect(bin.rack).toBe(2);
    expect(bin.shelf).toBe(3);
    expect(bin.maxWeightKg).toBe(500);
    expect(bin.currentWeightKg).toBe(120);
    expect(bin.isAvailable).toBe(true);

    const full: BinLocation = { ...bin, currentWeightKg: 500, isAvailable: false };
    expect(full.currentWeightKg).toBe(full.maxWeightKg);
    expect(full.isAvailable).toBe(false);
  });

  it("allows creating valid PickListItem objects", () => {
    const pick: PickListItem = {
      itemId: "PICK-1",
      sku: "SKU-100",
      quantity: 3,
      binId: "BIN-A-01-02-03",
      sequence: 1
    };
    expect(pick.itemId).toBe("PICK-1");
    expect(pick.sku).toBe("SKU-100");
    expect(pick.quantity).toBe(3);
    expect(pick.binId).toBe("BIN-A-01-02-03");
    expect(pick.sequence).toBe(1);
  });

  it("allows creating valid PackingBox objects", () => {
    const box: PackingBox = {
      boxId: "BOX-S",
      name: "Small Box",
      lengthCm: 30,
      widthCm: 20,
      heightCm: 10,
      maxWeightKg: 15,
      cost: 0.95
    };
    expect(box.boxId).toBe("BOX-S");
    expect(box.name).toBe("Small Box");
    expect(box.lengthCm).toBe(30);
    expect(box.widthCm).toBe(20);
    expect(box.heightCm).toBe(10);
    expect(box.maxWeightKg).toBe(15);
    expect(box.cost).toBe(0.95);
  });

  it("allows creating CarrierOption objects for every service level", () => {
    const levels: CarrierOption["serviceLevel"][] = ["standard", "express", "freight"];
    expect(levels).toEqual(["standard", "express", "freight"]);

    for (const serviceLevel of levels) {
      const carrier: CarrierOption = {
        carrierId: "CAR-1",
        name: "Acme Logistics",
        maxWeightKg: 30,
        serviceLevel,
        baseRate: 9.99
      };
      expect(carrier.serviceLevel).toBe(serviceLevel);
      expect(carrier.carrierId).toBe("CAR-1");
      expect(carrier.name).toBe("Acme Logistics");
      expect(carrier.maxWeightKg).toBe(30);
      expect(carrier.baseRate).toBe(9.99);
    }
  });

  it("rejects an unknown CarrierOption serviceLevel at compile time", () => {
    const invalid: CarrierOption = {
      carrierId: "CAR-2",
      name: "Slow Freight Co",
      maxWeightKg: 1000,
      // @ts-expect-error "overnight" is not a valid serviceLevel
      serviceLevel: "overnight",
      baseRate: 45
    };
    expect(invalid.carrierId).toBe("CAR-2");
  });

  it("allows creating valid DeliverySlot objects", () => {
    const slot: DeliverySlot = {
      slotId: "SLOT-2026-12-24-AM",
      dateStr: "2026-12-24",
      startTime: "08:00",
      endTime: "10:00",
      maxCapacity: 20,
      bookedCount: 0
    };
    expect(slot.slotId).toBe("SLOT-2026-12-24-AM");
    expect(slot.dateStr).toBe("2026-12-24");
    expect(slot.startTime).toBe("08:00");
    expect(slot.endTime).toBe("10:00");
    expect(slot.maxCapacity).toBe(20);
    expect(slot.bookedCount).toBe(0);

    const booked: DeliverySlot = { ...slot, bookedCount: slot.maxCapacity };
    expect(booked.bookedCount).toBe(booked.maxCapacity);
  });
});
