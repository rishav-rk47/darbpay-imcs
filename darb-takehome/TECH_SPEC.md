# Technical Specification: Intelligent Merchant Classification Service

## Overview
**Problem**: Static Merchant Category Code (MCC) mapping fails in Saudi Arabia due to POS terminal misclassification (e.g., gas stations marked as convenience stores), leading to incorrect fleet management categorization.

**Solution**: Multi-strategy classification service that combines stored corrections, pattern matching, amount heuristics, and MCC fallback to improve merchant categorization accuracy.

## Architecture

### Core Service: `MerchantClassificationService`
- **Location**: `lib/services/merchant-classification.ts`
- **Dependencies**: Prisma ORM, Zod validation, MCC constants
- **Pattern**: Service class with async methods, input validation, and database persistence

### Classification Priority (Highest to Lowest)
1. **Stored Corrections** → Manual overrides from `MerchantClassificationCorrection` table
2. **Name Pattern Matching** → Saudi brand keywords (SASCO, Naft, Petromin) + Arabic terms (محطة, بنزين)
3. **Amount Heuristics** → Fuel-like transactions (50-500 SAR) upgrade ambiguous MCCs
4. **MCC Fallback** → Static mapping from 30+ MCC codes to categories

## Data Model

### `MerchantClassificationCorrection` (Prisma)
```prisma
- id: Int (PK)
- merchantName: String
- merchantNameNormalized: String (unique, lowercase, trimmed)
- originalMcc: Int?
- correctedCategory: String
- confidence: String ('high'|'medium'|'low')
- reasoning: String?
- usageCount: Int (tracks correction frequency)
- createdAt/updatedAt: DateTime
```

**Indexes**: `merchantNameNormalized` (unique), `originalMcc` (indexed)

## API Interface

### `classifyMerchant(context: TransactionContext): Promise<MerchantClassificationResult>`
**Input**: `{ mcc, merchantName, amount, currency, transactionDate }`  
**Output**: `{ originalMcc, suggestedCategory, confidence, reasoning }`  
**Validation**: Zod schema enforces non-negative amounts, required merchant name

### `recordCorrection(merchantName, originalMcc, correctedCategory, reasoning?, confidence?): Promise<void>`
**Purpose**: Store manual corrections for future lookups  
**Behavior**: Upserts by normalized merchant name, increments `usageCount` on match

### `findStoredCorrection(merchantName): Promise<string | null>`
**Purpose**: Check if correction exists without full classification

## Classification Strategies

### Name Pattern Matching
- **Fuel**: `sasco`, `naft`, `petromin`, `fuel`, `gas station`, `محطة`, `بنزين`
- **Grocery**: `panda`, `othaim`, `tamimi`, `hypermarket`, `بنده`, `العثيم`
- **Confidence**: High if amount matches heuristic, Medium otherwise

### Amount Heuristics
- **Fuel Range**: 50-500 SAR (typical Saudi fuel transaction)
- **Upgrade Logic**: Ambiguous MCCs (miscellaneous/misc_food_stores) upgraded to `service_stations` when amount matches

### Confidence Levels
- **High**: Stored correction OR name match + amount heuristic
- **Medium**: Name match OR amount heuristic upgrade
- **Low**: MCC fallback only

## Implementation Details

### Normalization
- Merchant names normalized to lowercase, trimmed for consistent matching
- Arabic text preserved in normalization (Unicode-safe)

### Error Handling
- Zod validation throws on invalid input
- Prisma errors logged via `lib/logger`
- Graceful fallback to MCC mapping on any service failure

### Testing
- **Framework**: Jest + ts-jest
- **Coverage**: 6 test cases covering stored corrections, MCC fallback, name patterns, amount heuristics, Arabic names
- **Mocking**: Prisma client mocked for isolated unit tests

## Dependencies
- `@prisma/client` (v7.x) - Database ORM
- `zod` (v3.x) - Input validation
- `date-fns` - Date utilities (future: time-of-day heuristics)

## Future Enhancements
- Fuzzy matching (trigram similarity) for merchant name variations
- Time-of-day patterns (24/7 stations vs daytime stores)
- Confidence calibration metrics and analytics
- REST API endpoint for testing and corrections UI
- Machine learning model for pattern recognition

## Performance Considerations
- Database queries optimized with unique index on `merchantNameNormalized`
- Single query for stored correction lookup
- In-memory pattern matching (no external API calls)
- Suitable for high-volume transaction processing
