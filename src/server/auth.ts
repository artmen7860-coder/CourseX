import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { DATA_DIR, db } from './db.ts';
import type { UserRole } from '../lib/courseRules.ts';

function resolveJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  const secretFile = path.join(DATA_DIR, '.jwt_secret');
  try {
    if (fs.existsSync(secretFile)) {
      const saved = fs.readFileSync(secretFile, 'utf8').trim();
      if (saved.length >= 32) return saved;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const JWT_SECRET = resolveJwtSecret();

export const SESSION_COOKIE_NAME = 'coursex_session';

export interface SessionPayload {
  uid: number;
  email: string;
  role: UserRole;
  type: 'session';
}

export interface MediaPayload {
  uid: number;
  lid: number;
  cid: number;
  type: 'media';
}

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  bio: string;
  created_at: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

export function signSessionToken(user: { id: number; email: string; role: UserRole }): string {
  const payload: SessionPayload = {
    uid: user.id,
    email: user.email,
    role: user.role,
    type: 'session',
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export const MEDIA_TOKEN_TTL_SECONDS = 300;

export function signMediaToken(uid: number, lid: number, cid: number): string {
  const payload: MediaPayload & { nonce: string } = {
    uid,
    lid,
    cid,
    type: 'media',
    nonce: crypto.randomBytes(6).toString('hex'),
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: MEDIA_TOKEN_TTL_SECONDS });
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as SessionPayload;
    if (!decoded || decoded.type !== 'session' || !decoded.uid) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function verifyMediaToken(token: string): MediaPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as MediaPayload;
    if (!decoded || decoded.type !== 'media' || !decoded.uid || !decoded.lid || !decoded.cid) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, req: Request, token: string): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    req.hostname === 'localhost' ||
    req.hostname === '127.0.0.1';

  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=604800',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: Response, req: Request): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    req.hostname === 'localhost' ||
    req.hostname === '127.0.0.1';

  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }
  return null;
}

export function verifyCsrfForCookieMutations(req: Request, res: Response): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const hasBearer =
    typeof req.headers.authorization === 'string' &&
    req.headers.authorization.startsWith('Bearer ');
  if (hasBearer) {
    return true;
  }
  const hasCustomHeader = req.headers['x-requested-with'] === 'CourseX';
  if (hasCustomHeader) {
    return true;
  }
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        return true;
      }
    } catch {
      // ignore invalid origin
    }
  }
  res.status(403).json({ error: 'Cross-site request validation failed.' });
  return false;
}

export function loadUserById(userId: number): AuthenticatedUser | null {
  const row = db
    .prepare(
      'SELECT id, name, email, role, phone, bio, created_at FROM users WHERE id = ?',
    )
    .get(userId) as AuthenticatedUser | undefined;
  return row || null;
}

export function attachOptionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  const token = extractTokenFromRequest(req);
  if (token) {
    const decoded = verifySessionToken(token);
    if (decoded) {
      const user = loadUserById(decoded.uid);
      if (user) {
        req.authUser = user;
      }
    }
  }
  next();
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!verifyCsrfForCookieMutations(req, res)) return;
  const token = extractTokenFromRequest(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const decoded = verifySessionToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }
  const user = loadUserById(decoded.uid);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  req.authUser = user;
  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });
}
