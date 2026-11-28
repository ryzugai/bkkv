import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FilePlus2,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ADVISOR_PRESETS,
  BKKV_LECTURERS,
  CADETS_DB,
  PALAPES_COURSES,
  SIRI_OPTIONS,
  getDefaultBKKVCode,
  getDefaultYear,
} from '../data/cadets';
import type {
  CadetRecord,
  CourseRow,
  FormType,
  PermohonanFormState,
  PermohonanRecord,
  SiriType,
} from '../types/palapes';
import { SignaturePad } from './SignaturePad';

interface CadetPanelProps {
  user: User | null;
  form: PermohonanFormState;
  editingRecordId: string | null;
  mySubmissions: PermohonanRecord[];
  loadingSubmissions: boolean;
  submitting: boolean;
  feedback: { type: 'success' | 'error'; message: string } | null;
  onFormChange: (next: PermohonanFormState) => void;
  onSelectCadet: (cadet: CadetRecord) => void;
  onChangeFormType: (type: FormType) => void;
  onSubmit: () => void;
  onLoadRecord: (rec: PermohonanRecord) => void;
  onDeleteRecord: (rec: PermohonanRecord) => void;
  onResetForm: () => void;
  onPrint: () => void;
  onSignIn: () => void;
}

export const CadetPanel: React.FC<CadetPanelProps> = ({
  user,
  form,
  editingRecordId,
  mySubmissions,
  loadingSubmissions,
  submitting,
  feedback,
  onFormChange,
  onSelectCadet,
  onChangeFormType,
  onSubmit,
  onLoadRecord,
  onDeleteRecord,
  onResetForm,
  onPrint,
  onSignIn,
}) => {
  const [siriFilter, setSiriFilter] = useState<'ALL' | SiriType>('ALL');
  const [cadetSearch, setCadetSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedAdvisorKey, setSelectedAdvisorKey] = useState<string>('CUSTOM');

  const filteredCadets = useMemo(() => {
    const q = cadetSearch.trim().toUpperCase();
    return CADETS_DB.filter((c) => {
      if (siriFilter !== 'ALL' && c.s !== siriFilter) return false;
      if (!q) return true;
      return c.n.includes(q) || c.m.includes(q) || c.f.includes(q) || c.p.includes(q);
    });
  }, [siriFilter, cadetSearch]);

  const isLockedApproved =
    Boolean(editingRecordId) && form.paStatus !== 'MENUNGGU';

  const maxRows = form.formType === 'F1' ? 12 : 6;

  const updateField = <K extends keyof PermohonanFormState>(
    key: K,
    val: PermohonanFormState[K]
  ) => {
    onFormChange({ ...form, [key]: val });
  };

  const updateCourse = (idx: number, patch: Partial<CourseRow>) => {
    const next = form.courses.map((row, i) => (i === idx ? { ...row, ...patch } : row));
    onFormChange({ ...form, courses: next });
  };

  const addCourseRow = () => {
    if (form.courses.length >= maxRows) return;
    onFormChange({
      ...form,
      courses: [
        ...form.courses,
        {
          code: PALAPES_COURSES[0].code,
          section: '01',
          status: form.formType === 'F1' ? 'HW' : 'TAMBAH',
          credit: PALAPES_COURSES[0].credit,
          lecturer: BKKV_LECTURERS[0],
        },
      ],
    });
  };

  const addDropOtherCourseRow = () => {
    if (form.courses.length >= maxRows) return;
    onFormChange({
      ...form,
      courses: [
        ...form.courses,
        {
          code: '',
          section: '01',
          status: 'GUGUR',
          credit: '1',
          lecturer: '',
        },
      ],
    });
  };

  const removeCourseRow = (idx: number) => {
    if (form.courses.length <= 1) return;
    onFormChange({
      ...form,
      courses: form.courses.filter((_, i) => i !== idx),
    });
  };

  const handleAdvisorPreset = (val: string) => {
    setSelectedAdvisorKey(val);
    if (val === 'CUSTOM') return;
    const found = ADVISOR_PRESETS.find((a) => a.staffNo === val);
    if (found) {
      onFormChange({
        ...form,
        paName: found.name,
        paStaffNo: found.staffNo,
        paTelExt: found.telExt,
      });
    }
  };

  const handlePickCadet = (cadet: CadetRecord) => {
    onSelectCadet(cadet);
    setCadetSearch(`${cadet.n} (${cadet.m})`);
    setShowDropdown(false);
  };

  return (
    <div className="space-y-5">
      {/* Main Form Control Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold font-display text-slate-900">
              Pengisian Borang Pegawai Kadet
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingRecordId
                ? isLockedApproved
                  ? 'Rekod telah disahkan oleh PA · Sedia untuk cetakan PDF rasmi'
                  : 'Menyunting permohonan sedia ada (Status: Menunggu PA)'
                : 'Auto-isi 136 Pegawai Kadet Siri 5, 6 & 7'}
            </p>
          </div>
          {editingRecordId && (
            <button
              type="button"
              onClick={() => {
                setCadetSearch('');
                onResetForm();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Borang Baharu
            </button>
          )}
        </div>

        {/* 1. Pilihan Jenis Borang */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            1. Jenis Borang Rasmi UTeM
          </label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              disabled={isLockedApproved}
              onClick={() => onChangeFormType('F1')}
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                form.formType === 'F1'
                  ? 'bg-white text-emerald-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pendaftaran Baharu (PK10/F1)
            </button>
            <button
              type="button"
              disabled={isLockedApproved}
              onClick={() => onChangeFormType('F2')}
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                form.formType === 'F2'
                  ? 'bg-white text-emerald-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pembetulan Slip (PK10/F2)
            </button>
          </div>
        </div>

        {/* 2. Auto-Fill Pintar 136 Kadet */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-semibold text-slate-700">
              2. Carian &amp; Auto-Isi Pegawai Kadet
            </label>
            <span className="text-xs text-slate-500 font-mono-num">
              {filteredCadets.length} / 136 kadet
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
            {SIRI_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isLockedApproved}
                onClick={() => setSiriFilter(opt.value)}
                className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                  siriFilter === opt.value
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.value === 'ALL'
                  ? 'Semua'
                  : opt.value.startsWith('JUNIOR')
                  ? 'Siri 7'
                  : opt.value.startsWith('INTERMEDIATE')
                  ? 'Siri 6'
                  : 'Siri 5'}
              </button>
            ))}
          </div>

          {/* Searchable Cadet Input + Instant Dropdown */}
          <div className="relative">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                disabled={isLockedApproved}
                value={cadetSearch}
                onFocus={() => setShowDropdown(true)}
                onChange={(e) => {
                  setCadetSearch(e.target.value);
                  setShowDropdown(true);
                }}
                placeholder="Taip Nama atau No. Matrik (cth: B132611557)..."
                className="w-full pl-9 pr-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 disabled:bg-slate-50"
              />
            </div>

            {showDropdown && !isLockedApproved && (
              <div className="absolute z-30 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg divide-y divide-slate-100">
                {filteredCadets.length === 0 ? (
                  <div className="p-3 text-xs text-slate-500">
                    Tiada pegawai kadet ditemui untuk carian tersebut.
                  </div>
                ) : (
                  filteredCadets.map((cadet) => (
                    <button
                      key={cadet.m}
                      type="button"
                      onClick={() => handlePickCadet(cadet)}
                      className="w-full text-left px-3 py-2 hover:bg-emerald-50 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {cadet.n}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          {cadet.m} · {cadet.f} · {cadet.p}
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-emerald-800 whitespace-nowrap shrink-0">
                        {getDefaultBKKVCode(cadet.s)}
                      </span>
                    </button>
                  ))
                )}
                <div className="sticky bottom-0 bg-slate-50 px-3 py-1.5 text-right border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowDropdown(false)}
                    className="text-[11px] font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Tutup senarai
                  </button>
                </div>
              </div>
            )}
          </div>

          {form.cadetName && (
            <div className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 truncate">{form.cadetName}</span>
                <span className="font-mono-num font-semibold text-emerald-800 shrink-0">
                  {form.matricNo}
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                {form.siri} · Fakulti {form.faculty} · Program {form.program}
              </div>
            </div>
          )}
        </div>

        {/* 3. Butiran Akademik & Kad Pengenalan */}
        <div className="space-y-3 pt-1 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-700">
            3. Maklumat Pengenalan &amp; Sesi Akademik
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                No. Kad Pengenalan (Baru) *
              </label>
              <input
                type="text"
                disabled={isLockedApproved}
                maxLength={14}
                value={form.icNew}
                onChange={(e) =>
                  updateField('icNew', e.target.value.replace(/[^0-9A-Za-z]/g, '').toUpperCase())
                }
                placeholder="cth: 050412045123"
                className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Tahun / Program
              </label>
              <input
                type="text"
                disabled={isLockedApproved}
                maxLength={40}
                value={form.program}
                onChange={(e) => updateField('program', e.target.value.toUpperCase())}
                placeholder={`cth: ${getDefaultYear(form.siri)} / BMKV`}
                className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Sesi Akademik
              </label>
              <input
                type="text"
                disabled={isLockedApproved}
                maxLength={20}
                value={form.session}
                onChange={(e) => updateField('session', e.target.value.toUpperCase())}
                placeholder={form.formType === 'F1' ? '2026/2027' : '202620271'}
                className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Semester
              </label>
              <input
                type="text"
                disabled={isLockedApproved}
                maxLength={10}
                value={form.semester}
                onChange={(e) => updateField('semester', e.target.value.toUpperCase())}
                placeholder="1"
                className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Tarikh Pelajar
              </label>
              <input
                type="text"
                disabled={isLockedApproved}
                maxLength={20}
                value={form.studentDate}
                onChange={(e) => updateField('studentDate', e.target.value)}
                placeholder="27/11/2026"
                className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
              />
            </div>
          </div>

          {form.formType === 'F2' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Kredit Didaftar Sebelum Ini
                </label>
                <input
                  type="text"
                  disabled={isLockedApproved}
                  maxLength={2}
                  value={form.prevCredit}
                  onChange={(e) =>
                    updateField('prevCredit', e.target.value.replace(/[^0-9]/g, ''))
                  }
                  placeholder="cth: 16"
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Perpindahan Kredit (Jika Ada)
                </label>
                <input
                  type="text"
                  disabled={isLockedApproved}
                  maxLength={4}
                  value={form.transferCredit}
                  onChange={(e) =>
                    updateField('transferCredit', e.target.value.replace(/[^0-9]/g, ''))
                  }
                  placeholder="cth: 0"
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
              </div>
            </div>
          )}
        </div>

        {/* 4. Senarai Kursus & Pensyarah BKKV */}
        <div className="space-y-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700">
              4. Kursus &amp; Pensyarah ({form.courses.length}/{maxRows})
            </label>
            {!isLockedApproved && form.courses.length < maxRows && (
              <div className="flex items-center gap-3">
                {form.formType === 'F2' && (
                  <button
                    type="button"
                    onClick={addDropOtherCourseRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-900 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Gugur Kursus Lain
                  </button>
                )}
                <button
                  type="button"
                  onClick={addCourseRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {form.formType === 'F2' ? 'Tambah PALAPES' : 'Tambah Kursus'}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {form.courses.map((row, idx) => {
              const isF2Drop = form.formType === 'F2' && row.status === 'GUGUR';
              return (
                <div
                  key={idx}
                  className={`p-3 border rounded-lg space-y-2.5 ${
                    isF2Drop
                      ? 'bg-red-50/40 border-red-200/80'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-600 font-mono-num">
                      Kursus #{idx + 1}
                      {form.formType === 'F2' && (
                        <span
                          className={`ml-1.5 font-sans ${
                            isF2Drop ? 'text-red-700' : 'text-emerald-800'
                          }`}
                        >
                          · {isF2Drop ? 'Gugur Kursus' : 'Tambah PALAPES'}
                        </span>
                      )}
                    </span>
                    {!isLockedApproved && form.courses.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCourseRow(idx)}
                        className="text-[11px] text-slate-500 hover:text-red-600 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Buang
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                        {isF2Drop
                          ? 'Kod Kursus Untuk Digugurkan (cth: BKKR1121 / BITP1113)'
                          : 'Kursus PALAPES (Kod Kursus)'}
                      </label>
                      {isF2Drop ? (
                        <input
                          type="text"
                          disabled={isLockedApproved}
                          maxLength={8}
                          value={row.code}
                          onChange={(e) =>
                            updateCourse(idx, {
                              code: e.target.value
                                .toUpperCase()
                                .replace(/[^A-Z0-9]/g, '')
                                .slice(0, 8),
                            })
                          }
                          placeholder="Taip kod kursus 8 aksara (cth: BKKR1121)"
                          className="w-full px-2.5 py-1.5 text-xs font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-red-700 disabled:bg-slate-100"
                        />
                      ) : (
                        <select
                          disabled={isLockedApproved}
                          value={
                            PALAPES_COURSES.some((c) => c.code === row.code)
                              ? row.code
                              : PALAPES_COURSES[0].code
                          }
                          onChange={(e) => {
                            const chosen = PALAPES_COURSES.find(
                              (c) => c.code === e.target.value
                            );
                            updateCourse(idx, {
                              code: e.target.value,
                              credit: chosen?.credit || '1',
                            });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-emerald-700 disabled:bg-slate-100"
                        >
                          {PALAPES_COURSES.map((course) => (
                            <option key={course.code} value={course.code}>
                              {course.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-3">
                        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                          Seksyen
                        </label>
                        <input
                          type="text"
                          disabled={isLockedApproved}
                          maxLength={form.formType === 'F2' ? 2 : 3}
                          value={row.section}
                          onChange={(e) =>
                            updateCourse(idx, { section: e.target.value.toUpperCase() })
                          }
                          placeholder="01"
                          className="w-full px-2.5 py-1.5 text-xs font-mono-num bg-white border border-slate-300 rounded-md focus:outline-none focus:border-emerald-700 disabled:bg-slate-100"
                        />
                      </div>
                      <div className={form.formType === 'F1' ? 'col-span-6' : 'col-span-9'}>
                        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                          {form.formType === 'F1' ? 'Status' : 'Tambah / Gugur'}
                        </label>
                        {form.formType === 'F1' ? (
                          <select
                            disabled={isLockedApproved}
                            value={row.status}
                            onChange={(e) => updateCourse(idx, { status: e.target.value })}
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-emerald-700 disabled:bg-slate-100"
                          >
                            <option value="HW">HW (Hadir Wajib)</option>
                            <option value="">Biasa (Kosong)</option>
                            <option value="UM">UM (Ulangan)</option>
                            <option value="UG">UG (Ulang Gred)</option>
                            <option value="HWUM">HWUM</option>
                            <option value="TM">TM (Tebus)</option>
                          </select>
                        ) : (
                          <select
                            disabled={isLockedApproved}
                            value={row.status === 'GUGUR' ? 'GUGUR' : 'TAMBAH'}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              if (nextStatus === 'GUGUR') {
                                updateCourse(idx, {
                                  status: 'GUGUR',
                                  lecturer:
                                    row.lecturer === BKKV_LECTURERS[0] ? '' : row.lecturer,
                                });
                              } else {
                                updateCourse(idx, {
                                  status: 'TAMBAH',
                                  code: PALAPES_COURSES.some((c) => c.code === row.code)
                                    ? row.code
                                    : PALAPES_COURSES[0].code,
                                  lecturer: BKKV_LECTURERS[0],
                                });
                              }
                            }}
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-emerald-700 disabled:bg-slate-100"
                          >
                            <option value="TAMBAH">TAMBAH — Kursus PALAPES (TMBH)</option>
                            <option value="GUGUR">GUGUR — Kursus Lain / PALAPES (GGR)</option>
                          </select>
                        )}
                      </div>
                      {form.formType === 'F1' && (
                        <div className="col-span-3">
                          <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                            Kredit
                          </label>
                          <input
                            type="text"
                            disabled={isLockedApproved}
                            maxLength={2}
                            value={row.credit}
                            onChange={(e) =>
                              updateCourse(idx, {
                                credit: e.target.value.replace(/[^0-9]/g, ''),
                              })
                            }
                            placeholder="1"
                            className="w-full px-2 py-1.5 text-xs font-mono-num bg-white border border-slate-300 rounded-md focus:outline-none focus:border-emerald-700 disabled:bg-slate-100"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                      {isF2Drop
                        ? 'Nama Pensyarah Kursus Digugurkan (Pilihan)'
                        : 'Nama Pensyarah / Jurulatih BKKV'}
                    </label>
                    {isF2Drop ? (
                      <input
                        type="text"
                        disabled={isLockedApproved}
                        maxLength={150}
                        value={row.lecturer}
                        onChange={(e) =>
                          updateCourse(idx, { lecturer: e.target.value.toUpperCase() })
                        }
                        placeholder="Taip nama pensyarah atau biarkan kosong untuk tandatangan fizikal"
                        className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-red-700 disabled:bg-slate-100"
                      />
                    ) : (
                      <select
                        disabled={isLockedApproved}
                        value={BKKV_LECTURERS[0]}
                        onChange={(e) => updateCourse(idx, { lecturer: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-emerald-700 disabled:bg-slate-100"
                      >
                        <option value={BKKV_LECTURERS[0]}>{BKKV_LECTURERS[0]}</option>
                      </select>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Maklumat Penasihat Akademik (PA) */}
        <div className="space-y-2.5 pt-1 border-t border-slate-100">
          <label className="block text-xs font-semibold text-slate-700">
            5. Maklumat Penasihat Akademik (PA)
          </label>
          <select
            disabled={isLockedApproved}
            value={selectedAdvisorKey}
            onChange={(e) => handleAdvisorPreset(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
          >
            <option value="CUSTOM">-- Pilih Penasihat Akademik atau Isi Manual --</option>
            {ADVISOR_PRESETS.map((pa) => (
              <option key={pa.staffNo} value={pa.staffNo}>
                {pa.name} ({pa.faculty} · Staf {pa.staffNo})
              </option>
            ))}
          </select>

          <input
            type="text"
            disabled={isLockedApproved}
            maxLength={150}
            value={form.paName}
            onChange={(e) => {
              setSelectedAdvisorKey('CUSTOM');
              updateField('paName', e.target.value.toUpperCase());
            }}
            placeholder="Nama Penuh PA (cth: DR. AHMAD FAUZI BIN ABDULLAH)"
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              disabled={isLockedApproved}
              maxLength={20}
              value={form.paStaffNo}
              onChange={(e) => updateField('paStaffNo', e.target.value.toUpperCase())}
              placeholder="No. Pekerja (cth: 01245)"
              className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
            />
            <input
              type="text"
              disabled={isLockedApproved}
              maxLength={20}
              value={form.paTelExt}
              onChange={(e) => updateField('paTelExt', e.target.value)}
              placeholder="Samb. Tel (cth: 8821)"
              className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
            />
          </div>
        </div>

        {/* 6. Tandatangan Digital Pelajar */}
        <div className="pt-1 border-t border-slate-100 space-y-4">
          <SignaturePad
            label="6. Tandatangan Digital Pelajar *"
            value={form.studentSigDataUrl}
            onChange={(sig) => updateField('studentSigDataUrl', sig)}
            disabled={isLockedApproved}
          />

          <div className="space-y-1">
            <SignaturePad
              label="7. Tandatangan Pensyarah BKKV (Lt. Dr. Mohd Guzairy bin Abd Ghani)"
              value={form.lecturerSigDataUrl}
              onChange={(sig) => updateField('lecturerSigDataUrl', sig)}
              disabled={isLockedApproved}
              height={84}
            />
            <p className="text-[11px] text-slate-500">
              Pilihan: Pensyarah boleh menandatangani terus secara digital di sini, atau biarkan kosong untuk ruangan tandatangan fizikal semasa dicetak.
            </p>
          </div>
        </div>

        {/* Status / Feedback */}
        {feedback && (
          <div
            className={`px-3.5 py-2.5 rounded-lg text-xs font-medium flex items-start gap-2 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          {!user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <UserCheck className="w-4 h-4" />
              Log Masuk &amp; Hantar
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting || isLockedApproved}
              onClick={onSubmit}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {editingRecordId ? 'Kemas Kini Permohonan' : 'Hantar Permohonan'}
            </button>
          )}

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Cetak / Simpan PDF
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setCadetSearch('');
            onResetForm();
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Set Semula Borang
        </button>
      </div>

      {/* Sejarah Permohonan Kadet (Firestore Realtime) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold font-display text-slate-900">
            Rekod Permohonan Saya
          </h3>
          <span className="text-xs text-slate-500 font-mono-num">
            {mySubmissions.length} rekod
          </span>
        </div>

        {!user ? (
          <p className="text-xs text-slate-500 leading-relaxed">
            Log masuk menggunakan akaun Google untuk menghantar borang ke Firestore dan menyemak status pengesahan Penasihat Akademik anda.
          </p>
        ) : loadingSubmissions ? (
          <div className="space-y-2">
            <div className="h-11 bg-slate-100 rounded-lg animate-pulse" />
            <div className="h-11 bg-slate-100 rounded-lg animate-pulse" />
          </div>
        ) : mySubmissions.length === 0 ? (
          <p className="text-xs text-slate-500 leading-relaxed">
            Tiada permohonan dihantar lagi. Lengkapkan borang di atas dan klik &ldquo;Hantar Permohonan&rdquo;.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
            {mySubmissions.map((rec) => {
              const active = editingRecordId === rec.id;
              const statusLabel =
                rec.paStatus === 'SETUJU'
                  ? 'Disahkan Setuju'
                  : rec.paStatus === 'TIDAK_SETUJU'
                  ? 'Tidak Setuju'
                  : 'Menunggu PA';
              const statusColor =
                rec.paStatus === 'SETUJU'
                  ? 'text-emerald-700'
                  : rec.paStatus === 'TIDAK_SETUJU'
                  ? 'text-red-700'
                  : 'text-amber-700';

              return (
                <div
                  key={rec.id}
                  onClick={() => onLoadRecord(rec)}
                  className={`p-3 cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                    active ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {rec.cadetName}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                      {rec.matricNo} · {rec.formType === 'F1' ? 'PK10/F1' : 'PK10/F2'} ·{' '}
                      {rec.courses[0]?.code || 'BKKV'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[11px] font-semibold ${statusColor}`}>
                      {statusLabel}
                    </span>
                    {rec.paStatus === 'MENUNGGU' && (
                      <button
                        type="button"
                        title="Padam permohonan menunggu"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRecord(rec);
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
