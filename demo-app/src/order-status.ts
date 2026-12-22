import { Order } from './types.js';

export type OrderStatus = Order['status'];

export function transitionOrderStatus(currentStatus: OrderStatus, action: 'pay' | 'ship' | 'deliver' | 'cancel'): OrderStatus {
  switch (currentStatus) {
    case 'pending':
      if (action === 'pay') return 'paid';
      if (action === 'cancel') return 'cancelled';
      break;
    case 'paid':
      if (action === 'ship') return 'shipped';
      if (action === 'cancel') return 'cancelled';
      break;
    case 'shipped':
      if (action === 'deliver') return 'delivered';
      break;
    case 'delivered':
    case 'cancelled':
      break;
    default:
      throw new Error(`Unknown status: ${currentStatus}`);
  }

  throw new Error(`Invalid status transition from '${currentStatus}' with action '${action}'`);
}

export function isOrderModifiable(status: OrderStatus): boolean {
  return status === 'pending';
}

export function isOrderCancellable(status: OrderStatus): boolean {
  return status === 'pending' || status === 'paid';
}

export function getStatusDisplayName(status: OrderStatus): string {
  switch (status) {
    case 'pending': return 'Pending Payment';
    case 'paid': return 'Paid & Processing';
    case 'shipped': return 'Out for Delivery';
    case 'delivered': return 'Delivered Successfully';
    case 'cancelled': return 'Cancelled';
    default: return 'Unknown';
  }
}
