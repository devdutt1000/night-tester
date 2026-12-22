export function validateBillingEmailAddress(email: string): boolean {
  if (!email || typeof email !== 'string') {
    throw new Error('Email must be a valid string');
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new Error('Invalid email address format');
  }
  return true;
}

export function sanitizeBillingNote(note: string): string {
  if (!note) {
    return '';
  }
  return note.trim().slice(0, 1000);
}

export function formatBillingStatementHeader(companyName: string, statementId: string): string {
  if (!companyName || !statementId) {
    throw new Error('Company name and statement ID required');
  }
  return `Statement ${statementId} issued by ${companyName}`;
}
