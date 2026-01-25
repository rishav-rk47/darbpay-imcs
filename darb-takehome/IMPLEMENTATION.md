## Approach

- Implemented a Prisma-backed `MerchantClassificationService` with Zod-validated `TransactionContext`, using:
  - Stored corrections (single source of truth with normalized merchant names).
  - Pattern matching on well-known Saudi brands and Arabic keywords.
  - Amount-based heuristics for fuel-like spend in SAR.
  - Static MCC mapping as a safe fallback.

## Key Decisions

- **Prisma model**: `MerchantClassificationCorrection` uses a normalized name (`merchantNameNormalized`) as a unique key and tracks `usageCount` to understand how often a correction is applied.
- **Heuristic priority**: Stored corrections win first, then name/amount heuristics, then MCC mapping. This mirrors how operators would expect overrides to behave.
- **Arabic support**: Added common Arabic tokens for fuel and grocery (e.g. "محطة", "بنزين", "بنده", "العثيم") into the name heuristics.

## Assumptions

- Fuel-like transactions in Saudi Riyal typically fall in the 50–500 SAR range, which is used for heuristics.
- Time-of-day heuristics are omitted for brevity; amount + name patterns already cover realistic fleet scenarios for this exercise.
- SQLite is sufficient as the backing store for this take-home and works well with Prisma 7's new `prisma.config.ts`.

## Possible Improvements

- Add fuzzy matching (e.g. using trigram similarity) for merchant names to tolerate typos and spacing differences.
- Persist and surface confidence calibration metrics (e.g. how often overrides disagree with raw MCC).
- Incorporate time-of-day and day-of-week into heuristics, especially to distinguish 24/7 stations from daytime-only stores.
- Expose a simple API route and UI to submit test transactions and corrections via the Next.js app.

