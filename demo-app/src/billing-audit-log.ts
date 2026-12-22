export function generateAuditLogMessage(
  action: string,
  actorId: string,
  targetId: string
): string {
  if (!action || !actorId || !targetId) {
    throw new Error('Action, actor ID, and target ID required for audit log');
  }
  return `[AUDIT] Action '${action}' performed by '${actorId}' on target '${targetId}'.`;
}

export function validateAuditMetadata(metadata: Record<string, string>): boolean {
  if (!metadata || Object.keys(metadata).length === 0) {
    throw new Error('Audit metadata cannot be empty');
  }
  return true;
}

export function sanitizeAuditReason(reason: string): string {
  if (!reason) {
    return 'No reason provided';
  }
  return reason.trim().slice(0, 250);
}
