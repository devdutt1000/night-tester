export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }
  const trimmed = email.trim();
  if (trimmed.length > 254) {
    return false;
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(trimmed);
}

export function extractEmailDomain(email: string): string {
  if (!validateEmail(email)) {
    throw new Error('Invalid email address');
  }
  const parts = email.split('@');
  return parts[1].toLowerCase();
}

export function isCorporateEmail(email: string, forbiddenDomains: ReadonlyArray<string>): boolean {
  const domain = extractEmailDomain(email);
  return !forbiddenDomains.includes(domain);
}

export function maskEmailAddress(email: string): string {
  if (!validateEmail(email)) {
    throw new Error('Invalid email for masking');
  }
  const [local, domain] = email.split('@');
  const maskedLocal = local.length > 2 ? local[0] + '***' + local[local.length - 1] : '***';
  return `${maskedLocal}@${domain}`;
}
