# TeknoSpace Security Specification (Phase 0 TDD)

## Data Invariants
1. Every document under `/users/{userId}`, `/users/{userId}/private/{docId}`, and `/users/{userId}/preferences/{docId}` belongs strictly to `request.auth.uid == userId`.
2. PII (`email`, `emailVerified`) is isolated in `/users/{userId}/private/info` and is never stored on `/users/{userId}` nor readable by any non-owner.
3. Unverified email sessions (`request.auth.token.email_verified != true`) cannot write or overwrite persisted profile/private/preference records; users signing in with email/password verify their email before cloud sync, while Google Sign-In provides `email_verified: true`.
4. All IDs (`userId`, `docId`, `uid`) match `^[a-zA-Z0-9_\-]+$` with max length 128.
5. `uid` and `createdAt` are immutable once created; timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
6. No client can create, modify, or delete `/admins/{userId}` documents or self-assign elevated roles.

## Dirty Dozen Adversarial Payloads
1. **Unauthenticated read**: `GET /users/uid_alice` with `auth = null` -> `PERMISSION_DENIED`.
2. **Cross-user profile read**: `GET /users/uid_alice` authenticated as `uid_bob` -> `PERMISSION_DENIED`.
3. **Cross-user PII read**: `GET /users/uid_alice/private/info` authenticated as `uid_bob` -> `PERMISSION_DENIED`.
4. **Unverified email write**: `CREATE /users/uid_alice` with `email_verified: false` -> `PERMISSION_DENIED`.
5. **Identity spoofing**: `CREATE /users/uid_alice` authenticated as `uid_alice` with payload `uid: "uid_bob"` -> `PERMISSION_DENIED`.
6. **Shadow field injection**: `CREATE /users/uid_alice` with extra field `role: "admin"` or `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Shadow key on update**: `UPDATE /users/uid_alice` trying to mutate `uid` or `createdAt` -> `PERMISSION_DENIED`.
8. **Fake timestamp**: `CREATE /users/uid_alice` with client-forged `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
9. **Resource poisoning (oversized string)**: `CREATE /users/uid_alice` with `firstName` length > 80 or `academicNotes` > 600 -> `PERMISSION_DENIED`.
10. **ID poisoning**: `GET /users/invalid$$id` or > 128 chars -> `PERMISSION_DENIED`.
11. **Admin escalation**: `CREATE /admins/uid_alice` authenticated as `uid_alice` -> `PERMISSION_DENIED`.
12. **Blanket list scraping**: `LIST /users` or `LIST /users/uid_alice/private` authenticated as `uid_bob` -> `PERMISSION_DENIED`.
