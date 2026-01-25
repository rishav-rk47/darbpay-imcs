import { z } from 'zod';
import inMemoryStore from '../storage/in-memory-store';
import { getCategoryFromMcc } from '../constants/merchant-categories';

export type MerchantClassificationConfidence = 'high' | 'medium' | 'low';

export interface MerchantClassificationResult {
  originalMcc: number | null;
  suggestedCategory: string;
  confidence: MerchantClassificationConfidence;
  reasoning?: string;
}

export interface TransactionContext {
  mcc: number | null;
  merchantName: string;
  amount: number;
  currency: string;
  transactionDate: Date;
}

const transactionContextSchema = z.object({
  mcc: z.number().int().positive().nullable(),
  merchantName: z.string().min(1),
  amount: z.number().nonnegative(),
  currency: z.string().min(1),
  transactionDate: z.date(),
});

function normalizeMerchantName(name: string): string {
  return name.trim().toLowerCase();
}

function looksLikeFuelAmount(amount: number, currency: string): boolean {
  if (currency.toUpperCase() !== 'SAR') return false;
  return amount >= 50 && amount <= 500;
}

function inferCategoryFromName(merchantName: string): string | null {
  const normalized = normalizeMerchantName(merchantName);

  const fuelKeywords = [
    'sasco',
    'naft',
    'petromin',
    'petrol',
    'fuel',
    'gas station',
    'gasstation',
    'station',
    'محطة',
    'بنزين',
  ];

  if (fuelKeywords.some((keyword) => normalized.includes(keyword))) {
    return 'service_stations';
  }

  const groceryKeywords = ['panda', 'othaim', 'tamimi', 'hypermarket', 'supermarket', 'بنده', 'العثيم'];

  if (groceryKeywords.some((keyword) => normalized.includes(keyword))) {
    return 'grocery_stores_supermarkets';
  }

  return null;
}

export class MerchantClassificationService {
  /**
   * Classify a merchant based on transaction context
   * Uses multiple strategies to improve upon raw MCC codes
   */
  async classifyMerchant(context: TransactionContext): Promise<MerchantClassificationResult> {
    const parsed = transactionContextSchema.parse(context);
    const normalizedName = normalizeMerchantName(parsed.merchantName);

    // 1. Stored correction has highest priority
    const stored = inMemoryStore.findUnique(normalizedName);

    if (stored) {
      inMemoryStore.update(stored.id, { usageCount: { increment: 1 } });

      return {
        originalMcc: stored.originalMcc ?? parsed.mcc,
        suggestedCategory: stored.correctedCategory,
        confidence: stored.confidence as MerchantClassificationConfidence,
        reasoning: stored.reasoning ?? 'Used stored manual correction for this merchant.',
      };
    }

    const reasoningParts: string[] = [];
    let confidence: MerchantClassificationConfidence = 'low';

    // 2. Name-based heuristics
    const nameCategory = inferCategoryFromName(parsed.merchantName);
    if (nameCategory) {
      reasoningParts.push('Merchant name matched known patterns.');
      if (looksLikeFuelAmount(parsed.amount, parsed.currency)) {
        reasoningParts.push('Transaction amount is typical for this category in SAR.');
        confidence = 'high';
      } else {
        confidence = 'medium';
      }

      return {
        originalMcc: parsed.mcc,
        suggestedCategory: nameCategory,
        confidence,
        reasoning: reasoningParts.join(' '),
      };
    }

    // 3. Amount-based heuristic for fuel if MCC is ambiguous
    if (looksLikeFuelAmount(parsed.amount, parsed.currency)) {
      reasoningParts.push('Transaction amount range suggests a fuel purchase in SAR.');
      const mccCategory = getCategoryFromMcc(parsed.mcc);
      if (mccCategory === 'miscellaneous' || mccCategory === 'misc_food_stores') {
        reasoningParts.push('MCC was ambiguous, upgrading to fuel category.');
        confidence = 'medium';
        return {
          originalMcc: parsed.mcc,
          suggestedCategory: 'service_stations',
          confidence,
          reasoning: reasoningParts.join(' '),
        };
      }
    }

    // 4. Fallback to MCC mapping
    const fallbackCategory = getCategoryFromMcc(parsed.mcc);
    reasoningParts.push('Falling back to static MCC mapping.');

    return {
      originalMcc: parsed.mcc,
      suggestedCategory: fallbackCategory,
      confidence,
      reasoning: reasoningParts.join(' '),
    };
  }

  /**
   * Store a manual correction for learning
   */
  async recordCorrection(
    merchantName: string,
    originalMcc: number | null,
    correctedCategory: string,
    reasoning?: string,
    confidence: MerchantClassificationConfidence = 'high',
  ): Promise<void> {
    const name = merchantName.trim();
    if (!name) {
      throw new Error('merchantName is required');
    }

    const normalizedName = normalizeMerchantName(name);

    inMemoryStore.upsert(normalizedName, {
      merchantName: name,
      originalMcc: originalMcc ?? null,
      correctedCategory,
      confidence,
      reasoning,
    });
  }

  /**
   * Check if we have a stored correction for this merchant
   */
  async findStoredCorrection(merchantName: string): Promise<string | null> {
    const name = merchantName.trim();
    if (!name) {
      return null;
    }

    const normalizedName = normalizeMerchantName(name);

    const correction = inMemoryStore.findUnique(normalizedName);

    return correction ? correction.correctedCategory : null;
  }
}

