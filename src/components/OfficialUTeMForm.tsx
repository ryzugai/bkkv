import React from 'react';
import type { CourseRow, PermohonanFormState } from '../types/palapes';
import { computeTotalCredit } from '../firebase';

interface OfficialUTeMFormProps {
  form: PermohonanFormState;
}

const UTeMLogo: React.FC = () => (
  <img
    src="/assets/aistudio/image_3d967fee.png"
    alt="Logo Rasmi Universiti Teknikal Malaysia Melaka (UTeM)"
    referrerPolicy="no-referrer"
    className="w-[122px] h-auto object-contain shrink-0"
  />
);

function padChars(value: string, count: number): string[] {
  const clean = (value || '').toUpperCase().replace(/[^A-Z0-9/\-]/g, '');
  return Array.from({ length: count }, (_, i) => clean[i] || '');
}

function padRightAlign(value: string, count: number): string[] {
  const clean = (value || '').toUpperCase().replace(/\s+/g, '');
  if (!clean) return Array.from({ length: count }, () => '');
  const padded = clean.padStart(count, ' ').slice(-count);
  return Array.from(padded, (ch) => (ch === ' ' ? '' : ch));
}

const CharBoxes: React.FC<{
  value: string;
  count: number;
  width?: number;
  height?: number;
  rightAlign?: boolean;
}> = ({ value, count, width = 18, height = 20, rightAlign = false }) => {
  const chars = rightAlign ? padRightAlign(value, count) : padChars(value, count);
  return (
    <div className="inline-flex">
      {chars.map((ch, idx) => (
        <div
          key={idx}
          style={{ width: `${width}px`, height: `${height}px` }}
          className="utem-char-box text-[11px]"
        >
          {ch}
        </div>
      ))}
    </div>
  );
};

function formatF2AddDropCode(status: string): string {
  const s = (status || '').toUpperCase().trim();
  if (s === 'TAMBAH' || s === '+' || s === 'ADD') return 'TMBH';
  if (s === 'GUGUR' || s === '-' || s === 'DROP') return 'GGR';
  return s.slice(0, 4);
}

