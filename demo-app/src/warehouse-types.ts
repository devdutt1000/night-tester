export interface WarehouseItem {
  sku: string;
  quantity: number;
  weightKg: number;
  volumeCubicMeters: number;
  isFragile: boolean;
  zone: string;
}

export interface BinLocation {
  binId: string;
  zone: string;
  aisle: number;
  rack: number;
  shelf: number;
  maxWeightKg: number;
  currentWeightKg: number;
  isAvailable: boolean;
}

export interface PickListItem {
  itemId: string;
  sku: string;
  quantity: number;
  binId: string;
  sequence: number;
}

export interface PackingBox {
  boxId: string;
  name: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  maxWeightKg: number;
  cost: number;
}

export interface CarrierOption {
  carrierId: string;
  name: string;
  maxWeightKg: number;
  serviceLevel: 'standard' | 'express' | 'freight';
  baseRate: number;
}

export interface DeliverySlot {
  slotId: string;
  dateStr: string;
  startTime: string;
  endTime: string;
  maxCapacity: number;
  bookedCount: number;
}
