# Security Specification — Sistem Pendaftaran & Pembetulan Kursus PALAPES UTeM

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: Every document in `/permohonan_palapes/{applicationId}` contains sensitive student PII (IC number, Matric No., digital signature). A cadet can ONLY read (`get` / `list`), create, update (while `MENUNGGU`), or delete (while `MENUNGGU`) their own submissions (`ownerUid == request.auth.uid`).
2. **Verified Authentication**: All read and write operations require an authenticated Firebase user with `request.auth.token.email_verified == true`.
3. **No Self-Approval**: On creation of `/permohonan_palapes/{applicationId}`, `paStatus` MUST be `'MENUNGGU'`, `paSigDataUrl` MUST be `''`, `paDate` MUST be `''`, and `paReviewedByUid` MUST be `''`.
4. **Terminal State Locking**: Once a PA sets `paStatus` to `'SETUJU'` or `'TIDAK_SETUJU'`, neither the cadet nor non-admin PAs may alter the finalized record. Only the bootstrapped Admin (`ryzugai@gmail.com`) may override finalized records.
5. **Verified PA Enrollment**: A user may only create a `/pa_staff/{uid}` profile for their own `uid` by providing the verified coordinator access code (`PALAPES2026`), and `role` MUST be `'pa'` (never `'admin'`).
6. **Strict Schema & Bounded Payloads**: Every string, array, and document ID is strictly validated for type, regex, and maximum byte/character size. Shadow fields are blocked via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.
7. **Server Timestamps**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on both create and update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating `/permohonan_palapes/app1` with `request.auth == null`.
2. **Unverified Email Spoofing**: Admin email `ryzugai@gmail.com` with `email_verified: false` reading `/permohonan_palapes/app1`.
3. **Identity Spoofing on Create**: Cadet A creating `/permohonan_palapes/app2` with `ownerUid: "cadet_B_uid"`.
4. **Cadet Self-Approval**: Cadet A creating `/permohonan_palapes/app3` with `paStatus: "SETUJU"` and forged `paSigDataUrl`.
5. **Shadow Field Injection**: Cadet A creating `/permohonan_palapes/app4` with an extra field `isApprovedByDean: true`.
6. **Cross-Cadet PII Read**: Cadet B issuing `get` or unfiltered `list` on `/permohonan_palapes` to read Cadet A's IC number.
7. **ID Poisoning**: Creating `/permohonan_palapes/../../invalid$id_too_long_...` exceeding 128 chars or containing illegal characters.
8. **Denial-of-Wallet Oversized Payload**: Submitting `studentSigDataUrl` larger than 150,000 characters or `courses` with 50 items.
9. **Cadet Tampering After Approval**: Cadet A updating `courses` or `paStatus` on a document where `existing().paStatus == 'SETUJU'`.
10. **PA Privilege Escalation**: Regular user creating `/pa_staff/{uid}` with `accessCode: "WRONG"` or `role: "admin"`.
11. **PA Tampering Student Fields**: Verified PA modifying `cadetName`, `icNew`, or `courses` during approval update.
12. **Client Timestamp Forgery**: Creating or updating a document with a backdated `createdAt` or `updatedAt != request.time`.
