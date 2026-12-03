import type { Role, Session } from '../types/entities';
import { DEFAULT_CREDENTIALS } from './roles';

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 3650;

export function authenticate(email: string, password: string): boolean {
  return (
    email.trim().toLowerCase() === DEFAULT_CREDENTIALS.email &&
    password === DEFAULT_CREDENTIALS.password
  );
}

export function createSession(role: Role = 'SuperAdmin', now = new Date()): Session {
  const loggedInAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS).toISOString();

  return {
    userId: 1,
    role,
    loggedInAt,
    expiresAt,
  };
}

export function withRole(session: Session, role: Role): Session {
  return { ...session, role };
}

export function isSessionExpired(session: Session, now = Date.now()): boolean {
  return new Date(session.expiresAt).getTime() <= now;
}
