import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db';
import type { DietaryTag, UserProfile } from '../src/types';

export const SESSION_COOKIE = 'pantryplate_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSession(userId: string): { id: string; expiresAt: number } {
  const id = crypto.randomUUID();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(
    id,
    userId,
    expiresAt
  );
  return { id, expiresAt };
}

export function getUserFromSession(sessionId: string | undefined): UserProfile | null {
  if (!sessionId) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.display_name, u.role, u.saved_dietary_tags, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`
    )
    .get(sessionId) as
    | {
        id: string;
        email: string;
        display_name: string;
        role: 'member' | 'moderator';
        saved_dietary_tags: string;
        expires_at: number;
      }
    | undefined;

  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    savedDietaryTags: JSON.parse(row.saved_dietary_tags) as DietaryTag[],
  };
}

export interface AuthedRequest extends Request {
  user?: UserProfile | null;
}

export function attachUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  const sessionId = req.cookies?.[SESSION_COOKIE] as string | undefined;
  req.user = getUserFromSession(sessionId);
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Please sign in to do that.' });
    return;
  }
  next();
}

export function requireModerator(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'moderator') {
    res.status(403).json({ error: 'Moderator access is required.' });
    return;
  }
  next();
}
