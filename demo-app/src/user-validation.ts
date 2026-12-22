import { User, ID } from './types.js';

export function createUser(id: ID, email: string, name: string, role: User['role']): User {
  if (!id || !email || !name) {
    throw new Error('ID, email, and name are required');
  }
  if (!email.includes('@')) {
    throw new Error('Invalid email format for user');
  }
  return {
    id,
    email: email.trim().toLowerCase(),
    name: name.trim(),
    role
  };
}

export function validateUserPermissions(user: User, requiredRole: User['role']): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role === requiredRole) return true;
  if (user.role === 'customer' && requiredRole === 'guest') return true;
  return false;
}

export function sanitizeUserName(name: string): string {
  if (!name || typeof name !== 'string') {
    throw new Error('Name required');
  }
  return name.trim().replace(/[<>]/g, '');
}

export function isUserActiveAdmin(user: User): boolean {
  return user && user.role === 'admin';
}
