import React from 'react';
import type { CourseRow, PermohonanFormState } from '../types/palapes';
import { computeTotalCredit } from '../firebase';
import { DEFAULT_LECTURER } from '../data/cadets';

interface OfficialUTeMFormProps {
  form: PermohonanFormState;
}

const F1_TEMPLATE_URL = '/assets/aistudio/2._BORANG_PENDAFTARAN_KURSUS_baharu_e92684d8.jpg';
const F2_TEMPLATE_URL = '/assets/aistudio/1._BORANG_PEMBETULAN_SLIP_PENDAFTARAN_9b9c517e.jpg';

// Exact measured row top% and height% on F1 (1654x2339)
const F1_ROW_TOPS = [
  44.59, 46.56, 48.61, 50.58, 52.59, 54.6, 56.56, 58.61, 60.58, 62.59, 64.6, 66.61,
];
const F1_ROW_HEIGHT = 2.01;

// Exact measured row box top% and lecturer signature line y% on F2 (1654x2340)
const F2_ROWS_GEOM = [
  { boxTop: 46.28, boxHeight: 1.67, sigLineY: 47.31 },
  { boxTop: 49.02, boxHeight: 1.66, sigLineY: 50.04 },
  { boxTop: 51.75, boxHeight: 1.67, sigLineY: 52.78 },
  { boxTop: 54.49, boxHeight: 1.62, sigLineY: 55.51 },
  { boxTop: 57.22, boxHeight: 1.63, sigLineY: 58.21 },
  { boxTop: 59.96, boxHeight: 1.62, sigLineY: 60.94 },
];

function splitChars(value: string, count: number, rightAlign = false): string[] {
  const clean = (value || '').toUpperCase().replace(/[^A-Z0-9/\-]/g, '');
  if (!clean) return Array.from({ length: count }, () => '');
  if (rightAlign) {
    const padded = clean.padStart(count, ' ').slice(-count);
    return Array.from(padded, (c) => (c === ' ' ? '' : c));
  }
  return Array.from({ length: count }, (_, i) => clean[i] || '');
}

function formatF2AddDropCode(status: string): string {
  const s = (status || '').toUpperCase().trim();
  if (s === 'TAMBAH' || s === '+' || s === 'ADD') return 'TMBH';
  if (s === 'GUGUR' || s === '-' || s === 'DROP') return 'GGR';
  return s.slice(0, 4);
}

function formatF2Session(session: string, semester: string): string {
  const raw = (session || '').toUpperCase().trim();
  const compact = raw.replace(/[^A-Z0-9/\-]/g, '');
  if (compact.length <= 6) {
    return compact;
  }
  // Convert e.g. "2026/2027" + sem "1" or "202620271" -> "26/271" (6 chars matching official 6 boxes)
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length >= 8) {
    const y1 = digits.slice(2, 4);
    const y2 = digits.slice(6, 8);
    const sem = (digits[8] || semester || '1').slice(0, 1);
    return `${y1}/${y2}${sem}`;
  }
  return compact.slice(0, 6);
}

interface BoxGridOverlayProps {
  left: number;
  top: number;
  width: number;
  height: number;
  count: number;
  value: string;
  rightAlign?: boolean;
  fontSize?: string;
}

const BoxGridOverlay: React.FC<BoxGridOverlayProps> = ({
  left,
  top,
  width,
  height,
  count,
  value,
  rightAlign = false,
  fontSize = '12px',
}) => {
  const chars = splitChars(value, count, rightAlign);
  return (
    <div
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: `${width}%`,
        height: `${height}%`,
        gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
      }}
      className="absolute grid items-center text-center font-bold text-black leading-none"
    >
      {chars.map((ch, i) => (
        <span
          key={i}
          style={{ fontSize }}
          className="flex items-center justify-center h-full"
        >
          {ch}
        </span>
      ))}
    </div>
  );
};

