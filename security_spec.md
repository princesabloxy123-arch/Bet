# Security Specification — Vila dos Bichinhos

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` holds `email` and is readable/listable ONLY by the owner (`request.auth.uid == userId`) or the verified Admin (`jesusraimundofilho@gmail.com`). Public community rendering uses `/village_presence/{userId}`, which contains zero PII.
2. **No Self-Privilege Escalation**: Users CANNOT set `advancedToolsUnlocked: true` or `mapExpansionUnlocked: true` on account creation or profile update. Only the verified Admin can toggle those fields.
3. **Payment Integrity**: Users can only create `payment_requests` with `status == 'pending'`, `userId == request.auth.uid`, and `userEmail == request.auth.token.email`. Only the verified Admin can transition `status` to `'approved'` or `'rejected'`.
4. **Advanced Outfit Enforcement**: Pets in `/users/{userId}/pets/{petId}` cannot equip outfits other than `'padrao'` unless `users/{userId}.advancedToolsUnlocked == true` or the actor is Admin.
5. **Expanded Map Enforcement**: Players in `/village_presence/{userId}` cannot enter expanded zones (`'vale'`, `'praia'`, `'reserva'`) unless `users/{userId}.mapExpansionUnlocked == true` and `users/{userId}.level >= 3`, or the actor is Admin.
6. **Temporal Integrity**: `createdAt` and `updatedAt` MUST equal `request.time`; `createdAt` is immutable.
7. **Verified Identity**: All authenticated writes require `request.auth.token.email_verified == true`.

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated read/write on `/users/u1`.
2. Non-verified email user (`email_verified: false`) writing `/users/u1` even with matching admin email.
3. Non-owner reading `/users/u2` (PII leak attempt).
4. Blanket `list` query on `/users` by a regular user.
5. User creating `/users/u1` with `advancedToolsUnlocked: true` or `mapExpansionUnlocked: true`.
6. User updating `/users/u1` with `affectedKeys` including `advancedToolsUnlocked` or `mapExpansionUnlocked`.
7. User updating `/users/u1` with a shadow field `isAdmin: true` or `vip: true`.
8. User creating `/payment_requests/req1` with `status: 'approved'` instead of `'pending'`.
9. User updating their own `/payment_requests/req1` to `status: 'approved'`.
10. User equipping `outfit: 'coroa_real'` on `/users/u1/pets/p1` while `advancedToolsUnlocked == false`.
11. User moving into `zone: 'vale'` on `/village_presence/u1` while `mapExpansionUnlocked == false`.
12. User injecting oversized (>128 chars) or invalid document IDs (`bad/id$1`) or forging `createdAt != request.time`.
