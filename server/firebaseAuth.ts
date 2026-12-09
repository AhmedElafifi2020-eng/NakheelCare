import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface AuthenticatedFirebaseUser {
  uid: string;
  email?: string;
}

function loadFirebaseProjectId(): string {
  const configPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as { projectId?: unknown };
  const projectId = typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';

  if (!projectId || projectId === 'remixed-project-id') {
    throw new Error('Firebase project is not configured.');
  }
  return projectId;
}

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }
  const projectId = loadFirebaseProjectId();
  return initializeApp({ projectId });
}

export function extractBearerToken(authorizationHeader: unknown): string | null {
  if (typeof authorizationHeader !== 'string') return null;
  const match = authorizationHeader.trim().match(/^Bearer\s+([^\s]+)$/i);
  return match ? match[1] : null;
}

export async function verifyFirebaseIdToken(token: string): Promise<AuthenticatedFirebaseUser> {
  const adminApp = getFirebaseAdminApp();
  const decoded = await getAuth(adminApp).verifyIdToken(token);
  if (!decoded.uid || decoded.email_verified === false) {
    throw new Error('UNVERIFIED_OR_INVALID_USER');
  }
  return {
    uid: decoded.uid,
    email: decoded.email,
  };
}

export async function requireFirebaseAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({
      error: 'Please sign in again to continue.',
    });
    return;
  }

  try {
    const authUser = await verifyFirebaseIdToken(token);
    res.locals.authUser = authUser;
    next();
  } catch (err) {
    console.warn('Rejected invalid Firebase ID token:', err instanceof Error ? err.message : err);
    res.status(401).json({
      error: 'Your session expired. Please sign in again to continue.',
    });
  }
}
