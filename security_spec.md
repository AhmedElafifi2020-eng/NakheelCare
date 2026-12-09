# NakheelCare Security Specification

## Data Invariants
1. Every document in `farms`, `reports`, and `irrigationLogs` MUST carry `ownerUid == request.auth.uid` and only be readable/writable by that verified user (`request.auth.token.email_verified == true`).
2. Every `reports` and `irrigationLogs` document MUST reference an existing `farmId` in `/farms/{farmId}` whose `ownerUid == request.auth.uid`.
3. Every string, array, and numeric field MUST obey strict type and size limits (`thumbnail <= 150000`, `symptoms.size() <= 20`, `name <= 100`, `aiAdvice <= 2000`).
4. Server timestamps (`createdAt == request.time`, `updatedAt == request.time`) MUST be enforced on write, and `ownerUid`, `farmId`, and `createdAt` MUST be immutable after creation.
5. `allow list` MUST explicitly filter by `resource.data.ownerUid == request.auth.uid` so no user can scrape another farmer's records.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/farms/{farmId}` -> `PERMISSION_DENIED`
2. Unverified email (`email_verified: false`) attempting create in `/farms/{farmId}` -> `PERMISSION_DENIED`
3. Identity spoofing: `ownerUid` set to another user's UID on `create` -> `PERMISSION_DENIED`
4. Shadow field injection (`isVerified: true`) on `/farms/{farmId}` create -> `PERMISSION_DENIED`
5. Path variable poisoning: 200-char or slash-containing `{farmId}` -> `PERMISSION_DENIED`
6. Orphaned report: creating `/reports/{reportId}` with non-existent `farmId` -> `PERMISSION_DENIED`
7. Cross-tenant report: creating `/reports/{reportId}` pointing to another user's `farmId` -> `PERMISSION_DENIED`
8. Thumbnail payload bombing: `thumbnail` > 150,000 chars on `/reports/{reportId}` -> `PERMISSION_DENIED`
9. Invalid severity enum (`aiSeverity: "critical"`) on `/reports/{reportId}` -> `PERMISSION_DENIED`
10. Client-forged timestamp (`createdAt` != `request.time`) on create -> `PERMISSION_DENIED`
11. Immutable field tampering: changing `ownerUid` or `createdAt` on `/farms/{farmId}` update -> `PERMISSION_DENIED`
12. Blanket query scraping: listing `/irrigationLogs` without `ownerUid == request.auth.uid` filter -> `PERMISSION_DENIED`
