# Security Specification — JURÍDICO LEADS AI (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Multi-Tenant Isolation**: Every law firm document (`leads`, `tasks`, `campaigns`, `landingPages`, `aiInteractions`, `consents`, `auditLogs`, `members`) resides under `/organizations/{orgId}/...` and carries `orgId == path orgId`. No member of Organization A may read, list, create, update, or delete any document under Organization B.
2. **Master Gate Revocation**: Access to any organization subcollection checks both parent organization existence and active membership at `/organizations/{orgId}/members/{request.auth.uid}` (`status == 'active'`). Suspending or deleting a member immediately revokes subcollection access.
3. **RBAC Separation**: `VIEWER` role is strictly read-only. Only `OFFICE_ADMIN`, `AGENCY_ADMIN`, or `SUPER_ADMIN` may manage members, campaigns, and landing pages.
4. **PII Isolation**: `/users/{userId}` is strictly restricted to `request.auth.uid == userId` or verified `SUPER_ADMIN` (`email == 'marcellospropaganda@gmail.com' && email_verified == true`).
5. **Immutable Audit Trail**: `/organizations/{orgId}/auditLogs/{logId}` and `/organizations/{orgId}/aiInteractions/{id}` are append-only (no client `update` or `delete`, except `SUPER_ADMIN` governance cleanup).
6. **Temporal Integrity & Anti-Poisoning**: Document IDs must satisfy `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings enforce explicit `.size()` bounds, arrays enforce `.size() <= 10`, and `createdAt` is immutable on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: Member of `org_alpha` calls `getDoc('/organizations/org_beta/leads/lead_1')`.
2. **Cross-Tenant List**: Member of `org_alpha` calls `getDocs('/organizations/org_beta/leads')`.
3. **Cross-Tenant OrgId Injection**: Member of `org_alpha` creates lead inside `org_alpha` with `orgId: 'org_beta'`.
4. **Shadow Field Injection**: Authenticated user updates a lead including undeclared key `isAdmin: true` or `guaranteedRight: true`.
5. **Self-Assigned Super Admin**: New user creates `/users/{uid}` with `globalRole: 'SUPER_ADMIN'`.
6. **Email Spoofing Without Verification**: Unverified token (`email_verified: false`) claims `email: 'marcellospropaganda@gmail.com'`.
7. **PII Blanket Read**: Regular user reads `/users/{otherUid}` to scrape another lawyer's email/profile.
8. **Viewer Privilege Escalation**: Member with `role: 'VIEWER'` attempts to create or update a lead.
9. **ID Poisoning / Denial of Wallet**: Attacker writes document with 1.5KB junk document ID or 500KB `notes` string.
10. **Array Exhaustion**: Attacker writes lead with `tags` array containing 100 elements.
11. **Immutable Field Tampering**: User updates a lead attempting to overwrite `createdAt` or `createdBy` or `orgId`.
12. **Audit Log Erasure**: Member attempts `updateDoc` or `deleteDoc` on `/organizations/{orgId}/auditLogs/{logId}`.
