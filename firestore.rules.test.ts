// Adversarial security test suite covering the "Dirty Dozen" payloads from security_spec.md
export const DIRTY_DOZEN_CASES = [
  { name: 'unauthenticated_read', path: 'users/uid_alice', auth: null, op: 'get', expect: 'PERMISSION_DENIED' },
  { name: 'cross_user_profile_read', path: 'users/uid_alice', auth: { uid: 'uid_bob', email_verified: true }, op: 'get', expect: 'PERMISSION_DENIED' },
  { name: 'cross_user_pii_read', path: 'users/uid_alice/private/info', auth: { uid: 'uid_bob', email_verified: true }, op: 'get', expect: 'PERMISSION_DENIED' },
  { name: 'unverified_email_create', path: 'users/uid_alice', auth: { uid: 'uid_alice', email_verified: false }, op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'identity_spoofing', path: 'users/uid_alice', auth: { uid: 'uid_alice', email_verified: true }, payload: { uid: 'uid_bob' }, op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'shadow_role_injection', path: 'users/uid_alice', auth: { uid: 'uid_alice', email_verified: true }, payload: { role: 'admin' }, op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'immutable_createdAt_update', path: 'users/uid_alice', auth: { uid: 'uid_alice', email_verified: true }, payload: { createdAt: '1999-01-01T00:00:00Z' }, op: 'update', expect: 'PERMISSION_DENIED' },
  { name: 'forged_timestamp_create', path: 'users/uid_alice', auth: { uid: 'uid_alice', email_verified: true }, payload: { createdAt: '2020-01-01T00:00:00Z' }, op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'oversized_string_poisoning', path: 'users/uid_alice', auth: { uid: 'uid_alice', email_verified: true }, payload: { firstName: 'a'.repeat(81) }, op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'invalid_doc_id_poisoning', path: 'users/bad$$id', auth: { uid: 'bad$$id', email_verified: true }, op: 'get', expect: 'PERMISSION_DENIED' },
  { name: 'admin_privilege_escalation', path: 'admins/uid_alice', auth: { uid: 'uid_alice', email_verified: true }, op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'blanket_list_scraping', path: 'users', auth: { uid: 'uid_bob', email_verified: true }, op: 'list', expect: 'PERMISSION_DENIED' },
]
