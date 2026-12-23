# SiliconBench Security Specification

## 1. Data Invariants
1. A `Part` document contains zero PII and strictly typed numeric stock bounds (`stock >= 0`, `reserved >= 0`).
2. A non-admin verified buyer may ONLY mutate `['stock', 'reserved', 'updatedAt']` on `/parts/{partId}`, strictly decrementing `stock` and incrementing `reserved` by the exact same positive delta (conserving total physical units).
3. Only a verified Admin (`shobowalejoseph7@gmail.com` with `email_verified == true` OR `/admins/{uid}` marker) may create/delete parts, restock, adjust stock, or edit prices/specs.
4. Every `Order` contains shipping PII and is strictly readable only by `buyerId == request.auth.uid` or verified Admin.
5. `Order.totalCents == Order.subtotalCents + Order.shippingCents`, `buyerId == request.auth.uid`, and `buyerEmail == request.auth.token.email` on creation.
6. Order line items live in `/orders/{orderId}/items/{itemId}` (no unbounded arrays), require the referenced `parts/{partId}` to exist, verify `lineTotalCents == unitPriceCents * quantity`, and are immutable after creation.
7. Once an `Order` reaches terminal state `'delivered'` or `'cancelled'`, non-admin users cannot update it.
8. `StockMovement` documents are strictly append-only (`update` and `delete` denied), enforce `delta != 0`, and non-admin buyers may only log `'order_reserve'` movements with `delta < 0` and `actorId == request.auth.uid`.
9. `/admins/{uid}` is never client-writable.

## 2. Dirty Dozen Attack Payloads
1. **Identity Spoofing on Order**: Authenticated user `alice` creates `/orders/ord1` with `buyerId: "bob"`. -> `PERMISSION_DENIED`
2. **Email Spoofing Admin**: User with `email: "shobowalejoseph7@gmail.com"` and `email_verified: false` tries to create `/parts/p1`. -> `PERMISSION_DENIED`
3. **Shadow Field Injection on Part**: Admin creates `/parts/p1` with extra field `isFeatured: true`. -> `PERMISSION_DENIED`
4. **Fake Stock Inflation by Buyer**: Buyer updates `/parts/p1` setting `stock: existing.stock + 50`. -> `PERMISSION_DENIED`
5. **Unbalanced Reserve Mutation by Buyer**: Buyer decrements `stock` by 2 on `/parts/p1` without incrementing `reserved` by 2. -> `PERMISSION_DENIED`
6. **Price Tampering by Buyer**: Buyer updates `priceCents: 100` on `/parts/p1`. -> `PERMISSION_DENIED`
7. **PII Leak via Order Get**: User `alice` tries to `get` `/orders/bobOrder` where `buyerId == "bob"`. -> `PERMISSION_DENIED`
8. **Blanket Order List Scraping**: User `alice` queries `/orders` without `where("buyerId", "==", alice.uid)`. -> `PERMISSION_DENIED`
9. **Line Item Math Tampering**: Buyer creates `/orders/ord1/items/i1` with `unitPriceCents: 1000, quantity: 3, lineTotalCents: 100`. -> `PERMISSION_DENIED`
10. **Terminal State Mutation**: Buyer updates `/orders/ord1` from `status: "delivered"` back to `status: "confirmed"`. -> `PERMISSION_DENIED`
11. **Audit Log Deletion**: Admin or buyer attempts to delete `/stockMovements/m1`. -> `PERMISSION_DENIED`
12. **ID Poisoning**: User creates `/orders/<1500 char string>` with spaces and slashes. -> `PERMISSION_DENIED`
