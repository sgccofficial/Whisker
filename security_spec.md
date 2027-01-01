# Whisker Security Specification

## Collections & Access Matrix

| Collection | Path | `get` | `list` | `create` | `update` | `delete` |
|---|---|---|---|---|---|---|
| User Profile (PII) | `/users/{userId}` | Owner only | Denied | Owner only (`uid == userId`) | Owner only (immutable `uid`, `createdAt`) | Owner only |
| Private Creations | `/creations/{creationId}` | Verified owner only | Verified owner (`ownerId == uid`) | Verified owner (`ownerId == uid`) | Verified owner (immutable `ownerId`, `createdAt`) | Verified owner only |
| Shared Snapshot | `/shares/{shareId}` | Exact ID when `active == true` OR verified owner | Verified owner (`ownerId == uid`) | Verified owner (`ownerId == uid`) | Verified owner (immutable `ownerId`, `creationId`, `shareId`, `createdAt`) | Verified owner only |
| Recipient Responses | `/shares/{shareId}/responses/{responseId}` | Verified share owner OR matching ID | Verified share owner only | Anyone **only** if parent share is `active == true`, `ownerId` matches parent share, `locked == true`, `submittedAt == request.time` | Denied (immutable once submitted) | Verified share owner only |
| Legacy Gifts | `/gifts/{giftId}` | Exact ID | Verified owner | Verified owner | Verified owner | Verified owner |

## Core Invariants
1. **Default-Deny Net**: `match /{document=**} { allow read, write: if false; }`.
2. **PII Isolation**: Email and profile fields reside solely in `/users/{userId}` and are never copied to `/shares/{shareId}` or `/gifts/{giftId}`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `createdAt`, `shareId`, and `creationId` cannot be mutated after creation. Every write checks server timestamps (`request.time`).
4. **Verified Owner Writes**: Creation, update, publishing, revoking, and deletion require `request.auth.token.email_verified == true`.
5. **Active-Only Public Shares**: Revoking a share sets `active: false`; public `get` immediately returns permission denied.
6. **Non-Alterable Locked Responses**: Recipient responses are stored separately under `/shares/{shareId}/responses/{responseId}` with `locked == true` and `allow update: if false`, preventing duplicate resubmissions or tampering with creator content.
7. **Storage Isolation**: Uploaded photos reside under `/users/{userId}/creations/{creationId}/{fileName}`, allowing owner-only writes validated for `image/.*` content type and `<= 5 MB` file size.

## Negative-Case Test Payloads ("Dirty Dozen")
1. Unauthenticated read of `/users/{uid}` -> DENY.
2. Unauthenticated list of `/creations` -> DENY.
3. Unverified email user creating `/creations/{id}` -> DENY.
4. User A reading/updating User B's `/creations/{id}` -> DENY.
5. Client forging `ownerId` different from `request.auth.uid` on create -> DENY.
6. Mutating `ownerId` or `createdAt` on `/creations/{id}` update -> DENY.
7. Public `get` on `/shares/{shareId}` when `active == false` -> DENY.
8. Public `list` on `/shares` -> DENY.
9. Submitting response to inactive/missing share -> DENY.
10. Submitting response with `locked: false` -> DENY.
11. Updating an existing locked response -> DENY.
12. Uploading non-image or >5 MB file to Storage -> DENY.
