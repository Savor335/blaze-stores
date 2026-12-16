# Blaze Store Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & PII Isolation**: `/users/{userId}` and all subcollections (`/orders`, `/wishlist`) contain customer PII (`email`, `phone`, `shippingAddress`). Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read or write them. Listing `/users` is strictly forbidden.
2. **Master Gate**: Every read, list, create, or delete in `/users/{userId}/orders/{orderId}` and `/users/{userId}/wishlist/{productId}` requires the parent `/users/{userId}` document to exist (and `userId` in data to match `request.auth.uid`).
3. **Immutable Order Receipts**: Orders are created with `status == 'Confirmed'`, `totalNgn == subtotalNgn + deliveryFeeNgn`, bounded `items` (1–25), and server timestamps (`request.time`). Client-side order mutation or deletion is forbidden.
4. **Shadow Field & Type Enforcement**: Every write requires exact key allowlists (`hasAll` + `hasOnly`), strict string `.size()` bounds, regex-validated IDs/order numbers, and `affectedKeys().hasOnly(...)` on profile updates.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read/create on `/users/u1`.
2. Unverified email token (`email_verified: false`) writing to `/users/u1`.
3. Cross-user `get` or `list` on `/users/u2/orders`.
4. User `u1` creating `/users/u1/orders/o1` with `userId: 'u2'` (identity spoofing).
5. Creating `/users/u1` with an extra shadow field `isAdmin: true` or `role: 'admin'`.
6. Updating `/users/u1` to mutate immutable `uid` or `createdAt`.
7. Creating an order with `totalNgn: 1` when `subtotalNgn: 50000` (arithmetic integrity bypass).
8. Creating an order directly with `status: 'Delivered'` (state shortcutting).
9. Injecting a 2KB oversized string into `orderId` or `productId` (ID poisoning).
10. Creating an order with `items: []` or > 25 items or malformed `items[0]` (array guard bypass).
11. Spoofing `createdAt` or `updatedAt` with a client-supplied past timestamp instead of `request.time`.
12. Deleting or tampering with an existing order receipt at `/users/u1/orders/o1`.
