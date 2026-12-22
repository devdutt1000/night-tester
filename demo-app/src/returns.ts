import { ID } from './types.js';

export interface ReturnRequest {
  readonly id: ID;
  readonly orderId: ID;
  readonly reason: 'damaged' | 'wrong_item' | 'not_satisfied' | 'other';
  readonly status: 'requested' | 'approved' | 'rejected' | 'received';
}

export function createReturnRequest(id: ID, orderId: ID, reason: ReturnRequest['reason']): ReturnRequest {
  if (!id || !orderId) {
    throw new Error('ID and Order ID required for return');
  }
  return {
    id,
    orderId,
    reason,
    status: 'requested'
  };
}

export function evaluateReturnApproval(request: ReturnRequest, daysSinceDelivery: number): ReturnRequest {
  if (daysSinceDelivery < 0) {
    throw new Error('Days since delivery cannot be negative');
  }

  let newStatus: ReturnRequest['status'] = request.status;

  if (request.reason === 'damaged' && daysSinceDelivery <= 30) {
    newStatus = 'approved';
  } else if (daysSinceDelivery <= 14) {
    newStatus = 'approved';
  } else {
    newStatus = 'rejected';
  }

  return {
    ...request,
    status: newStatus
  };
}

export function markReturnReceived(request: ReturnRequest): ReturnRequest {
  if (request.status !== 'approved') {
    throw new Error('Can only receive returns that have been approved');
  }
  return {
    ...request,
    status: 'received'
  };
}

export function getReturnReasonLabel(reason: ReturnRequest['reason']): string {
  switch (reason) {
    case 'damaged': return 'Item Damaged on Arrival';
    case 'wrong_item': return 'Wrong Item Received';
    case 'not_satisfied': return 'Customer Dissatisfied';
    case 'other': return 'Other Reason';
    default: return 'Unknown';
  }
}
