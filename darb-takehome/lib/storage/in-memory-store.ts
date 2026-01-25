import dummyCorrectionsData from '../data/dummy-corrections.json';

interface DummyCorrectionData {
  merchantName: string;
  merchantNameNormalized: string;
  originalMcc: number | null;
  correctedCategory: string;
  confidence: string;
  reasoning?: string;
  usageCount: number;
}

const dummyCorrections = dummyCorrectionsData as DummyCorrectionData[];

export interface MerchantCorrection {
  id: number;
  merchantName: string;
  merchantNameNormalized: string;
  originalMcc: number | null;
  correctedCategory: string;
  confidence: 'high' | 'medium' | 'low';
  reasoning?: string;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

class InMemoryCorrectionStore {
  private corrections: Map<string, MerchantCorrection> = new Map();
  private nextId = 1;

  constructor() {
    // Load dummy data on initialization
    this.loadDummyData();
  }

  private loadDummyData(): void {
    dummyCorrections.forEach((correction) => {
      const normalized = correction.merchantNameNormalized.toLowerCase().trim();
      this.corrections.set(normalized, {
        id: this.nextId++,
        merchantName: correction.merchantName,
        merchantNameNormalized: normalized,
        originalMcc: correction.originalMcc,
        correctedCategory: correction.correctedCategory,
        confidence: correction.confidence as 'high' | 'medium' | 'low',
        reasoning: correction.reasoning,
        usageCount: correction.usageCount,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });
  }

  findUnique(normalizedName: string): MerchantCorrection | null {
    return this.corrections.get(normalizedName) ?? null;
  }

  upsert(
    normalizedName: string,
    data: {
      merchantName: string;
      originalMcc?: number | null;
      correctedCategory: string;
      confidence: 'high' | 'medium' | 'low';
      reasoning?: string;
    },
  ): MerchantCorrection {
    const existing = this.corrections.get(normalizedName);

    if (existing) {
      // Update existing
      const updated: MerchantCorrection = {
        ...existing,
        merchantName: data.merchantName,
        originalMcc: data.originalMcc ?? existing.originalMcc,
        correctedCategory: data.correctedCategory,
        confidence: data.confidence,
        reasoning: data.reasoning,
        updatedAt: new Date(),
      };
      this.corrections.set(normalizedName, updated);
      return updated;
    } else {
      // Create new
      const created: MerchantCorrection = {
        id: this.nextId++,
        merchantName: data.merchantName,
        merchantNameNormalized: normalizedName,
        originalMcc: data.originalMcc ?? null,
        correctedCategory: data.correctedCategory,
        confidence: data.confidence,
        reasoning: data.reasoning,
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.corrections.set(normalizedName, created);
      return created;
    }
  }

  update(id: number, data: { usageCount?: { increment: number } }): MerchantCorrection | null {
    for (const correction of this.corrections.values()) {
      if (correction.id === id) {
        const updated: MerchantCorrection = {
          ...correction,
          usageCount: data.usageCount
            ? correction.usageCount + data.usageCount.increment
            : correction.usageCount,
          updatedAt: new Date(),
        };
        this.corrections.set(correction.merchantNameNormalized, updated);
        return updated;
      }
    }
    return null;
  }

  getAll(): MerchantCorrection[] {
    return Array.from(this.corrections.values());
  }

  clear(): void {
    this.corrections.clear();
    this.nextId = 1;
    this.loadDummyData();
  }
}

// Singleton instance
const store = new InMemoryCorrectionStore();

export default store;
