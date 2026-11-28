import type { Timestamp } from 'firebase/firestore';

export type FormType = 'F1' | 'F2';

export type SiriType =
  | 'JUNIOR (SIRI 7)'
  | 'INTERMEDIATE (SIRI 6)'
  | 'SENIOR (SIRI 5)';

export type PAStatus = 'MENUNGGU' | 'SETUJU' | 'TIDAK_SETUJU';

export interface CadetRecord {
  s: SiriType;
  n: string; // Nama Penuh
  m: string; // No. Matrik
  f: string; // Fakulti
  p: string; // Kod Program
}

export interface CourseRow {
  code: string;
  section: string;
  status: string; // F1: HW, UM, UG, HWUM, TM, '' | F2: TAMBAH, GUGUR
  credit: string;
  lecturer: string;
}

export interface PermohonanFormState {
  formType: FormType;
  cadetName: string;
  matricNo: string;
  siri: SiriType;
  faculty: string;
  program: string;
  icOld: string;
  icNew: string;
  session: string;
  semester: string;
  prevCredit: string;
  transferCredit: string;
  courses: CourseRow[];
  paName: string;
  paStaffNo: string;
  paTelExt: string;
  studentSigDataUrl: string;
  studentDate: string;
  lecturerSigDataUrl: string;
  paStatus: PAStatus;
  paSigDataUrl: string;
  paDate: string;
  paRemarks: string;
}

export interface PermohonanRecord extends PermohonanFormState {
  id: string;
  ownerUid: string;
  ownerEmail: string;
  totalCredit: number;
  paReviewedByUid: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PAStaffProfile {
  uid: string;
  email: string;
  displayName: string;
  staffNo: string;
  telExt: string;
  role: 'pa';
  accessCode: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdvisorPreset {
  name: string;
  staffNo: string;
  telExt: string;
  faculty: string;
}
