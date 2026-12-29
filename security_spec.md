# AGNI Academy Security Specification

## 1. Data Invariants
1. A student profile in `/students/{studentId}` can only be read by its owner (`studentId == request.auth.uid`) or an authorized administrator.
2. Students cannot self-approve their account (`status: 'approved'`) unless their email matches an approved institutional domain rule enforced by validation/backend; students cannot escalate themselves into `/admins`.
3. Only administrators can create, update, or delete `/courses`, `/videos`, `/questions`, `/assessments`, and `/collegeDomains`.
4. Students cannot read `/questions` directly (preventing exposure of `correctOptionIndex` answer keys); assessments are served and graded by the backend API.
5. Video progress documents in `/videoProgress` can only be read/written by the owning student or admin, bounded to numeric ranges `0 <= completionPercent <= 100`.
6. Issued certificate records in `/certificates` isolate student ID/email metadata to owner/admin, while `/publicCertificates/{certificateId}` exposes only non-PII verification fields for direct QR ID lookup (no open collection listing).
7. Revoked certificates remain immutable to students.
8. Every document write enforces `isValidId`, strict `hasAll`/`hasOnly` keys, string `.size()` limits, and server timestamp integrity (`request.time`).

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Identity Spoofing on Student Registration**: Student creates `/students/other-uid` with `uid: "victim-uid"`. Expected: `PERMISSION_DENIED`.
2. **Self-Admin Escalation**: Student writes `/admins/{request.auth.uid}` with `role: "super_admin"`. Expected: `PERMISSION_DENIED`.
3. **Ghost/Shadow Field Injection**: Student updates `/students/{uid}` injecting `isAdmin: true`. Expected: `PERMISSION_DENIED`.
4. **Question Answer Key Snooping**: Non-admin student executes `get` or `list` on `/questions`. Expected: `PERMISSION_DENIED`.
5. **Course Tampering**: Student updates `/courses/ph2101` changing `passingMarksPercent: 10`. Expected: `PERMISSION_DENIED`.
6. **PII Harvesting via Student List**: Non-admin student runs `list` on `/students`. Expected: `PERMISSION_DENIED`.
7. **Unverified Email Admin Spoof**: Token carries `email: "sundramoorthy.sh@act.edu.in"` with `email_verified: false`. Expected: `PERMISSION_DENIED`.
8. **Cross-Student Video Progress Tampering**: Student A updates `/videoProgress/{studentB_video}` belonging to Student B. Expected: `PERMISSION_DENIED`.
9. **Value Poisoning on Video Progress**: Student writes `completionPercent: 999` or string `"100"`. Expected: `PERMISSION_DENIED`.
10. **Certificate Enumeration / Scraping**: Unauthenticated user runs `list` on `/publicCertificates`. Expected: `PERMISSION_DENIED`.
11. **Certificate Revocation Bypass**: Student updates revoked `/certificates/{id}` back to `status: "issued"`. Expected: `PERMISSION_DENIED`.
12. **ID Poisoning Attack**: Attacker creates document with 1500-char ID containing invalid symbols `../$bad`. Expected: `PERMISSION_DENIED`.
