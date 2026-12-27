# SHAMBO Cloud Sync Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}/private/{docId}` and `/users/{userId}/sync/{sliceId}` belongs exclusively to `userId`.
2. Only authenticated users with verified emails (`request.auth.token.email_verified == true`) may read or write their own documents.
3. No user may read, list, create, update, or delete another user's private profile or sync slices.
4. `ownerId` and `createdAt` are immutable after creation; `updatedAt` must always equal `request.time`.
5. `sliceId` in `/users/{userId}/sync/{sliceId}` must match the document path ID and be strictly inside `['theme', 'widgets', 'workspaces', 'gym', 'lumenMeta', 'automations']`.
6. Base64 images and binary blobs (`backdropImage`, `imageDataUrl`, `thumbDataUrl`) stay strictly in local IndexedDB and are never written to Firestore.
7. Shadow/extra keys on `create` or `update` are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads
1. **Cross-user read**: User B attempts `get /users/userA/private/profile` -> `PERMISSION_DENIED`.
2. **Cross-user list**: User B attempts `list /users/userA/sync` -> `PERMISSION_DENIED`.
3. **Unverified email write**: User A with `email_verified: false` attempts `set /users/userA/sync/theme` -> `PERMISSION_DENIED`.
4. **Owner spoofing on create**: User A sends `ownerId: "userB"` inside `/users/userA/sync/theme` -> `PERMISSION_DENIED`.
5. **Owner mutation on update**: User A attempts to change `ownerId` -> `PERMISSION_DENIED`.
6. **Shadow field on create**: User A adds `isAdmin: true` to `/users/userA/private/profile` -> `PERMISSION_DENIED`.
7. **Shadow field on update**: User A adds `role: "superadmin"` to `/users/userA/sync/theme` -> `PERMISSION_DENIED`.
8. **Slice ID poisoning**: User A writes to `/users/userA/sync/evil_slice` -> `PERMISSION_DENIED`.
9. **Mismatched slice ID**: User A writes `sliceId: "gym"` to `/users/userA/sync/theme` -> `PERMISSION_DENIED`.
10. **Forged timestamp**: User A sets `createdAt` or `updatedAt` to a past client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
11. **Oversized document ID**: User A attempts `get /users/userA/private/<200-char-id>` -> `PERMISSION_DENIED`.
12. **Type poisoning on payload**: User A sets `payload: "JSON string"` instead of a native Firestore map -> `PERMISSION_DENIED`.
