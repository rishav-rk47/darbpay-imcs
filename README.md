# 🏷️ Intelligent Merchant Classification Service

> Fixes wrong card-transaction categories caused by misconfigured POS terminals, using stored corrections, Arabic-aware name matching and amount heuristics, with a fallback to static MCC mapping.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_7-2D3748?style=flat-square&logo=prisma&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-C21325?style=flat-square&logo=jest&logoColor=white)

## The problem

Spend-management platforms categorize card transactions using the **Merchant Category Code (MCC)** sent by the POS terminal. In Saudi Arabia these codes are often wrong. For example, a fuel station may be registered as a *grocery* or *miscellaneous* store. This breaks fleet and expense reporting, because fuel spend ends up in the wrong bucket.

## The approach

The service runs a **classification pipeline in priority order** and returns a category, a confidence level and a readable reason:

```mermaid
flowchart LR
    A[Transaction<br/>MCC · name · amount · currency] --> B{Stored<br/>correction?}
    B -- yes --> R1[✅ High confidence]
    B -- no --> C{Name matches<br/>known patterns?}
    C -- "yes + fuel-like amount" --> R1
    C -- yes --> R2[🟡 Medium confidence]
    C -- no --> D{Ambiguous MCC +<br/>fuel-like amount?}
    D -- yes --> R2
    D -- no --> E[MCC fallback] --> R3[⚪ Low confidence]
```

| Priority | Strategy | Details |
|---|---|---|
| 1 | **Stored corrections** | Manual overrides keyed by normalized merchant name; `usageCount` tracks how often each override is applied |
| 2 | **Name pattern matching** | Saudi brands (SASCO, Naft, Petromin, Panda, Othaim, Tamimi) plus Arabic keywords (محطة, بنزين, بنده, العثيم) |
| 3 | **Amount heuristics** | Fuel-like SAR amounts (50–500) move ambiguous MCCs to `service_stations` |
| 4 | **MCC fallback** | Static mapping covering 30+ MCC categories |

## Example

```ts
const service = new MerchantClassificationService();

await service.classifyMerchant({
  mcc: 5411,                         // POS says "grocery"...
  merchantName: 'SASCO Fuel Station Riyadh',
  amount: 200,
  currency: 'SAR',
  transactionDate: new Date(),
});
// → {
//     originalMcc: 5411,
//     suggestedCategory: 'service_stations',
//     confidence: 'high',
//     reasoning: 'Merchant name matched known patterns. Transaction amount is typical for this category in SAR.'
//   }
```

## Highlights

- **Input validation** with Zod schemas on every classification request
- **Explainable results:** every decision includes a `reasoning` string so operators can audit it
- **Unicode-safe normalization** for Arabic merchant names
- **Pluggable storage:** in-memory store for the demo, with a Prisma/PostgreSQL schema ready for production
- **API routes** for `/api/classify` and `/api/corrections`
- **Unit tests** (Jest + ts-jest) covering corrections, MCC fallback, name patterns, amount heuristics and Arabic names

## Getting started

```bash
cd darb-takehome
npm install
npm run dev       # http://localhost:3000
npx jest          # run the test suite
```

## Docs

- [Technical specification](darb-takehome/TECH_SPEC.md)
- [Implementation notes & decisions](darb-takehome/IMPLEMENTATION.md)
- [Flow diagrams](darb-takehome/FLOW_DIAGRAMS.md)
- [API testing guide](darb-takehome/API_TESTING.md)

## Roadmap

- Fuzzy (trigram) matching for merchant-name variations and typos
- Time-of-day signals (24/7 stations vs. daytime stores)
- Confidence-calibration metrics and analytics
- ML model trained on accumulated corrections