export const OfficialUTeMForm: React.FC<OfficialUTeMFormProps> = ({ form }) => {
  const isF1 = form.formType === 'F1';
  const totalCredit = computeTotalCredit(form.courses);
  const totalCreditStr = totalCredit > 0 ? String(totalCredit) : '';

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

  const isAgreed = form.paStatus === 'SETUJU';
  const isDisagreed = form.paStatus === 'TIDAK_SETUJU';

  return (
    <div
      id="print-area"
      className="utem-form-paper p-[9mm_11mm_8mm_11mm] shadow-sm border border-slate-300 text-[10px] leading-[1.25] select-none"
    >
      {/* HEADER RASMI UTeM */}
      <div className="relative flex items-start justify-between mb-1.5">
        <UTeMLogo />

        <div className="flex-1 text-center px-2 pt-0.5">
          <div className="font-bold text-[14px] tracking-[0.2px] leading-tight">
            UNIVERSITI TEKNIKAL MALAYSIA MELAKA
          </div>
          <div className="font-bold text-[12px] leading-tight mt-0.5">
            {isF1
              ? 'BORANG PENDAFTARAN KURSUS'
              : 'BORANG PEMBETULAN SLIP PENDAFTARAN KURSUS'}
          </div>
          <div className="font-bold italic text-[10.5px] leading-tight">
            {isF1
              ? 'COURSE REGISTRATION FORM'
              : 'COURSE REGISTRATION CORRECTION FORM'}
          </div>

          <div className="mt-1.5 space-y-0.5">
            <div className="font-bold text-[9px] leading-tight">
              SILA BACA DENGAN TELITI
            </div>
            <div className="font-bold text-[8.8px] leading-tight">
              {isF1
                ? 'SILA RUJUK PANDUAN MENGISI BORANG PENDAFTARAN KURSUS'
                : 'SILA RUJUK PANDUAN MENGISI BORANG PEMBETULAN SLIP PENDAFTARAN KURSUS'}
            </div>
            <div className="font-bold italic text-[8px] leading-tight">
              PLEASE READ CAREFULLY
            </div>
            <div className="font-bold italic text-[8px] leading-tight">
              {isF1
                ? 'REFER TO THE GUIDELINES ON FILLING THE COURSE REGISTRATION FORM'
                : 'REFER TO THE GUIDELINES ON FILLING THE COURSE REGISTRATION CORRECTION FORM'}
            </div>
          </div>
        </div>

        <div className="w-[105px] text-right font-bold text-[9.5px] pt-0.5 shrink-0">
          {isF1 ? 'UTeM(ISO)PP/PK10/F1' : 'UTeM(ISO)PP/PK10/F2'}
        </div>
      </div>

      {/* SUB-HEADER KHUSUS F1 / F2 */}
      {isF1 ? (
        <div className="mb-1.5 mt-1">
          <div className="font-bold text-[10.5px] leading-tight">
            BAHAGIAN A : UNTUK DIISI OLEH PELAJAR
          </div>
          <div className="italic text-[9px] leading-tight">
            PART A : TO BE COMPLETED BY THE STUDENT
          </div>
        </div>
      ) : (
        <div className="mb-2 mt-1">
          <div className="text-[10px] leading-tight">
            (Slip Pendaftaran Kursus Yang Asal Hendaklah Disertakan Bersama)
          </div>
          <div className="italic text-[8.5px] leading-tight">
            (Please attach the original copy of your Course Registration Slip together with this form)
          </div>
        </div>
      )}

      {/* MAKLUMAT PELAJAR */}
      <div className="space-y-1.5 text-[10px]">
        {/* Nama Pelajar */}
        <div className="flex items-start">
          <div className="w-[116px] shrink-0 leading-tight">
            <div>Nama Pelajar</div>
            <div className="italic text-[8.5px]">Name</div>
          </div>
          <div className="w-[12px] shrink-0">:</div>
          <div className="flex-1">
            <div className="utem-dotted text-[11px] px-1 min-h-[16px]">
              {form.cadetName}
            </div>
            <div className="text-[8.5px] leading-tight mt-0.5">
              (Huruf Besar Serta Mengikut Ejaan Dalam Kad Pengenalan)
            </div>
            <div className="italic text-[8px] leading-tight">
              (Name in CAPITAL LETTERS and as spelt in IC/Passport)
            </div>
          </div>
        </div>

        {/* No. Kad Pengenalan + Tahun/Program + Sesi/Semester */}
        <div className="flex items-start">
          <div className="w-[116px] shrink-0 leading-tight pt-3">
            <div>No. Kad Pengenalan</div>
            <div className="italic text-[8.5px]">IC/ Passport No.</div>
          </div>
          <div className="w-[12px] shrink-0 pt-3">:</div>
          <div className="flex-1 flex items-start justify-between gap-2">
            {/* Kotak KP Lama & Baru */}
            <div className="space-y-1">
              <div>
                <div className="text-[8.5px] leading-tight mb-0.5">
                  (Lama) <span className="italic">(Old).</span>
                </div>
                <CharBoxes value={form.icOld} count={9} width={17} height={19} />
              </div>
              <div>
                <div className="text-[8.5px] leading-tight mb-0.5">
                  (Baru) <span className="italic">(New).</span>
                </div>
                <CharBoxes value={form.icNew} count={12} width={17} height={19} />
              </div>
            </div>

            {/* Kanan: Tahun/Program & Sesi/Semester */}
            <div className="w-[265px] shrink-0 space-y-2.5 pt-2">
              <div className="flex items-start">
                <div className="w-[95px] shrink-0 leading-tight">
                  <div>Tahun / Program</div>
                  <div className="italic text-[8.5px]">Year / Programme</div>
                </div>
                <div className="w-[10px] shrink-0">:</div>
                <div className="utem-dotted flex-1 text-[10.5px] px-1">
                  {form.program}
                </div>
              </div>

              {isF1 ? (
                <div className="flex items-start gap-2">
                  <div className="flex items-start flex-1">
                    <div className="leading-tight mr-1">
                      <div>Sesi</div>
                      <div className="italic text-[8px]">Session</div>
                    </div>
                    <span className="mr-1">:</span>
                    <div className="utem-dotted flex-1 text-[10px] px-1">
                      {form.session}
                    </div>
                  </div>
                  <div className="flex items-start w-[112px] shrink-0">
                    <div className="leading-tight mr-1">
                      <div>Semester</div>
                      <div className="italic text-[8px]">Semester</div>
                    </div>
                    <span className="mr-1">:</span>
                    <div className="utem-dotted flex-1 text-[10px] px-1 text-center">
                      {form.semester}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center">
                  <div className="w-[82px] shrink-0 leading-tight">
                    <div>Sesi / Semester</div>
                    <div className="italic text-[8px]">Session / Semester</div>
                  </div>
                  <div className="w-[10px] shrink-0">:</div>
                  <CharBoxes
                    value={form.session.replace(/[^A-Z0-9]/gi, '')}
                    count={9}
                    width={17}
                    height={19}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* No. Kad Matrik (+ Jumlah Perpindahan Kredit untuk F1) */}
        <div className="flex items-center pt-0.5">
          <div className="w-[116px] shrink-0 leading-tight">
            <div>No. Kad Matrik</div>
            <div className="italic text-[8.5px]">Matriculation No.</div>
          </div>
          <div className="w-[12px] shrink-0">:</div>
          <div className="flex-1 flex items-center justify-between gap-2">
            <CharBoxes value={form.matricNo} count={10} width={17} height={19} />
            {isF1 && (
              <div className="flex items-center gap-1.5 w-[265px] shrink-0">
                <div className="leading-tight">
                  <div>Jumlah Perpindahan Kredit</div>
                  <div className="italic text-[8px]">Total Credit Transfer</div>
                </div>
                <span>:</span>
                <CharBoxes
                  value={form.transferCredit}
                  count={3}
                  width={18}
                  height={19}
                  rightAlign
                />
              </div>
            )}
          </div>
        </div>

        {/* Fakulti */}
        <div className="flex items-start pt-0.5">
          <div className="w-[116px] shrink-0 leading-tight">
            <div>Fakulti</div>
            <div className="italic text-[8.5px]">Faculty</div>
          </div>
          <div className="w-[12px] shrink-0">:</div>
          <div className="utem-dotted flex-1 text-[10.5px] px-1">
            {form.faculty}
          </div>
        </div>

        {/* Baris Kredit Khusus F2 */}
        {!isF1 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center">
              <div className="w-[295px] shrink-0 leading-tight">
                <div>Jumlah Kredit Yang Telah Didaftarkan Sebelum ini</div>
                <div className="italic text-[8.5px]">Total Credit Registered Previously</div>
              </div>
              <div className="w-[12px] shrink-0">:</div>
              <CharBoxes
                value={form.prevCredit}
                count={2}
                width={19}
                height={20}
                rightAlign
              />
            </div>

            <div className="flex items-center">
              <div className="w-[295px] shrink-0 leading-tight">
                <div>Jumlah Perpindahan Kredit (Yang Baru, Jika Ada)</div>
                <div className="italic text-[8.5px]">Total Credit Transfer (New Transfer, if any)</div>
              </div>
              <div className="w-[12px] shrink-0">:</div>
              <CharBoxes
                value={form.transferCredit}
                count={4}
                width={19}
                height={20}
                rightAlign
              />
            </div>
          </div>
        )}
      </div>

      {/* BAHAGIAN JADUAL KURSUS F1 */}
      {isF1 ? (
        <div className="mt-2">
          <div className="text-[8.2px] leading-snug mb-1">
            Isikan kod &apos;UM&apos; pada petak &apos;status&apos; bagi kursus ULANGAN, &apos;UG&apos; bagi kursus yang di-ULANG GRED, &apos;HW&apos; bagi kursus HADIR WAJIB dan &apos;HWUM&apos; bagi kursus HADIR WAJIB ULANG KURSUS. Isikan &apos;TM&apos; bagi kursus yang di-TEBUS (oleh pelajar tahun akhir yang memenuhi syarat)
          </div>
          <div className="italic text-[7.8px] leading-snug mb-1.5">
            Please use &apos;UM&apos; for REPEAT courses, &apos;UG&apos; for REPEAT GRADE, &apos;HW&apos; for COMPULSORY ATTENDANCE courses and &apos;HWUM&apos; for repeating COMPULSORY ATTENDANCE courses as the status, Use &apos;TM&apos; for REDEEM courses (for eligible final year students only)
          </div>

          <table className="w-full border-collapse border border-black text-center table-fixed">
            <thead>
              <tr className="text-[8.5px] leading-tight">
                <th className="border border-black w-[26px] py-1 font-bold">
                  BIL.
                  <div className="italic font-normal text-[7.5px]">NO.</div>
                </th>
                <th colSpan={8} className="border border-black w-[176px] py-1 font-bold">
                  KOD KURSUS
                  <div className="italic font-normal text-[7.5px]">COURSE CODE</div>
                </th>
                <th colSpan={2} className="border border-black w-[46px] py-1 font-bold">
                  SEKSYEN
                  <div className="italic font-normal text-[7.5px]">SECTION</div>
                </th>
                <th colSpan={4} className="border border-black w-[88px] py-1 font-bold">
                  STATUS
                  <div className="italic font-normal text-[7.5px]">STATUS</div>
                </th>
                <th colSpan={2} className="border border-black w-[44px] py-1 font-bold">
                  KREDIT
                  <div className="italic font-normal text-[7.5px]">CREDIT</div>
                </th>
                <th className="border border-black py-1 font-bold">
                  TANDATANGAN &amp; NAMA PENSYARAH
                  <div className="italic font-normal text-[7.5px]">
                    LECTURERS NAME &amp; SIGNATURE
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {f1Rows.map((row, idx) => {
                const hasCourse = Boolean(row.code.trim());
                const codeChars = padChars(row.code.replace(/\s+/g, ''), 8);
                const secChars = padChars(row.section, 2);
                const statusChars = padChars(row.status, 4);
                const credChars = padRightAlign(row.credit, 2);

                return (
                  <tr
                    key={idx}
                    className={`${hasCourse ? 'h-[44px]' : 'h-[19px]'} text-[10px]`}
                  >
                    <td className="border border-black font-semibold text-[9.5px]">
                      {idx + 1}
                    </td>
                    {codeChars.map((ch, cIdx) => (
                      <td key={`c-${cIdx}`} className="border border-black font-bold p-0">
                        {ch}
                      </td>
                    ))}
                    {secChars.map((ch, sIdx) => (
                      <td key={`s-${sIdx}`} className="border border-black font-bold p-0">
                        {ch}
                      </td>
                    ))}
                    {statusChars.map((ch, stIdx) => (
                      <td key={`st-${stIdx}`} className="border border-black font-bold p-0">
                        {ch}
                      </td>
                    ))}
                    {credChars.map((ch, crIdx) => (
                      <td key={`cr-${crIdx}`} className="border border-black font-bold p-0">
                        {ch}
                      </td>
                    ))}
                    <td className="border border-black px-1.5 py-0.5 align-bottom">
                      {hasCourse && (
                        <div className="flex flex-col justify-end h-[40px]">
                          <div className="h-[26px] flex items-end justify-center border-b border-dotted border-black/60 pb-0.5">
                            {form.lecturerSigDataUrl && (
                              <img
                                src={form.lecturerSigDataUrl}
                                alt="Tandatangan Pensyarah BKKV"
                                className="max-h-[24px] max-w-[155px] object-contain"
                              />
                            )}
                          </div>
                          <div className="text-center text-[7.4px] font-bold leading-tight pt-0.5 truncate uppercase">
                            {row.lecturer}
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {/* JUMLAH KREDIT */}
              <tr className="h-[21px]">
                <td
                  colSpan={15}
                  className="border border-black text-center font-bold text-[9.5px] py-0.5"
                >
                  JUMLAH KREDIT / <span className="italic font-normal">TOTAL CREDIT</span>
                </td>
                {padRightAlign(totalCreditStr, 2).map((ch, idx) => (
                  <td key={`tc-${idx}`} className="border border-black font-bold text-[10.5px]">
                    {ch}
                  </td>
                ))}
                <td className="border border-black"></td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        /* BAHAGIAN JADUAL KURSUS F2 (6 BARIS BERPETAK BERASINGAN SEPERTI BORANG RASMI) */
        <div className="mt-3">
          <div className="grid grid-cols-[164px_66px_124px_1fr] gap-3 items-end mb-2 text-center font-bold text-[9.5px] leading-tight">
            <div className="text-left">
              <div>KOD KURSUS</div>
              <div className="italic text-[8px]">COURSE CODE</div>
            </div>
            <div>
              <div>SEKSYEN</div>
              <div className="italic text-[8px]">SECTION</div>
            </div>
            <div>
              <div>TAMBAH/GUGUR KURSUS</div>
              <div className="italic text-[8px]">COURSE ADD/DROP</div>
            </div>
            <div>
              <div>TANDATANGAN PENSYARAH</div>
              <div className="italic text-[8px]">LECTURER&apos;S SIGNATURE</div>
            </div>
          </div>

          <div className="space-y-3">
            {f2Rows.map((row, idx) => {
              const hasCourse = Boolean(row.code.trim());
              return (
                <div
                  key={idx}
                  className="grid grid-cols-[164px_66px_124px_1fr] gap-3 items-end"
                >
                  <div className="pb-1">
                    <CharBoxes
                      value={row.code.replace(/\s+/g, '')}
                      count={8}
                      width={19}
                      height={22}
                    />
                  </div>
                  <div className="flex justify-center pb-1">
                    <CharBoxes value={row.section} count={2} width={20} height={22} />
                  </div>
                  <div className="flex justify-center pb-1">
                    <CharBoxes
                      value={hasCourse ? formatF2AddDropCode(row.status) : ''}
                      count={4}
                      width={20}
                      height={22}
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <div
                      className={`border-b border-black flex items-end justify-center pb-0.5 ${
                        hasCourse ? 'h-[34px]' : 'h-[24px]'
                      }`}
                    >
                      {hasCourse && form.lecturerSigDataUrl && (
                        <img
                          src={form.lecturerSigDataUrl}
                          alt="Tandatangan Pensyarah BKKV"
                          className="max-h-[30px] max-w-[180px] object-contain"
                        />
                      )}
                    </div>
                    <div className="text-center text-[7.6px] font-bold uppercase truncate min-h-[11px] pt-0.5">
                      {hasCourse ? row.lecturer : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BAHAGIAN TANDATANGAN PELAJAR & PENASIHAT AKADEMIK */}
      <div className={`grid grid-cols-2 gap-8 ${isF1 ? 'mt-3' : 'mt-6'} text-[9.5px]`}>
        {/* KIRI: PELAJAR */}
        <div className="flex flex-col justify-between">
          <div>
            {isF1 && (
              <div className="mb-1">
                <div className="leading-tight">
                  Saya ingin mendaftar kursus yang tersebut diatas
                </div>
                <div className="italic text-[8.2px] leading-tight">
                  Please register me for the above courses
                </div>
              </div>
            )}

            <div className="h-[66px] flex items-end justify-center border-b border-dotted border-black pb-0.5 mt-1">
              {form.studentSigDataUrl && (
                <img
                  src={form.studentSigDataUrl}
                  alt="Tandatangan Digital Pelajar"
                  className="max-h-[60px] max-w-[210px] object-contain"
                />
              )}
            </div>
            <div className="text-center mt-1 leading-tight">
              <div>(Tandatangan Pelajar)</div>
              <div className="italic text-[8.2px]">(Student&apos;s Signature)</div>
            </div>
          </div>

          <div className="mt-4 flex items-end gap-1.5">
            <div className="leading-tight shrink-0">
              <div>{isF1 ? 'Tarikh/Date' : 'Tarikh'}</div>
              {!isF1 && <div className="italic text-[8px]">Date</div>}
            </div>
            <span>:</span>
            <div className="utem-dotted w-[135px] text-[10px] px-1">
              {form.studentDate}
            </div>
          </div>
        </div>

        {/* KANAN: PENASIHAT AKADEMIK */}
        <div>
          <div className="text-center leading-tight">
            <div>
              Disahkan{' '}
              <span
                className={
                  isAgreed
                    ? 'font-bold underline'
                    : isDisagreed
                    ? 'line-through text-neutral-400'
                    : ''
                }
              >
                Setuju
              </span>{' '}
              /{' '}
              <span
                className={
                  isDisagreed
                    ? 'font-bold underline'
                    : isAgreed
                    ? 'line-through text-neutral-400'
                    : ''
                }
              >
                Tidak Setuju
              </span>
            </div>
            <div className="italic text-[8.2px]">
              <span className={isDisagreed ? 'line-through text-neutral-400' : ''}>
                Agree
              </span>{' '}
              /{' '}
              <span className={isAgreed ? 'line-through text-neutral-400' : ''}>
                Disagree
              </span>
            </div>
          </div>

          <div className="h-[58px] flex items-end justify-center border-b border-dotted border-black pb-0.5 mt-1">
            {form.paSigDataUrl && (
              <img
                src={form.paSigDataUrl}
                alt="Tandatangan Digital Penasihat Akademik"
                className="max-h-[54px] max-w-[210px] object-contain"
              />
            )}
          </div>
          <div className="text-center mt-1 mb-2 leading-tight">
            <div>(Tandatangan Penasihat Akademik)</div>
            <div className="italic text-[8.2px]">
              (Academic Advisor&apos;s Signature)
            </div>
          </div>

          <div className="space-y-1 text-[9px]">
            <div className="flex items-end">
              <div className="w-[122px] shrink-0 leading-tight">
                {isF1 ? (
                  'Nama Penuh/Full Name'
                ) : (
                  <>
                    <div>Nama Penuh</div>
                    <div className="italic text-[7.8px]">Full Name</div>
                  </>
                )}
              </div>
              <span className="mr-1">:</span>
              <div className="utem-dotted flex-1 text-[9.5px] px-1 truncate">
                {form.paName}
              </div>
            </div>

            <div className="flex items-end">
              <div className="w-[122px] shrink-0 leading-tight">
                {isF1 ? (
                  'No. Pekerja/Staff No.'
                ) : (
                  <>
                    <div>No. Pekerja</div>
                    <div className="italic text-[7.8px]">Staff No.</div>
                  </>
                )}
              </div>
              <span className="mr-1">:</span>
              <div className="utem-dotted flex-1 text-[9.5px] px-1">
                {form.paStaffNo}
              </div>
            </div>

            <div className="flex items-end">
              <div className="w-[122px] shrink-0 leading-tight">
                {isF1 ? (
                  'Samb. Tel/Tel. Extension No.'
                ) : (
                  <>
                    <div>Samb. Tel</div>
                    <div className="italic text-[7.8px]">Tel. Extension No.</div>
                  </>
                )}
              </div>
              <span className="mr-1">:</span>
              <div className="utem-dotted flex-1 text-[9.5px] px-1">
                {form.paTelExt}
              </div>
            </div>

            <div className="flex items-end">
              <div className="w-[122px] shrink-0 leading-tight">
                {isF1 ? (
                  'Tarikh/Date'
                ) : (
                  <>
                    <div>Tarikh</div>
                    <div className="italic text-[7.8px]">Date</div>
                  </>
                )}
              </div>
              <span className="mr-1">:</span>
              <div className="utem-dotted flex-1 text-[9.5px] px-1">
                {form.paDate}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KOTAK KELULUSAN DEKAN FAKULTI */}
      <div className="border border-black mt-3 px-2.5 py-2 text-[8.5px]">
        {isF1 ? (
          <>
            <div className="leading-tight">
              Sila dapatkan kelulusan Dekan Fakulti bagi perkara berikut :
            </div>
            <div className="italic text-[7.8px] leading-tight mb-0.5">
              Please obtain approval from your Faculty&apos;s Dean in the following cases :
            </div>
            <div className="leading-tight">
              <span className="font-bold">1 . Penasihat Akademik mengesahkan tidak bersetuju dengan</span>{' '}
              permohonan di atas; dan / atau
            </div>
            <div className="italic text-[7.6px] leading-tight pl-3 mb-0.5">
              Your Academic Advisor disagrees with the above registration; and / or
            </div>
            <div className="leading-tight">
              <span className="font-bold">2 . Pelajar ingin mendaftar melebihi kredit maksimum yang ditetapkan.</span>
            </div>
            <div className="italic text-[7.6px] leading-tight pl-3">
              You would like to register more than maximum credit permitted.
            </div>
          </>
        ) : (
          <>
            <div className="leading-tight">
              Sila dapatkan kelulusan Dekan Fakulti jika Penasihat Akademik mengesahkan tidak bersetuju dengan permohonan di atas.
            </div>
            <div className="italic text-[7.8px] leading-tight">
              Please obtain approval from the faculty&apos;s Dean if your Academic Advisor Disagrees with the above application.
            </div>
          </>
        )}

        <div className="mt-2 font-bold text-[9px] leading-tight">
          DILULUSKAN / TIDAK DILULUSKAN
        </div>
        <div className="italic font-bold text-[8px] leading-tight">
          APPROVED / DISAPPROVED
        </div>

        <div className="flex items-end justify-between mt-7">
          <div className="w-[215px]">
            <div className="border-b border-dotted border-black mb-1" />
            <div className="leading-tight text-[8.5px]">
              {isF1 ? '(Tandatangan & Cop Dekan Fakulti)' : '(Tandatangan Dekan Fakulti)'}
            </div>
            <div className="italic text-[7.8px] leading-tight">
              {isF1
                ? "(Signature & Stamp of the Faculty's Dean)"
                : "(Signature of the Faculty's Dean)"}
            </div>
          </div>

          <div className="flex items-end gap-1.5 w-[180px]">
            <div className="leading-tight">
              <div className="font-semibold">Tarikh</div>
              <div className="italic text-[7.8px]">Date</div>
            </div>
            <span>:</span>
            <div className="border-b border-dotted border-black flex-1 mb-1" />
          </div>
        </div>
      </div>

      {/* NOTA SALINAN PERTAMA */}
      <div className="text-center text-[8px] leading-tight mt-1.5">
        <div>(Salinan Pertama - Untuk Bahagian Pengurusan Akademik)</div>
        <div className="italic">(First Copy - For the Academic Management Division)</div>
      </div>
    </div>
  );
};
