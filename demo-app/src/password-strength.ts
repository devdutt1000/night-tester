export interface PasswordStrengthResult {
  readonly score: number; // 0 to 4
  readonly isStrong: boolean;
  readonly feedback: ReadonlyArray<string>;
}

export function checkPasswordStrength(password: string): PasswordStrengthResult {
  if (!password || typeof password !== 'string') {
    return { score: 0, isStrong: false, feedback: ['Password is required'] };
  }

  const feedback: string[] = [];
  let score = 0;

  if (password.length >= 8) {
    score += 1;
  } else {
    feedback.push('Password must be at least 8 characters long');
  }

  if (/[A-Z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include at least one uppercase letter');
  }

  if (/[0-9]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include at least one number');
  }

  if (/[^A-Za-z0-9]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include at least one special character');
  }

  return {
    score,
    isStrong: score >= 3,
    feedback
  };
}

export function validatePasswordMatch(p1: string, p2: string): boolean {
  if (!p1 || !p2) return false;
  return p1 === p2;
}

export function isPasswordCommon(password: string): boolean {
  const common = ['password123', '12345678', 'qwertyuiop', 'letmein1'];
  return common.includes(password.toLowerCase());
}
