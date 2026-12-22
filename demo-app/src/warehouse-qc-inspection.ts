import { WarehouseItem } from './warehouse-types.js';

export function validateQCPassed(item: WarehouseItem, inspectionNotes: string): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  if (!inspectionNotes || inspectionNotes.trim() === '') {
    throw new Error('Inspection notes required');
  }
  const notesLower = inspectionNotes.toLowerCase();
  if (notesLower.includes('damaged') || notesLower.includes('defect') || notesLower.includes('rejected')) {
    return false;
  }
  return true;
}

export function calculateQ検査SampleCount(totalBatchQuantity: number): number {
  if (totalBatchQuantity < 0) {
    throw new Error('Batch quantity cannot be negative');
  }
  if (totalBatchQuantity === 0) {
    return 0;
  }
  const sample = Math.ceil(Math.sqrt(totalBatchQuantity));
  return Math.max(1, sample);
}

export function validateQCQualityThreshold(passedCount: number, totalSampleCount: number): boolean {
  if (passedCount < 0 || totalSampleCount < 0) {
    throw new Error('Counts cannot be negative');
  }
  if (passedCount > totalSampleCount) {
    throw new Error('Passed count cannot exceed total sample count');
  }
  if (totalSampleCount === 0) {
    return true;
  }
  const passRate = passedCount / totalSampleCount;
  return passRate >= 0.95; // 95% threshold
}
