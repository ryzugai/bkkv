import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { CourseRow } from './types/palapes';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAIL = 'ryzugai@gmail.com';
export const PA_ACCESS_CODE = 'PALAPES2026';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function loginWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function logoutUser() {
  return signOut(auth);
}

// Defensive sanitization helpers synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  ownerEmail: 150,
  cadetName: 150,
  matricNo: 15,
  faculty: 20,
  program: 40,
  icOld: 12,
  icNew: 14,
  session: 20,
  semester: 10,
  prevCredit: 4,
  transferCredit: 4,
  paName: 150,
  paStaffNo: 20,
  paTelExt: 20,
  sigDataUrl: 150000,
  dateStr: 20,
  paRemarks: 500,
  courseCode: 12,
  courseSection: 4,
  courseStatus: 12,
  courseCredit: 4,
  courseLecturer: 150,
  maxCourses: 12,
} as const;

export function sanitizeStr(value: string, maxLen: number, upper = false): string {
  const trimmed = (value || '').trim();
  const cased = upper ? trimmed.toUpperCase() : trimmed;
  return cased.slice(0, maxLen);
}

export function sanitizeMatric(value: string): string {
  return (value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, FIELD_LIMITS.matricNo);
}

export function sanitizeCourses(courses: CourseRow[]): CourseRow[] {
  return courses
    .filter((c) => c.code.trim().length > 0)
    .slice(0, FIELD_LIMITS.maxCourses)
    .map((c) => ({
      code: sanitizeStr(c.code.replace(/\s+/g, ''), FIELD_LIMITS.courseCode, true),
      section: sanitizeStr(c.section, FIELD_LIMITS.courseSection, true),
      status: sanitizeStr(c.status, FIELD_LIMITS.courseStatus, true),
      credit: sanitizeStr(c.credit, FIELD_LIMITS.courseCredit, true),
      lecturer: sanitizeStr(c.lecturer, FIELD_LIMITS.courseLecturer, true),
    }));
}

export function computeTotalCredit(courses: CourseRow[]): number {
  const sum = courses.reduce((acc, row) => {
    const val = parseFloat(row.credit);
    return acc + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);
  return Math.min(30, Math.max(0, Math.round(sum * 10) / 10));
}

export function generateSafeDocId(matricNo: string, formType: string): string {
  const cleanMatric = sanitizeMatric(matricNo) || 'KADET';
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${cleanMatric}_${formType}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

testConnection();
