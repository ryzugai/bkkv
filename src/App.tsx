import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LogOut, Printer, UserCheck } from 'lucide-react';
import {
  ADMIN_EMAIL,
  FIELD_LIMITS,
  OperationType,
  PA_ACCESS_CODE,
  auth,
  computeTotalCredit,
  db,
  generateSafeDocId,
  handleFirestoreError,
  loginWithGoogle,
  logoutUser,
  sanitizeCourses,
  sanitizeMatric,
  sanitizeStr,
} from './firebase';
import {
  BKKV_LECTURERS,
  PALAPES_COURSES,
  getDefaultBKKVCode,
  getDefaultYear,
} from './data/cadets';
import type {
  CadetRecord,
  FormType,
  PAStaffProfile,
  PermohonanFormState,
  PermohonanRecord,
} from './types/palapes';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfficialUTeMForm } from './components/OfficialUTeMForm';
import { CadetPanel } from './components/CadetPanel';
import { AdvisorPortalPanel } from './components/AdvisorPortalPanel';

type ActiveSection = 'kadet' | 'pa' | 'panduan';

function todayMY(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function createInitialForm(formType: FormType = 'F1'): PermohonanFormState {
  return {
    formType,
    cadetName: '',
    matricNo: '',
    siri: 'JUNIOR (SIRI 7)',
    faculty: '',
    program: '',
    icOld: '',
    icNew: '',
    session: formType === 'F1' ? '2026/2027' : '202620271',
    semester: '1',
    prevCredit: '',
    transferCredit: '',
    courses: [
      {
        code: PALAPES_COURSES[0].code,
        section: '01',
        status: formType === 'F1' ? 'HW' : 'TAMBAH',
        credit: PALAPES_COURSES[0].credit,
        lecturer: BKKV_LECTURERS[0],
      },
    ],
    paName: '',
    paStaffNo: '',
    paTelExt: '',
    studentSigDataUrl: '',
    studentDate: todayMY(),
    lecturerSigDataUrl: '',
    paStatus: 'MENUNGGU',
    paSigDataUrl: '',
    paDate: '',
    paRemarks: '',
  };
}

function PalapesWorkspace() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('kadet');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // PA Profile State
  const [paProfile, setPaProfile] = useState<PAStaffProfile | null>(null);
  const [paAccessLoading, setPaAccessLoading] = useState(false);

  // Cadet Form & Editing State
  const [cadetForm, setCadetForm] = useState<PermohonanFormState>(() =>
    createInitialForm('F1')
  );
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [mySubmissions, setMySubmissions] = useState<PermohonanRecord[]>([]);
  const [loadingMy, setLoadingMy] = useState(false);
  const [submittingCadet, setSubmittingCadet] = useState(false);
  const [cadetFeedback, setCadetFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Advisor Portal State
  const [allSubmissions, setAllSubmissions] = useState<PermohonanRecord[]>([]);
  const [loadingAll, setLoadingAll] = useState(false);
  const [selectedPARecord, setSelectedPARecord] = useState<PermohonanRecord | null>(
    null
  );
  const [paPreviewForm, setPaPreviewForm] = useState<PermohonanFormState>(() =>
    createInitialForm('F1')
  );
  const [savingDecision, setSavingDecision] = useState(false);
  const [paFeedback, setPaFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Runtime error trigger for ErrorBoundary
  const [fatalError, setFatalError] = useState<Error | null>(null);
  if (fatalError) {
    throw fatalError;
  }

  // Responsive A4 paper scale for screen preview (exact 1:1 on @media print)
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [paperScale, setPaperScale] = useState(1);

  useEffect(() => {
    const updateScale = () => {
      const container = previewContainerRef.current;
      if (!container) return;
      const available = container.clientWidth - 16;
      const a4Px = 794; // 210mm at 96dpi
      if (available > 0 && available < a4Px) {
        setPaperScale(Math.max(0.42, available / a4Px));
      } else {
        setPaperScale(1);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (previewContainerRef.current) ro.observe(previewContainerRef.current);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [activeSection]);

  const isAdmin = Boolean(
    user?.emailVerified && user?.email?.toLowerCase() === ADMIN_EMAIL
  );
  const hasPAAccess = Boolean(isAdmin || paProfile);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setPaProfile(null);
        setMySubmissions([]);
        setAllSubmissions([]);
        setSelectedPARecord(null);
      }
    });
    return () => unsub();
  }, []);

  // Load PA profile if signed in
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setPaAccessLoading(true);
    const path = `pa_staff/${user.uid}`;
    getDoc(doc(db, 'pa_staff', user.uid))
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          setPaProfile(snap.data() as PAStaffProfile);
        } else {
          setPaProfile(null);
        }
      })
      .catch((err) => {
        if (!active) return;
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      })
      .finally(() => {
        if (active) setPaAccessLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Listen to Cadet's own submissions (strictly filtered by ownerUid; sorted client-side to avoid composite index requirement)
  useEffect(() => {
    if (!authReady || !user) return;
    setLoadingMy(true);
    const path = 'permohonan_palapes';
    const q = query(collection(db, path), where('ownerUid', '==', user.uid));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: PermohonanRecord[] = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PermohonanRecord, 'id'>),
          }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() ?? Date.now();
            const tb = b.createdAt?.toMillis?.() ?? Date.now();
            return tb - ta;
          });
        setMySubmissions(list);
        setLoadingMy(false);
      },
      (err) => {
        setLoadingMy(false);
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    return () => unsub();
  }, [authReady, user]);

  // Listen to ALL submissions ONLY when user has verified PA or Admin access
  useEffect(() => {
    if (!authReady || !user || !hasPAAccess) return;
    setLoadingAll(true);
    const path = 'permohonan_palapes';
    const q = query(collection(db, path));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: PermohonanRecord[] = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PermohonanRecord, 'id'>),
          }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() ?? Date.now();
            const tb = b.createdAt?.toMillis?.() ?? Date.now();
            return tb - ta;
          });
        setAllSubmissions(list);
        setLoadingAll(false);
      },
      (err) => {
        setLoadingAll(false);
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    return () => unsub();
  }, [authReady, user, hasPAAccess]);

  const handleSignIn = async () => {
    setCadetFeedback(null);
    setPaFeedback(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Tetingkap log masuk ditutup sebelum selesai.'
          : 'Gagal log masuk dengan Google. Sila cuba lagi.';
      setCadetFeedback({ type: 'error', message: msg });
      setPaFeedback({ type: 'error', message: msg });
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    setEditingRecordId(null);
    setSelectedPARecord(null);
    setCadetForm(createInitialForm('F1'));
  };

  const handleSelectCadet = (cadet: CadetRecord) => {
    const defaultCode = getDefaultBKKVCode(cadet.s);
    const defaultYear = getDefaultYear(cadet.s);
    const firstPalapesIdx = cadetForm.courses.findIndex((row) => row.status !== 'GUGUR');
    const updatedCourses = cadetForm.courses.map((row, idx) =>
      idx === (firstPalapesIdx >= 0 ? firstPalapesIdx : 0) && row.status !== 'GUGUR'
        ? { ...row, code: defaultCode, lecturer: BKKV_LECTURERS[0] }
        : row
    );
    setCadetForm((prev) => ({
      ...prev,
      cadetName: cadet.n,
      matricNo: cadet.m,
      siri: cadet.s,
      faculty: cadet.f,
      program: `${defaultYear} / ${cadet.p}`,
      courses: updatedCourses,
    }));
    setCadetFeedback(null);
  };

  const handleChangeFormType = (type: FormType) => {
    setCadetForm((prev) => {
      let nextCourses = prev.courses.slice(0, type === 'F1' ? 12 : 6);
      if (type === 'F1') {
        const palapesOnly = nextCourses
          .filter((c) => c.status !== 'GUGUR' && PALAPES_COURSES.some((p) => p.code === c.code))
          .map((c) => ({
            ...c,
            status: c.status === 'TAMBAH' || c.status === 'GUGUR' ? 'HW' : c.status,
            lecturer: BKKV_LECTURERS[0],
          }));
        nextCourses =
          palapesOnly.length > 0
            ? palapesOnly
            : [
                {
                  code: getDefaultBKKVCode(prev.siri),
                  section: '01',
                  status: 'HW',
                  credit: '1',
                  lecturer: BKKV_LECTURERS[0],
                },
              ];
      } else {
        nextCourses = nextCourses.map((c) => ({
          ...c,
          status: c.status === 'GUGUR' ? 'GUGUR' : 'TAMBAH',
        }));
      }

      return {
        ...prev,
        formType: type,
        session:
          type === 'F1'
            ? prev.session === '202620271'
              ? '2026/2027'
              : prev.session
            : prev.session === '2026/2027'
            ? '202620271'
            : prev.session,
        courses: nextCourses,
      };
    });
  };

  const handleSubmitCadet = async () => {
    setCadetFeedback(null);
    if (!user) {
      await handleSignIn();
      return;
    }

    const cleanName = sanitizeStr(cadetForm.cadetName, FIELD_LIMITS.cadetName, true);
    const cleanMatric = sanitizeMatric(cadetForm.matricNo);
    const cleanFaculty = sanitizeStr(cadetForm.faculty, FIELD_LIMITS.faculty, true);
    const cleanProgram = sanitizeStr(cadetForm.program, FIELD_LIMITS.program, true);
    const cleanIcNew = sanitizeStr(cadetForm.icNew, FIELD_LIMITS.icNew, true);
    const cleanCourses = sanitizeCourses(cadetForm.courses);

    if (cleanName.length < 2 || cleanMatric.length < 5) {
      setCadetFeedback({
        type: 'error',
        message: 'Sila pilih nama Pegawai Kadet daripada senarai 136 kadet terlebih dahulu.',
      });
      return;
    }
    if (cleanIcNew.length < 6) {
      setCadetFeedback({
        type: 'error',
        message: 'Sila masukkan No. Kad Pengenalan (Baru) yang sah (sekurang-kurangnya 6 aksara).',
      });
      return;
    }
    if (cleanCourses.length === 0) {
      setCadetFeedback({
        type: 'error',
        message: 'Sila masukkan sekurang-kurangnya satu kod kursus.',
      });
      return;
    }
    if (!cadetForm.studentSigDataUrl) {
      setCadetFeedback({
        type: 'error',
        message: 'Sila turunkan tandatangan digital pelajar pada ruangan kanvas sebelum menghantar.',
      });
      return;
    }

    setSubmittingCadet(true);
    const totalCredit = computeTotalCredit(cleanCourses);
    const baseFields = {
      formType: cadetForm.formType,
      cadetName: cleanName,
      matricNo: cleanMatric,
      siri: cadetForm.siri,
      faculty: cleanFaculty || 'UTEM',
      program: cleanProgram || '1 / UTEM',
      icOld: sanitizeStr(cadetForm.icOld, FIELD_LIMITS.icOld, true),
      icNew: cleanIcNew,
      session: sanitizeStr(cadetForm.session || '2026/2027', FIELD_LIMITS.session, true),
      semester: sanitizeStr(cadetForm.semester || '1', FIELD_LIMITS.semester, true),
      prevCredit: sanitizeStr(cadetForm.prevCredit, FIELD_LIMITS.prevCredit, true),
      transferCredit: sanitizeStr(cadetForm.transferCredit, FIELD_LIMITS.transferCredit, true),
      courses: cleanCourses,
      totalCredit,
      paName: sanitizeStr(cadetForm.paName, FIELD_LIMITS.paName, true),
      paStaffNo: sanitizeStr(cadetForm.paStaffNo, FIELD_LIMITS.paStaffNo, true),
      paTelExt: sanitizeStr(cadetForm.paTelExt, FIELD_LIMITS.paTelExt, false),
      studentSigDataUrl: cadetForm.studentSigDataUrl.slice(0, FIELD_LIMITS.sigDataUrl),
      studentDate: sanitizeStr(cadetForm.studentDate || todayMY(), FIELD_LIMITS.dateStr),
      lecturerSigDataUrl: (cadetForm.lecturerSigDataUrl || '').slice(0, FIELD_LIMITS.sigDataUrl),
    };

    try {
      if (editingRecordId) {
        const path = `permohonan_palapes/${editingRecordId}`;
        try {
          await updateDoc(doc(db, 'permohonan_palapes', editingRecordId), {
            ...baseFields,
            updatedAt: serverTimestamp(),
          });
          setCadetFeedback({
            type: 'success',
            message: `Permohonan ${cleanName} (${cleanMatric}) berjaya dikemas kini dalam Firestore.`,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        const newId = generateSafeDocId(cleanMatric, cadetForm.formType);
        const path = `permohonan_palapes/${newId}`;
        try {
          await setDoc(doc(db, 'permohonan_palapes', newId), {
            ownerUid: user.uid,
            ownerEmail: sanitizeStr(user.email || '', FIELD_LIMITS.ownerEmail),
            ...baseFields,
            paStatus: 'MENUNGGU',
            paSigDataUrl: '',
            paDate: '',
            paReviewedByUid: '',
            paRemarks: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setEditingRecordId(newId);
          setCadetFeedback({
            type: 'success',
            message: `Permohonan ${cleanName} (${cleanMatric}) berjaya dihantar! Penasihat Akademik kini boleh menyemak di Portal PA.`,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan permohonan.';
      setCadetFeedback({
        type: 'error',
        message: msg.includes('Quota exceeded')
          ? 'Kuota harian Firestore telah dicapai. Sila cuba lagi esok.'
          : 'Gagal menyimpan permohonan ke Firestore. Sila semak maklumat dan cuba lagi.',
      });
    } finally {
      setSubmittingCadet(false);
    }
  };

  const handleLoadCadetRecord = (rec: PermohonanRecord) => {
    setEditingRecordId(rec.id);
    setCadetForm({
      formType: rec.formType,
      cadetName: rec.cadetName,
      matricNo: rec.matricNo,
      siri: rec.siri,
      faculty: rec.faculty,
      program: rec.program,
      icOld: rec.icOld,
      icNew: rec.icNew,
      session: rec.session,
      semester: rec.semester,
      prevCredit: rec.prevCredit,
      transferCredit: rec.transferCredit,
      courses: rec.courses,
      paName: rec.paName,
      paStaffNo: rec.paStaffNo,
      paTelExt: rec.paTelExt,
      studentSigDataUrl: rec.studentSigDataUrl,
      studentDate: rec.studentDate,
      lecturerSigDataUrl: rec.lecturerSigDataUrl || '',
      paStatus: rec.paStatus,
      paSigDataUrl: rec.paSigDataUrl,
      paDate: rec.paDate,
      paRemarks: rec.paRemarks,
    });
    setCadetFeedback(null);
  };

  const handleDeleteCadetRecord = async (rec: PermohonanRecord) => {
    const path = `permohonan_palapes/${rec.id}`;
    try {
      await deleteDoc(doc(db, 'permohonan_palapes', rec.id));
      if (editingRecordId === rec.id) {
        setEditingRecordId(null);
        setCadetForm(createInitialForm('F1'));
      }
      setCadetFeedback({
        type: 'success',
        message: `Permohonan ${rec.matricNo} telah dipadam.`,
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleUnlockPA = async (params: {
    accessCode: string;
    displayName: string;
    staffNo: string;
    telExt: string;
  }) => {
    if (!user) throw new Error('Sila log masuk dengan Google terlebih dahulu.');
    if (params.accessCode !== PA_ACCESS_CODE) {
      throw new Error('Kata laluan penyelaras/PA tidak sah. Gunakan PALAPES2026.');
    }
    const path = `pa_staff/${user.uid}`;
    const payload = {
      uid: user.uid,
      email: sanitizeStr(user.email || '', FIELD_LIMITS.ownerEmail),
      displayName: sanitizeStr(params.displayName, FIELD_LIMITS.paName, true),
      staffNo: sanitizeStr(params.staffNo, FIELD_LIMITS.paStaffNo, true),
      telExt: sanitizeStr(params.telExt, FIELD_LIMITS.paTelExt),
      role: 'pa' as const,
      accessCode: params.accessCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'pa_staff', user.uid), payload);
      setPaProfile({
        uid: user.uid,
        email: payload.email,
        displayName: payload.displayName,
        staffNo: payload.staffNo,
        telExt: payload.telExt,
        role: 'pa',
        accessCode: payload.accessCode,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleSelectPARecord = (rec: PermohonanRecord) => {
    setSelectedPARecord(rec);
    setPaFeedback(null);
    setPaPreviewForm({
      formType: rec.formType,
      cadetName: rec.cadetName,
      matricNo: rec.matricNo,
      siri: rec.siri,
      faculty: rec.faculty,
      program: rec.program,
      icOld: rec.icOld,
      icNew: rec.icNew,
      session: rec.session,
      semester: rec.semester,
      prevCredit: rec.prevCredit,
      transferCredit: rec.transferCredit,
      courses: rec.courses,
      paName:
        rec.paName ||
        paProfile?.displayName ||
        (user?.displayName ? user.displayName.toUpperCase() : ''),
      paStaffNo: rec.paStaffNo || paProfile?.staffNo || '',
      paTelExt: rec.paTelExt || paProfile?.telExt || '',
      studentSigDataUrl: rec.studentSigDataUrl,
      studentDate: rec.studentDate,
      lecturerSigDataUrl: rec.lecturerSigDataUrl || '',
      paStatus: rec.paStatus === 'MENUNGGU' ? 'SETUJU' : rec.paStatus,
      paSigDataUrl: rec.paSigDataUrl,
      paDate: rec.paDate || todayMY(),
      paRemarks: rec.paRemarks,
    });
  };

  const handleSavePADecision = async () => {
    if (!user || !selectedPARecord) return;
    setPaFeedback(null);

    if (paPreviewForm.paStatus !== 'SETUJU' && paPreviewForm.paStatus !== 'TIDAK_SETUJU') {
      setPaFeedback({
        type: 'error',
        message: 'Sila pilih keputusan Disahkan Setuju atau Tidak Setuju.',
      });
      return;
    }
    if (!paPreviewForm.paName.trim()) {
      setPaFeedback({
        type: 'error',
        message: 'Sila lengkapkan Nama Penuh Penasihat Akademik.',
      });
      return;
    }
    if (!paPreviewForm.paSigDataUrl) {
      setPaFeedback({
        type: 'error',
        message: 'Sila turunkan tandatangan digital PA sebelum menyimpan pengesahan.',
      });
      return;
    }

    setSavingDecision(true);
    const path = `permohonan_palapes/${selectedPARecord.id}`;
    try {
      await updateDoc(doc(db, 'permohonan_palapes', selectedPARecord.id), {
        paStatus: paPreviewForm.paStatus,
        paSigDataUrl: paPreviewForm.paSigDataUrl.slice(0, FIELD_LIMITS.sigDataUrl),
        paDate: sanitizeStr(paPreviewForm.paDate || todayMY(), FIELD_LIMITS.dateStr),
        paName: sanitizeStr(paPreviewForm.paName, FIELD_LIMITS.paName, true),
        paStaffNo: sanitizeStr(paPreviewForm.paStaffNo, FIELD_LIMITS.paStaffNo, true),
        paTelExt: sanitizeStr(paPreviewForm.paTelExt, FIELD_LIMITS.paTelExt),
        paReviewedByUid: user.uid,
        paRemarks: sanitizeStr(paPreviewForm.paRemarks, FIELD_LIMITS.paRemarks),
        lecturerSigDataUrl: (paPreviewForm.lecturerSigDataUrl || '').slice(
          0,
          FIELD_LIMITS.sigDataUrl
        ),
        updatedAt: serverTimestamp(),
      });
      setSelectedPARecord((prev) =>
        prev
          ? {
              ...prev,
              paStatus: paPreviewForm.paStatus,
              paSigDataUrl: paPreviewForm.paSigDataUrl,
              paDate: paPreviewForm.paDate || todayMY(),
              paName: paPreviewForm.paName,
              paStaffNo: paPreviewForm.paStaffNo,
              paTelExt: paPreviewForm.paTelExt,
              paReviewedByUid: user.uid,
              paRemarks: paPreviewForm.paRemarks,
              lecturerSigDataUrl: paPreviewForm.lecturerSigDataUrl,
            }
          : null
      );
      setPaFeedback({
        type: 'success',
        message: `Pengesahan (${
          paPreviewForm.paStatus === 'SETUJU' ? 'DISAHKAN SETUJU' : 'TIDAK SETUJU'
        }) bagi ${selectedPARecord.cadetName} berjaya disimpan ke Firestore.`,
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        setPaFeedback({
          type: 'error',
          message: 'Gagal menyimpan pengesahan PA. Sila pastikan akaun anda mempunyai akses PA yang sah.',
        });
      }
    } finally {
      setSavingDecision(false);
    }
  };

  const activePreviewForm = activeSection === 'pa' ? paPreviewForm : cadetForm;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* TOP BAR CONTRACT: 3 ZONES (Brand Wordmark — Concise Nav Links — Single Primary Action) */}
      <header className="no-print sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveSection('kadet')}
            className="text-base font-extrabold font-display tracking-tight text-emerald-950 whitespace-nowrap shrink-0"
          >
            PALAPES UTeM
          </button>

          {/* Zone 2: Concise Single-Line Text Navigation */}
          <nav className="flex items-center gap-5 sm:gap-7 text-xs sm:text-sm font-medium overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveSection('kadet')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeSection === 'kadet'
                  ? 'border-emerald-800 text-emerald-950 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Pegawai Kadet
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('pa')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeSection === 'pa'
                  ? 'border-emerald-800 text-emerald-950 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Portal PA
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('panduan')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeSection === 'panduan'
                  ? 'border-emerald-800 text-emerald-950 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Panduan
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={user.email || 'Log Keluar'}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span className="hidden sm:inline max-w-[140px] truncate">
                  {user.displayName || user.email}
                </span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Log Masuk
              </button>
            )}
          </div>
        </div>
      </header>

      {/* PANDUAN VIEW */}
      {activeSection === 'panduan' ? (
        <main className="no-print max-w-4xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold font-display text-slate-900">
              Panduan Sistem Pendaftaran &amp; Pembetulan Kursus PALAPES UTeM
            </h1>
            <p className="text-sm text-slate-600">
              Aliran kerja rasmi bagi 136 Pegawai Kadet (Siri 5, 6 &amp; 7) dan Penasihat Akademik untuk borang UTeM(ISO)PP/PK10/F1 serta UTeM(ISO)PP/PK10/F2.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold font-display text-slate-900">
                01. Tatacara Pegawai Kadet
              </h2>
              <ol className="text-xs text-slate-600 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>Pilih borang rasmi: <strong>PK10/F1</strong> (Pendaftaran Kursus Baharu) atau <strong>PK10/F2</strong> (Pembetulan Slip Pendaftaran).</li>
                <li>Tapis mengikut Siri atau taip Nama / No. Matrik. Maklumat Nama Penuh, No. Matrik berpetak, Fakulti, Tahun/Program, dan Kod Kursus PALAPES akan diisi automatik (Junior: <strong>BKKV1611</strong>, Intermediate: <strong>BKKV1631</strong>, Senior: <strong>BKKV1651</strong>) dan boleh dipilih daripada senarai PALAPES 1 hingga PALAPES 5.</li>
                <li>Lengkapkan No. Kad Pengenalan, semak Pensyarah BKKV (<strong>LT. DR. MOHD GUZAIRY BIN ABD GHANI</strong>) serta maklumat Penasihat Akademik (PA), dan turunkan tandatangan digital pada kanvas.</li>
                <li>Klik <strong>Hantar Permohonan</strong> untuk menyimpan rekod ke Firestore bagi semakan PA, atau klik <strong>Cetak / Simpan PDF</strong> bersaiz A4 rasmi.</li>
              </ol>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold font-display text-slate-900">
                02. Tatacara Penasihat Akademik (PA) &amp; Penyelaras
              </h2>
              <ol className="text-xs text-slate-600 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>Buka tab <strong>Portal PA</strong> dan log masuk menggunakan akaun Google.</li>
                <li>Aktifkan akses penyelaras/PA menggunakan kata laluan <strong className="font-mono-num">PALAPES2026</strong> beserta Nama Penuh, No. Pekerja, dan Samb. Tel.</li>
                <li>Tapis permohonan mengikut Siri (Siri 5 / 6 / 7), Status, atau cari nama kadet / PA.</li>
                <li>Klik rekod kadet untuk memaparkan borang rasmi lengkap, pilih <strong>Disahkan Setuju</strong> atau <strong>Tidak Setuju</strong>, turunkan tandatangan digital PA, dan klik <strong>Sahkan &amp; Simpan</strong>.</li>
              </ol>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold font-display text-slate-900">
              03. Senarai Kursus PALAPES UTeM Yang Ditetapkan
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4 font-semibold">Nama Kursus</th>
                    <th className="py-2 pr-4 font-semibold">Kod Kursus</th>
                    <th className="py-2 pr-4 font-semibold">Kredit</th>
                    <th className="py-2 font-semibold">Pensyarah / Jurulatih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {PALAPES_COURSES.map((course) => (
                    <tr key={course.code}>
                      <td className="py-2.5 pr-4 font-semibold">
                        {course.label.split(' (')[0]}
                      </td>
                      <td className="py-2.5 pr-4 font-mono-num font-bold text-emerald-900">
                        {course.code}
                      </td>
                      <td className="py-2.5 pr-4 font-mono-num">{course.credit}</td>
                      <td className="py-2.5">{BKKV_LECTURERS[0]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveSection('kadet')}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors"
            >
              Buka Borang Pegawai Kadet
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('pa')}
              className="px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Buka Portal PA
            </button>
          </div>
        </main>
      ) : (
        /* MAIN 2-COLUMN WORKSPACE (Left Controls + Right Exact A4 Preview) */
        <main className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 py-5 flex-1">
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg sm:text-xl font-bold font-display text-slate-900">
                Sistem Pendaftaran &amp; Pembetulan Kursus PALAPES UTeM
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {activePreviewForm.formType === 'F1'
                  ? 'UTeM(ISO)PP/PK10/F1 · Borang Pendaftaran Kursus Baharu'
                  : 'UTeM(ISO)PP/PK10/F2 · Borang Pembetulan Slip Pendaftaran Kursus'}
                {' · '}136 Pegawai Kadet (Siri 5, 6 &amp; 7)
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF (A4)
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT PANEL (NO PRINT) */}
            <aside className="no-print lg:col-span-5 xl:col-span-4">
              {activeSection === 'kadet' ? (
                <CadetPanel
                  user={user}
                  form={cadetForm}
                  editingRecordId={editingRecordId}
                  mySubmissions={mySubmissions}
                  loadingSubmissions={loadingMy}
                  submitting={submittingCadet}
                  feedback={cadetFeedback}
                  onFormChange={setCadetForm}
                  onSelectCadet={handleSelectCadet}
                  onChangeFormType={handleChangeFormType}
                  onSubmit={handleSubmitCadet}
                  onLoadRecord={handleLoadCadetRecord}
                  onDeleteRecord={handleDeleteCadetRecord}
                  onResetForm={() => {
                    setEditingRecordId(null);
                    setCadetForm(createInitialForm(cadetForm.formType));
                    setCadetFeedback(null);
                  }}
                  onPrint={handlePrint}
                  onSignIn={handleSignIn}
                />
              ) : (
                <AdvisorPortalPanel
                  user={user}
                  isAdmin={isAdmin}
                  paProfile={paProfile}
                  paAccessLoading={paAccessLoading}
                  allSubmissions={allSubmissions}
                  loadingAll={loadingAll}
                  selectedRecord={selectedPARecord}
                  previewForm={paPreviewForm}
                  savingDecision={savingDecision}
                  feedback={paFeedback}
                  onSignIn={handleSignIn}
                  onUnlockPA={handleUnlockPA}
                  onSelectRecord={handleSelectPARecord}
                  onUpdatePreviewPAFields={(patch) =>
                    setPaPreviewForm((prev) => ({ ...prev, ...patch }))
                  }
                  onSaveDecision={handleSavePADecision}
                  onPrint={handlePrint}
                />
              )}
            </aside>

            {/* RIGHT PANEL: LIVE OFFICIAL A4 UTeM FORM (PRINTED 1:1) */}
            <section
              id="print-shell"
              ref={previewContainerRef}
              className="lg:col-span-7 xl:col-span-8 flex justify-center overflow-x-hidden"
            >
              <div
                id="print-scale-wrapper"
                style={{
                  transform: `scale(${paperScale})`,
                  transformOrigin: 'top center',
                  height: paperScale < 1 ? `${Math.ceil(1123 * paperScale)}px` : 'auto',
                }}
              >
                <OfficialUTeMForm form={activePreviewForm} />
              </div>
            </section>
          </div>
        </main>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PalapesWorkspace />
    </ErrorBoundary>
  );
}
