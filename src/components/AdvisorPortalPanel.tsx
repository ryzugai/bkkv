import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Printer,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { SIRI_OPTIONS } from '../data/cadets';
import type {
  PAStaffProfile,
  PAStatus,
  PermohonanFormState,
  PermohonanRecord,
  SiriType,
} from '../types/palapes';
import { SignaturePad } from './SignaturePad';

interface AdvisorPortalPanelProps {
  user: User | null;
  isAdmin: boolean;
  paProfile: PAStaffProfile | null;
  paAccessLoading: boolean;
  allSubmissions: PermohonanRecord[];
  loadingAll: boolean;
  selectedRecord: PermohonanRecord | null;
  previewForm: PermohonanFormState;
  savingDecision: boolean;
  feedback: { type: 'success' | 'error'; message: string } | null;
  onSignIn: () => void;
  onUnlockPA: (params: {
    accessCode: string;
    displayName: string;
    staffNo: string;
    telExt: string;
  }) => Promise<void>;
  onSelectRecord: (rec: PermohonanRecord) => void;
  onUpdatePreviewPAFields: (patch: Partial<PermohonanFormState>) => void;
  onSaveDecision: () => Promise<void>;
  onPrint: () => void;
}

export const AdvisorPortalPanel: React.FC<AdvisorPortalPanelProps> = ({
  user,
  isAdmin,
  paProfile,
  paAccessLoading,
  allSubmissions,
  loadingAll,
  selectedRecord,
  previewForm,
  savingDecision,
  feedback,
  onSignIn,
  onUnlockPA,
  onSelectRecord,
  onUpdatePreviewPAFields,
  onSaveDecision,
  onPrint,
}) => {
  const [passcode, setPasscode] = useState('');
  const [paNameInput, setPaNameInput] = useState('');
  const [paStaffNoInput, setPaStaffNoInput] = useState('');
  const [paTelExtInput, setPaTelExtInput] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  const [filterSiri, setFilterSiri] = useState<'ALL' | SiriType>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | PAStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const hasPAAccess = Boolean(isAdmin || paProfile);

  const counts = useMemo(() => {
    let pending = 0;
    let agreed = 0;
    let disagreed = 0;
    for (const r of allSubmissions) {
      if (r.paStatus === 'SETUJU') agreed++;
      else if (r.paStatus === 'TIDAK_SETUJU') disagreed++;
      else pending++;
    }
    return { total: allSubmissions.length, pending, agreed, disagreed };
  }, [allSubmissions]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();
    return allSubmissions.filter((rec) => {
      if (filterSiri !== 'ALL' && rec.siri !== filterSiri) return false;
      if (filterStatus !== 'ALL' && rec.paStatus !== filterStatus) return false;
      if (!q) return true;
      return (
        rec.cadetName.toUpperCase().includes(q) ||
        rec.matricNo.toUpperCase().includes(q) ||
        rec.paName.toUpperCase().includes(q) ||
        rec.faculty.toUpperCase().includes(q)
      );
    });
  }, [allSubmissions, filterSiri, filterStatus, searchQuery]);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    if (!passcode.trim()) {
      setUnlockError('Sila masukkan kata laluan penyelaras/PA.');
      return;
    }
    if (!paNameInput.trim()) {
      setUnlockError('Sila masukkan nama penuh Penasihat Akademik.');
      return;
    }
    setUnlocking(true);
    try {
      await onUnlockPA({
        accessCode: passcode.trim(),
        displayName: paNameInput.trim().toUpperCase(),
        staffNo: paStaffNoInput.trim().toUpperCase(),
        telExt: paTelExtInput.trim(),
      });
      setPasscode('');
    } catch (err) {
      setUnlockError(
        err instanceof Error
          ? err.message
          : 'Kata laluan penyelaras/PA tidak sah. Sila cuba lagi.'
      );
    } finally {
      setUnlocking(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-900 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold font-display text-slate-900">
              Portal Penasihat Akademik (PA)
            </h2>
            <p className="text-xs text-slate-500">
              Log masuk akaun Google terlebih dahulu untuk mengakses senarai permohonan kadet.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignIn}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors"
        >
          <UserCheck className="w-4 h-4" />
          Log Masuk Akaun Google
        </button>
      </div>
    );
  }

  if (paAccessLoading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="h-5 w-48 bg-slate-100 rounded animate-pulse" />
        <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
        <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
      </div>
    );
  }

  if (!hasPAAccess) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold font-display text-slate-900">
              Pengesahan Akses Penasihat Akademik / Penyelaras
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Masukkan kata laluan penyelaras/PA (<span className="font-mono-num font-semibold text-slate-700">PALAPES2026</span>) untuk menyemak dan menandatangani permohonan pegawai kadet.
            </p>
          </div>
        </div>

        <form onSubmit={handleUnlockSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kata Laluan Penyelaras / PA *
            </label>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Masukkan kata laluan (cth: PALAPES2026)"
              className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Penuh Penasihat Akademik *
            </label>
            <input
              type="text"
              maxLength={150}
              value={paNameInput}
              onChange={(e) => setPaNameInput(e.target.value.toUpperCase())}
              placeholder="cth: DR. AHMAD FAUZI BIN ABDULLAH"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                No. Pekerja
              </label>
              <input
                type="text"
                maxLength={20}
                value={paStaffNoInput}
                onChange={(e) => setPaStaffNoInput(e.target.value.toUpperCase())}
                placeholder="cth: 01245"
                className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Samb. Tel
              </label>
              <input
                type="text"
                maxLength={20}
                value={paTelExtInput}
                onChange={(e) => setPaTelExtInput(e.target.value)}
                placeholder="cth: 8821"
                className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </div>
          </div>

          {unlockError && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {unlockError}
            </div>
          )}

          <button
            type="submit"
            disabled={unlocking}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors"
          >
            {unlocking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            Aktifkan Portal Penasihat Akademik
          </button>
        </form>
      </div>
    );
  }

  const isTerminalLockedForNonAdmin =
    Boolean(selectedRecord) && selectedRecord!.paStatus !== 'MENUNGGU' && !isAdmin;

  return (
    <div className="space-y-5">
      {/* Senarai Permohonan & Tapisan */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold font-display text-slate-900">
              Semakan &amp; Pengesahan PA
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAdmin
                ? 'Akses Penyelaras Utama (Admin)'
                : `${paProfile?.displayName} · Staf ${paProfile?.staffNo || '-'}`}
            </p>
          </div>
        </div>

        {/* Ringkasan Kuantitatif Ringkas (Tabular Numerals, Tanpa Pill) */}
        <div className="grid grid-cols-4 divide-x divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/70 py-2.5 text-center">
          <div>
            <div className="text-base font-bold font-mono-num text-slate-900">
              {counts.total}
            </div>
            <div className="text-[11px] text-slate-500">Jumlah</div>
          </div>
          <div>
            <div className="text-base font-bold font-mono-num text-amber-700">
              {counts.pending}
            </div>
            <div className="text-[11px] text-slate-500">Menunggu</div>
          </div>
          <div>
            <div className="text-base font-bold font-mono-num text-emerald-700">
              {counts.agreed}
            </div>
            <div className="text-[11px] text-slate-500">Setuju</div>
          </div>
          <div>
            <div className="text-base font-bold font-mono-num text-red-700">
              {counts.disagreed}
            </div>
            <div className="text-[11px] text-slate-500">Tidak</div>
          </div>
        </div>

        {/* Tapisan Siri, Status & Carian Nama PA/Kadet */}
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari Nama Kadet, No. Matrik, Fakulti atau Nama PA..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={filterSiri}
              onChange={(e) => setFilterSiri(e.target.value as 'ALL' | SiriType)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            >
              {SIRI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'ALL' | PAStatus)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            >
              <option value="ALL">Semua Status</option>
              <option value="MENUNGGU">Menunggu Pengesahan</option>
              <option value="SETUJU">Disahkan Setuju</option>
              <option value="TIDAK_SETUJU">Tidak Setuju</option>
            </select>
          </div>
        </div>

        {/* Senarai Permohonan */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          {loadingAll ? (
            <div className="p-3 space-y-2">
              <div className="h-12 bg-slate-100 rounded animate-pulse" />
              <div className="h-12 bg-slate-100 rounded animate-pulse" />
              <div className="h-12 bg-slate-100 rounded animate-pulse" />
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">
              Tiada rekod permohonan sepadan dengan tapisan semasa.
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
              {filteredSubmissions.map((rec) => {
                const isSelected = selectedRecord?.id === rec.id;
                const statusText =
                  rec.paStatus === 'SETUJU'
                    ? 'Setuju'
                    : rec.paStatus === 'TIDAK_SETUJU'
                    ? 'Tidak Setuju'
                    : 'Menunggu';
                const statusColor =
                  rec.paStatus === 'SETUJU'
                    ? 'text-emerald-700'
                    : rec.paStatus === 'TIDAK_SETUJU'
                    ? 'text-red-700'
                    : 'text-amber-700';

                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onSelectRecord(rec)}
                    className={`w-full text-left p-3 transition-colors flex items-start justify-between gap-2 ${
                      isSelected ? 'bg-emerald-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {rec.cadetName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                        {rec.matricNo} · {rec.faculty} ·{' '}
                        {rec.formType === 'F1' ? 'PK10/F1' : 'PK10/F2'} ·{' '}
                        {rec.courses[0]?.code}
                      </div>
                      {rec.paName && (
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          PA: {rec.paName}
                        </div>
                      )}
                    </div>
                    <span className={`text-[11px] font-semibold shrink-0 ${statusColor}`}>
                      {statusText}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Panel Pengesahan & Tandatangan PA */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold font-display text-slate-900">
          Pengesahan &amp; Tandatangan PA
        </h3>

        {!selectedRecord ? (
          <p className="text-xs text-slate-500 leading-relaxed">
            Klik mana-mana nama pegawai kadet di atas untuk memaparkan borang rasmi penuh, menyemak kursus, dan menurunkan tandatangan digital PA.
          </p>
        ) : (
          <div className="space-y-3.5">
            <div className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div className="font-semibold text-slate-900">
                {selectedRecord.cadetName}
              </div>
              <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                {selectedRecord.matricNo} · {selectedRecord.siri} · {selectedRecord.faculty}
              </div>
            </div>

            {isTerminalLockedForNonAdmin && (
              <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                Rekod ini telah muktamad ({selectedRecord.paStatus === 'SETUJU' ? 'Disahkan Setuju' : 'Tidak Setuju'}). Anda masih boleh mencetak PDF rasmi di bawah.
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Keputusan Penasihat Akademik
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  disabled={isTerminalLockedForNonAdmin}
                  onClick={() => onUpdatePreviewPAFields({ paStatus: 'SETUJU' })}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    previewForm.paStatus === 'SETUJU'
                      ? 'bg-emerald-900 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Disahkan Setuju
                </button>
                <button
                  type="button"
                  disabled={isTerminalLockedForNonAdmin}
                  onClick={() => onUpdatePreviewPAFields({ paStatus: 'TIDAK_SETUJU' })}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    previewForm.paStatus === 'TIDAK_SETUJU'
                      ? 'bg-red-700 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Tidak Setuju
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Butiran Penasihat Akademik pada Borang
              </label>
              <input
                type="text"
                disabled={isTerminalLockedForNonAdmin}
                maxLength={150}
                value={previewForm.paName}
                onChange={(e) =>
                  onUpdatePreviewPAFields({ paName: e.target.value.toUpperCase() })
                }
                placeholder="Nama Penuh PA"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  disabled={isTerminalLockedForNonAdmin}
                  maxLength={20}
                  value={previewForm.paStaffNo}
                  onChange={(e) =>
                    onUpdatePreviewPAFields({ paStaffNo: e.target.value.toUpperCase() })
                  }
                  placeholder="No. Pekerja"
                  className="w-full px-2.5 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
                <input
                  type="text"
                  disabled={isTerminalLockedForNonAdmin}
                  maxLength={20}
                  value={previewForm.paTelExt}
                  onChange={(e) =>
                    onUpdatePreviewPAFields({ paTelExt: e.target.value })
                  }
                  placeholder="Samb. Tel"
                  className="w-full px-2.5 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
                <input
                  type="text"
                  disabled={isTerminalLockedForNonAdmin}
                  maxLength={20}
                  value={previewForm.paDate}
                  onChange={(e) =>
                    onUpdatePreviewPAFields({ paDate: e.target.value })
                  }
                  placeholder="Tarikh PA"
                  className="w-full px-2.5 py-2 text-xs font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
              </div>
              <input
                type="text"
                disabled={isTerminalLockedForNonAdmin}
                maxLength={500}
                value={previewForm.paRemarks}
                onChange={(e) =>
                  onUpdatePreviewPAFields({ paRemarks: e.target.value })
                }
                placeholder="Catatan ringkas PA (pilihan)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
              />
            </div>

            <SignaturePad
              label="Tandatangan Pensyarah BKKV — Lt. Dr. Mohd Guzairy bin Abd Ghani (Pilihan)"
              value={previewForm.lecturerSigDataUrl}
              onChange={(sig) => onUpdatePreviewPAFields({ lecturerSigDataUrl: sig })}
              disabled={isTerminalLockedForNonAdmin}
              height={84}
            />

            <SignaturePad
              label="Tandatangan Digital Penasihat Akademik *"
              value={previewForm.paSigDataUrl}
              onChange={(sig) => onUpdatePreviewPAFields({ paSigDataUrl: sig })}
              disabled={isTerminalLockedForNonAdmin}
            />

            {feedback && (
              <div
                className={`px-3 py-2.5 rounded-lg text-xs font-medium flex items-start gap-2 border ${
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

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={savingDecision || isTerminalLockedForNonAdmin}
                onClick={onSaveDecision}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
              >
                {savingDecision ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                Sahkan &amp; Simpan
              </button>
              <button
                type="button"
                onClick={onPrint}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                Cetak PDF Rasmi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
