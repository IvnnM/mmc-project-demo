import { describe, expect, it } from 'vitest';
import {
  authenticate,
  createSession,
  isSessionExpired,
  withRole,
} from '../../src/auth/authService';
import {
  canAccess,
  canWrite,
  DEFAULT_CREDENTIALS,
  getLandingPage,
} from '../../src/auth/roles';

describe('authentication and role rules', () => {
  it('authenticates the default demo credentials only', () => {
    expect(authenticate(DEFAULT_CREDENTIALS.email, DEFAULT_CREDENTIALS.password)).toBe(true);
    expect(authenticate(`  ${DEFAULT_CREDENTIALS.email.toUpperCase()}  `, 'demo')).toBe(true);
    expect(authenticate('wrong@example.com', DEFAULT_CREDENTIALS.password)).toBe(false);
    expect(authenticate(DEFAULT_CREDENTIALS.email, 'wrong')).toBe(false);
  });

  it('creates a persistent session and switches roles without changing expiry', () => {
    const session = createSession('SuperAdmin');

    expect(session.role).toBe('SuperAdmin');
    expect(session.userId).toBe(1);
    expect(isSessionExpired(session)).toBe(false);

    const viewerSession = withRole(session, 'Viewer');
    expect(viewerSession.role).toBe('Viewer');
    expect(viewerSession.loggedInAt).toBe(session.loggedInAt);
    expect(viewerSession.expiresAt).toBe(session.expiresAt);
  });

  it('detects expired sessions', () => {
    const session = createSession('Viewer', new Date('2020-01-01T00:00:00.000Z'));
    expect(isSessionExpired(session, new Date('2031-01-01T00:00:00.000Z').getTime())).toBe(
      true,
    );
  });

  it('enforces write and navigation permissions', () => {
    expect(canWrite('SuperAdmin')).toBe(true);
    expect(canWrite('Viewer')).toBe(false);
    expect(canAccess('Viewer', 'projects')).toBe(true);
    expect(canAccess('Viewer', 'deliveries')).toBe(true);
    expect(canAccess('Viewer', 'scan')).toBe(false);
    expect(canAccess(null, 'projects')).toBe(false);
    expect(getLandingPage('SuperAdmin')).toBe('/projects');
    expect(getLandingPage(null)).toBe('/login');
  });
});