export const OfficialUTeMForm: React.FC<OfficialUTeMFormProps> = ({ form }) => {
  const isF1 = form.formType === 'F1';
  const totalCredit = computeTotalCredit(form.courses);
  const totalCreditStr = totalCredit > 0 ? String(totalCredit) : '';
  const isAgreed = form.paStatus === 'SETUJU';
  const isDisagreed = form.paStatus === 'TIDAK_SETUJU';

  const f1Rows: CourseRow[] = Array.from({ length: 12 }, (_, i) => {
    return (
      form.courses[i] || {
        code: '',
        section: '',
        status: '',
        credit: '',
        lecturer: '',
      }
    );
  });

  const f2Rows: CourseRow[] = Array.from({ length: 6 }, (_, i) => {
    return (
      form.courses[i] || {
        code: '',
        section: '',
        status: '',
        credit: '',
        lecturer: '',
      }
    );
  });

  return (
    <div
      id="print-area"
      className="utem-form-paper relative shadow-sm border border-slate-300 select-none overflow-hidden bg-white"
    >
      {/* BORANG ASAL RASMI UTeM SEBAGAI LATAR BELAKANG PENUH A4 */}
      <img
        src={isF1 ? F1_TEMPLATE_URL : F2_TEMPLATE_URL}
        alt={
          isF1
            ? 'Borang Rasmi Pendaftaran Kursus UTeM(ISO)PP/PK10/F1'
            : 'Borang Rasmi Pembetulan Slip Pendaftaran Kursus UTeM(ISO)PP/PK10/F2'
        }
        referrerPolicy="no-referrer"
        className="w-full h-full block object-fill pointer-events-none"
      />

      {/* LAPISAN DATA & TANDATANGAN (KOORDINAT TEPAT MENGIKUT PETAK BORANG ASAL) */}
      {isF1 ? (
        <div className="absolute inset-0 pointer-events-none">
          {/* Nama Pelajar */}
          <div
            style={{ left: '24.2%', top: '17.35%', width: '67.2%', height: '1.55%' }}
            className="absolute flex items-end font-bold text-[11.5px] tracking-[0.2px] text-black uppercase truncate"
          >
            {form.cadetName}
          </div>

          {/* No. Kad Pengenalan (Lama) - 9 petak */}
          <BoxGridOverlay
            left={23.76}
            top={23.17}
            width={20.56}
            height={2.05}
            count={9}
            value={form.icOld}
          />

          {/* No. Kad Pengenalan (Baru) - 13 petak */}
          <BoxGridOverlay
            left={23.88}
            top={26.89}
            width={29.51}
            height={2.05}
            count={13}
            value={form.icNew}
          />

          {/* No. Kad Matrik - 11 petak */}
          <BoxGridOverlay
            left={23.76}
            top={30.1}
            width={24.97}
            height={2.01}
            count={11}
            value={form.matricNo}
          />

          {/* Tahun / Program */}
          <div
            style={{ left: '74.2%', top: '22.65%', width: '16.6%', height: '1.45%' }}
            className="absolute flex items-end font-bold text-[11px] text-black uppercase truncate"
          >
            {form.program}
          </div>

          {/* Sesi */}
          <div
            style={{ left: '63.1%', top: '26.15%', width: '8.5%', height: '1.4%' }}
            className="absolute flex items-end font-bold text-[10.5px] text-black uppercase truncate"
          >
            {form.session}
          </div>

          {/* Semester */}
          <div
            style={{ left: '80.4%', top: '26.15%', width: '10.2%', height: '1.4%' }}
            className="absolute flex items-end font-bold text-[10.5px] text-black uppercase truncate"
          >
            {form.semester}
          </div>

          {/* Jumlah Perpindahan Kredit - 3 petak */}
          <BoxGridOverlay
            left={77.51}
            top={29.76}
            width={6.83}
            height={2.05}
            count={3}
            value={form.transferCredit}
            rightAlign
          />

          {/* Fakulti */}
          <div
            style={{ left: '24.2%', top: '32.85%', width: '67.5%', height: '1.5%' }}
            className="absolute flex items-end font-bold text-[11px] text-black uppercase truncate"
          >
            {form.faculty}
          </div>

          {/* 12 Baris Jadual Kursus F1 */}
          {f1Rows.map((row, idx) => {
            const hasCourse = Boolean(row.code.trim());
            if (!hasCourse) return null;
            const top = F1_ROW_TOPS[idx];
            return (
              <React.Fragment key={idx}>
                {/* KOD KURSUS (8 petak) */}
                <BoxGridOverlay
                  left={9.92}
                  top={top}
                  width={26.78}
                  height={F1_ROW_HEIGHT}
                  count={8}
                  value={row.code.replace(/\s+/g, '')}
                  fontSize="11px"
                />
                {/* SEKSYEN (3 petak) */}
                <BoxGridOverlay
                  left={36.7}
                  top={top}
                  width={9.97}
                  height={F1_ROW_HEIGHT}
                  count={3}
                  value={row.section}
                  rightAlign
                  fontSize="11px"
                />
                {/* STATUS (4 petak) */}
                <BoxGridOverlay
                  left={46.67}
                  top={top}
                  width={13.43}
                  height={F1_ROW_HEIGHT}
                  count={4}
                  value={row.status}
                  fontSize="10.5px"
                />
                {/* KREDIT (3 petak) */}
                <BoxGridOverlay
                  left={60.1}
                  top={top}
                  width={9.91}
                  height={F1_ROW_HEIGHT}
                  count={3}
                  value={row.credit}
                  rightAlign
                  fontSize="11px"
                />
                {/* TANDATANGAN & NAMA PENSYARAH */}
                <div
                  style={{
                    left: '70.25%',
                    top: `${top}%`,
                    width: '21.9%',
                    height: `${F1_ROW_HEIGHT}%`,
                  }}
                  className="absolute flex flex-col justify-end px-1 overflow-visible"
                >
                  {form.lecturerSigDataUrl && (
                    <img
                      src={form.lecturerSigDataUrl}
                      alt="Tandatangan Pensyarah BKKV"
                      className="absolute left-1/2 -translate-x-1/2 bottom-[7px] max-h-[20px] max-w-[130px] object-contain"
                    />
                  )}
                  <div className="text-[6.8px] font-bold text-black uppercase leading-none truncate text-center pb-[1.5px]">
                    {row.lecturer}
                  </div>
                </div>
              </React.Fragment>
            );
          })}

          {/* JUMLAH KREDIT (baris ke-13, 3 petak kredit) */}
          {totalCreditStr && (
            <BoxGridOverlay
              left={60.1}
              top={68.62}
              width={9.91}
              height={2.01}
              count={3}
              value={totalCreditStr}
              rightAlign
              fontSize="11.5px"
            />
          )}

          {/* Tandatangan Digital Pelajar */}
          {form.studentSigDataUrl && (
            <div
              style={{ left: '9.5%', top: '72.9%', width: '28.5%', height: '3.4%' }}
              className="absolute flex items-end justify-center"
            >
              <img
                src={form.studentSigDataUrl}
                alt="Tandatangan Digital Pelajar"
                className="max-h-full max-w-full object-contain"
              />
            </div>
          )}

          {/* Tarikh Pelajar */}
          <div
            style={{ left: '15.2%', top: '81.75%', width: '21.5%', height: '1.4%' }}
            className="absolute flex items-end font-bold text-[10.5px] text-black"
          >
            {form.studentDate}
          </div>

          {/* Garisan Potong Disahkan Setuju / Tidak Setuju */}
          {isAgreed && (
            <>
              <div
                style={{ left: '75.3%', top: '71.95%', width: '7.6%' }}
                className="absolute h-[1.6px] bg-black"
              />
              <div
                style={{ left: '74.3%', top: '73.12%', width: '5.5%' }}
                className="absolute h-[1.3px] bg-black"
              />
            </>
          )}
          {isDisagreed && (
            <>
              <div
                style={{ left: '70.2%', top: '71.95%', width: '4.3%' }}
                className="absolute h-[1.6px] bg-black"
              />
              <div
                style={{ left: '69.7%', top: '73.12%', width: '3.9%' }}
                className="absolute h-[1.3px] bg-black"
              />
            </>
          )}

          {/* Tandatangan Digital PA */}
          {form.paSigDataUrl && (
            <div
              style={{ left: '63.5%', top: '73.0%', width: '26.0%', height: '3.3%' }}
              className="absolute flex items-end justify-center"
            >
              <img
                src={form.paSigDataUrl}
                alt="Tandatangan Digital Penasihat Akademik"
                className="max-h-full max-w-full object-contain"
              />
            </div>
          )}

          {/* Butiran PA (Nama Penuh, No. Pekerja, Samb. Tel, Tarikh) */}
          <div
            style={{ left: '78.2%', top: '78.55%', width: '14.5%', height: '1.25%' }}
            className="absolute flex items-end font-bold text-[7.4px] text-black uppercase truncate"
          >
            {form.paName}
          </div>
          <div
            style={{ left: '78.2%', top: '79.68%', width: '13.5%', height: '1.25%' }}
            className="absolute flex items-end font-bold text-[9px] text-black uppercase truncate"
          >
            {form.paStaffNo}
          </div>
          <div
            style={{ left: '78.2%', top: '80.75%', width: '13.5%', height: '1.25%' }}
            className="absolute flex items-end font-bold text-[9px] text-black truncate"
          >
            {form.paTelExt}
          </div>
          <div
            style={{ left: '78.2%', top: '81.86%', width: '13.5%', height: '1.25%' }}
            className="absolute flex items-end font-bold text-[9px] text-black truncate"
          >
            {form.paDate}
          </div>
        </div>
      ) : (
        /* BORANG F2: BORANG PEMBETULAN SLIP PENDAFTARAN KURSUS (PK10/F2) */
        <div className="absolute inset-0 pointer-events-none">
          {/* Nama Pelajar */}
          <div
            style={{ left: '26.4%', top: '17.3%', width: '63.4%', height: '1.5%' }}
            className="absolute flex items-end font-bold text-[11.5px] tracking-[0.2px] text-black uppercase truncate"
          >
            {form.cadetName}
          </div>

          {/* No. Kad Pengenalan (Lama) - 9 petak */}
          <BoxGridOverlay
            left={26.42}
            top={23.76}
            width={20.38}
            height={2.05}
            count={9}
            value={form.icOld}
          />

          {/* No. Kad Pengenalan (Baru) - 13 petak */}
          <BoxGridOverlay
            left={26.24}
            top={27.86}
            width={29.44}
            height={2.05}
            count={13}
            value={form.icNew}
          />

          {/* Tahun / Program */}
          <div
            style={{ left: '74.2%', top: '23.3%', width: '16.5%', height: '1.45%' }}
            className="absolute flex items-end font-bold text-[11px] text-black uppercase truncate"
          >
            {form.program}
          </div>

          {/* Sesi / Semester - 6 petak rasmi */}
          <BoxGridOverlay
            left={77.45}
            top={27.69}
            width={13.66}
            height={1.71}
            count={6}
            value={formatF2Session(form.session, form.semester)}
            fontSize="11px"
          />

          {/* No. Kad Matrik - 11 petak */}
          <BoxGridOverlay
            left={26.12}
            top={30.9}
            width={24.97}
            height={1.66}
            count={11}
            value={form.matricNo}
            fontSize="11px"
          />

          {/* Fakulti */}
          <div
            style={{ left: '26.4%', top: '33.75%', width: '64.0%', height: '1.5%' }}
            className="absolute flex items-end font-bold text-[11px] text-black uppercase truncate"
          >
            {form.faculty}
          </div>

          {/* Jumlah Kredit Yang Telah Didaftarkan Sebelum ini - 2 petak */}
          <BoxGridOverlay
            left={51.93}
            top={36.97}
            width={4.6}
            height={2.05}
            count={2}
            value={form.prevCredit}
            rightAlign
          />

          {/* Jumlah Perpindahan Kredit (Yang Baru, Jika Ada) - 4 petak */}
          <BoxGridOverlay
            left={51.87}
            top={40.04}
            width={9.07}
            height={2.01}
            count={4}
            value={form.transferCredit}
            rightAlign
          />

          {/* 6 Baris Kursus F2 */}
          {f2Rows.map((row, idx) => {
            const hasCourse = Boolean(row.code.trim());
            if (!hasCourse) return null;
            const g = F2_ROWS_GEOM[idx];
            return (
              <React.Fragment key={idx}>
                {/* KOD KURSUS (8 petak) */}
                <BoxGridOverlay
                  left={6.77}
                  top={g.boxTop}
                  width={18.14}
                  height={g.boxHeight}
                  count={8}
                  value={row.code.replace(/\s+/g, '')}
                  fontSize="10.5px"
                />
                {/* SEKSYEN (2 petak) */}
                <BoxGridOverlay
                  left={31.68}
                  top={g.boxTop}
                  width={4.54}
                  height={g.boxHeight}
                  count={2}
                  value={row.section}
                  rightAlign
                  fontSize="10.5px"
                />
                {/* TAMBAH/GUGUR KURSUS (4 petak) */}
                <BoxGridOverlay
                  left={43.65}
                  top={g.boxTop}
                  width={9.07}
                  height={g.boxHeight}
                  count={4}
                  value={formatF2AddDropCode(row.status)}
                  fontSize="10px"
                />
                {/* TANDATANGAN PENSYARAH (di atas garisan) + NAMA (di bawah garisan) */}
                {form.lecturerSigDataUrl && row.lecturer === DEFAULT_LECTURER && (
                  <div
                    style={{
                      left: '62.0%',
                      top: `${g.sigLineY - 2.15}%`,
                      width: '26.5%',
                      height: '2.1%',
                    }}
                    className="absolute flex items-end justify-center"
                  >
                    <img
                      src={form.lecturerSigDataUrl}
                      alt="Tandatangan Pensyarah BKKV"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                )}
                {row.lecturer && (
                  <div
                    style={{
                      left: '61.6%',
                      top: `${g.sigLineY + 0.12}%`,
                      width: '27.3%',
                    }}
                    className="absolute text-center text-[7.2px] font-bold text-black uppercase truncate leading-tight"
                  >
                    {row.lecturer}
                  </div>
                )}
              </React.Fragment>
            );
          })}

          {/* Tandatangan Digital Pelajar */}
          {form.studentSigDataUrl && (
            <div
              style={{ left: '8.0%', top: '64.6%', width: '25.5%', height: '3.7%' }}
              className="absolute flex items-end justify-center"
            >
              <img
                src={form.studentSigDataUrl}
                alt="Tandatangan Digital Pelajar"
                className="max-h-full max-w-full object-contain"
              />
            </div>
          )}

          {/* Tarikh Pelajar */}
          <div
            style={{ left: '14.2%', top: '80.05%', width: '15.2%', height: '1.45%' }}
            className="absolute flex items-end font-bold text-[10.5px] text-black"
          >
            {form.studentDate}
          </div>

          {/* Garisan Potong Disahkan Setuju / Tidak Setuju */}
          {isAgreed && (
            <>
              <div
                style={{ left: '78.6%', top: '63.15%', width: '9.6%' }}
                className="absolute h-[1.6px] bg-black"
              />
              <div
                style={{ left: '76.6%', top: '64.35%', width: '5.2%' }}
                className="absolute h-[1.3px] bg-black"
              />
            </>
          )}
          {isDisagreed && (
            <>
              <div
                style={{ left: '72.5%', top: '63.15%', width: '5.1%' }}
                className="absolute h-[1.6px] bg-black"
              />
              <div
                style={{ left: '71.7%', top: '64.35%', width: '4.1%' }}
                className="absolute h-[1.3px] bg-black"
              />
            </>
          )}

          {/* Tandatangan Digital PA */}
          {form.paSigDataUrl && (
            <div
              style={{ left: '63.2%', top: '63.7%', width: '26.0%', height: '3.0%' }}
              className="absolute flex items-end justify-center"
            >
              <img
                src={form.paSigDataUrl}
                alt="Tandatangan Digital Penasihat Akademik"
                className="max-h-full max-w-full object-contain"
              />
            </div>
          )}

          {/* Butiran PA */}
          <div
            style={{ left: '76.0%', top: '71.05%', width: '17.5%', height: '1.4%' }}
            className="absolute flex items-end font-bold text-[8.2px] text-black uppercase truncate"
          >
            {form.paName}
          </div>
          <div
            style={{ left: '76.0%', top: '74.08%', width: '17.0%', height: '1.4%' }}
            className="absolute flex items-end font-bold text-[9.5px] text-black uppercase truncate"
          >
            {form.paStaffNo}
          </div>
          <div
            style={{ left: '76.0%', top: '77.08%', width: '17.0%', height: '1.4%' }}
            className="absolute flex items-end font-bold text-[9.5px] text-black truncate"
          >
            {form.paTelExt}
          </div>
          <div
            style={{ left: '76.0%', top: '80.08%', width: '17.0%', height: '1.4%' }}
            className="absolute flex items-end font-bold text-[9.5px] text-black truncate"
          >
            {form.paDate}
          </div>
        </div>
      )}
    </div>
  );
};
