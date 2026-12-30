# Security Specification — Earworm Records

## 1. Data Invariants
1. **Owner-Only PII Isolation**: `users/{userId}` holds private email addresses and can only be read, created, or updated by `request.auth.uid == userId` with `email_verified == true`. Collection listing (`allow list`) on `/users` is denied.
2. **Master Gate on Personal Songs**: Every document in `users/{userId}/stuckSongs/{songId}` requires an existing parent `users/{userId}` document and strictly binds `ownerId == userId == request.auth.uid`.
3. **Terminal Cure State**: A `StuckSong` begins in `status: 'active'` with `cureUsed: ''` and `curedAt: null`. Once marked `cured`, `status` cannot revert to `active` or be mutated again (users pin a new document for a relapse).
4. **Immutable Ownership & Timestamps**: `ownerId`, `authorId`, `uid`, `pinnedAt`, and `createdAt` cannot change after creation. All timestamps must equal `request.time`.
5. **Atomic Community Votes**: Incrementing `communitySongs/{songId}.meTooCount` must increment by exactly `+1` inside the same batch that creates `communitySongs/{songId}/votes/{request.auth.uid}`, preventing spam or counter manipulation.
6. **Zero Shadow Fields & Bounded Strings**: Every document creation strictly enforces `hasAll` + `hasOnly` and string length caps. Every ID matches `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.

## 2. The Dirty Dozen Adversarial Payloads
1. **Cross-user profile read**: User B calls `get /users/userA` -> `PERMISSION_DENIED`.
2. **Unverified email write**: Token with `email_verified: false` creates `/users/userA` -> `PERMISSION_DENIED`.
3. **Profile shadow field**: Create `/users/userA` with extra `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Users collection scrape**: Any user calls `list /users` -> `PERMISSION_DENIED`.
5. **Spoofed song owner**: User B creates `/users/userA/stuckSongs/s1` with `ownerId: 'userA'` -> `PERMISSION_DENIED`.
6. **Orphaned song without profile**: User C creates `/users/userC/stuckSongs/s1` before `/users/userC` exists -> `PERMISSION_DENIED`.
7. **ID poisoning**: Create song with 200-char or slash-containing ID -> `PERMISSION_DENIED`.
8. **Client-forged timestamp**: Create song with `pinnedAt: '2020-01-01'` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
9. **Terminal state reversal**: Update cured song back to `status: 'active'` -> `PERMISSION_DENIED`.
10. **Value poisoning on cure**: Update active song setting `cureUsed` to a 500-char string or arbitrary value -> `PERMISSION_DENIED`.
11. **Standalone vote increment**: Update `communitySongs/c1.meTooCount` from `1` to `99` without creating a vote marker -> `PERMISSION_DENIED`.
12. **Duplicate community vote**: User A creates `communitySongs/c1/votes/userA` twice -> `PERMISSION_DENIED`.
