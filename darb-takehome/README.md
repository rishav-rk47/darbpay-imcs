# Darb Take-Home: Merchant Classification Service

An intelligent merchant classification service that improves upon static Merchant Category Code (MCC) mapping by using transaction context, pattern matching, and stored corrections to better classify merchants in Saudi Arabia.

## Prerequisites

- **Node.js** 18.x or higher
- **npm** 9.x or higher (or yarn/pnpm)
- **Git** (for cloning the repository)

## Installation

1. **Clone the repository** (or navigate to the project directory):
   ```bash
   cd darb-takehome
   ```

2. **Install dependencies**:
   ```bash
   npm install
   npm install prisma @prisma/client
   npm install prisma --save-dev
   npx prisma
   npx prisma generate
   npm install pg @prisma/adapter-pg
   npm install --save-dev @types/pg 
   npm run build   
   npm start    
   ```

That's it! The project uses **in-memory storage** with pre-loaded dummy data, so no database setup is required. The service automatically loads merchant corrections from `lib/data/dummy-corrections.json` on startup.

## Running the Project

### Development Server

Start the Next.js development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

### Production Build

Build the application for production:

```bash
npm run build
npm start
```

## Running Tests

Run the Jest test suite:

```bash
npx jest
```

To run tests in watch mode:

```bash
npx jest --watch
```

To run tests with coverage:

```bash
npx jest --coverage
```

### Test Coverage

The test suite includes:
- ✅ Classification of known Saudi fuel station names
- ✅ Fallback to MCC code for unknown merchants
- ✅ Stored corrections lookup
- ✅ Amount-based heuristics
- ✅ Arabic merchant name handling
- ✅ Correction storage and retrieval

## Project Structure

```
darb-takehome/
├── app/                          # Next.js app directory
│   ├── layout.tsx
│   ├── page.tsx
├── lib/
│   ├── prisma.ts                 # Prisma client singleton (not used - kept for reference)
│   ├── utils.ts                  # Utility functions (cn helper)
│   ├── logger.ts                 # Logging utilities
│   ├── actions/
│   │   └── safe-action-client.ts # Next-safe-action client
│   ├── constants/
│   │   └── merchant-categories.ts # MCC code mappings (30+ categories)
│   ├── data/
│   │   └── dummy-corrections.json # Pre-loaded merchant correction data
│   ├── storage/
│   │   └── in-memory-store.ts    # In-memory storage for corrections
│   └── services/
│       ├── merchant-classification.ts  # Main classification service
│       └── __tests__/
│           └── merchant-classification.test.ts  # Unit tests
├── prisma/
│   └── schema.prisma             # Prisma schema (not used - kept for reference)
├── prisma.config.ts              # Prisma configuration (not used)
├── jest.config.ts                # Jest configuration
├── IMPLEMENTATION.md             # Implementation approach and decisions
├── TECH_SPEC.md                  # Technical specification
└── package.json
```

## Key Files

### Core Service
- **`lib/services/merchant-classification.ts`**: Main classification service with multi-strategy classification logic
- **`lib/constants/merchant-categories.ts`**: MCC code to category mapping (30+ categories)
- **`lib/storage/in-memory-store.ts`**: In-memory storage for merchant corrections
- **`lib/data/dummy-corrections.json`**: Pre-loaded dummy data with 10 sample merchant corrections

### Testing
- **`lib/services/__tests__/merchant-classification.test.ts`**: Comprehensive unit tests
- **`jest.config.ts`**: Jest configuration for TypeScript

## Usage Example

```typescript
import { MerchantClassificationService } from '@/lib/services/merchant-classification';

const service = new MerchantClassificationService();

// Classify a merchant
const result = await service.classifyMerchant({
  mcc: 5411, // Grocery store MCC (but might be misclassified)
  merchantName: 'SASCO Fuel Station Riyadh',
  amount: 200,
  currency: 'SAR',
  transactionDate: new Date(),
});

console.log(result);
// {
//   originalMcc: 5411,
//   suggestedCategory: 'service_stations',
//   confidence: 'high',
//   reasoning: 'Merchant name matched known patterns. Transaction amount is typical for this category in SAR.'
// }

// Store a manual correction
await service.recordCorrection(
  'Custom Merchant Name',
  5411,
  'service_stations',
  'Manual override - this is actually a fuel station'
);
```

## Data Storage

The project uses **in-memory storage** for merchant corrections. Data is loaded from `lib/data/dummy-corrections.json` on startup, which includes 10 pre-configured merchant corrections for common Saudi merchants.

### Dummy Data

The `dummy-corrections.json` file contains sample corrections for:
- Saudi fuel stations (SASCO, Naft, Petromin)
- Arabic merchant names (محطة وقود, بنزين)
- Grocery stores (Panda, Al-Othaim, Tamimi)
- Highway convenience stores

You can modify this file to add more corrections, or use the `recordCorrection()` method programmatically to add corrections at runtime.

**Note**: All corrections are stored in memory and will be reset when the application restarts. To persist data, you would need to implement a database solution (Prisma schema is provided for reference).

## Development Tools

### Linting

Run ESLint:

```bash
npm run lint
```

### Type Checking

TypeScript type checking is integrated into the build process. Run:

```bash
npx tsc --noEmit
```

## Troubleshooting

### Tests Failing

If tests fail, ensure all dependencies are installed:

```bash
npm install
```

The tests use in-memory storage, so no database setup is required.

## Additional Documentation

- **`IMPLEMENTATION.md`**: Detailed explanation of approach, decisions, and trade-offs
- **`TECH_SPEC.md`**: Technical specification document

## Technologies Used

- **Next.js 16** - React framework with App Router
- **TypeScript 5** - Type-safe JavaScript
- **Zod 4** - Schema validation
- **Jest 30** - Testing framework
- **Tailwind CSS 4** - Utility-first CSS framework
- **In-Memory Storage** - No database required (data loaded from JSON)

## License

This is a take-home exercise project for Darb Portal engineering assessment.
