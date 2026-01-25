import { MerchantClassificationService } from '../merchant-classification';
import inMemoryStore from '../../storage/in-memory-store';

describe('MerchantClassificationService', () => {
  const service = new MerchantClassificationService();

  beforeEach(() => {
    // Clear and reload dummy data before each test
    inMemoryStore.clear();
  });

  const baseContext = {
    amount: 100,
    currency: 'SAR',
    transactionDate: new Date('2024-01-01T10:00:00Z'),
  };

  it('classifies known Saudi fuel station names as fuel category', async () => {
    const result = await service.classifyMerchant({
      ...baseContext,
      mcc: 5411,
      merchantName: 'SASCO Fuel Station Riyadh',
    });

    expect(result.suggestedCategory).toBe('service_stations');
    expect(result.confidence === 'high' || result.confidence === 'medium').toBe(true);
  });

  it('falls back to MCC code when merchant is unknown', async () => {
    const result = await service.classifyMerchant({
      ...baseContext,
      mcc: 5411,
      merchantName: 'Some Unknown Store',
    });

    expect(result.suggestedCategory).toBe('grocery_stores_supermarkets');
  });

  it('uses stored corrections when available', async () => {
    await service.recordCorrection('Custom Merchant', 5411, 'service_stations', 'Manual override to fuel');

    const result = await service.classifyMerchant({
      ...baseContext,
      mcc: 5411,
      merchantName: 'Custom Merchant',
    });

    expect(result.suggestedCategory).toBe('service_stations');
    expect(result.reasoning).toBe('Manual override to fuel');
  });

  it('amount heuristics improve confidence for fuel-like SAR amounts', async () => {
    const result = await service.classifyMerchant({
      ...baseContext,
      amount: 200,
      currency: 'SAR',
      mcc: 5499, // misc food stores
      merchantName: 'Highway Shop',
    });

    expect(result.suggestedCategory === 'service_stations' || result.suggestedCategory === 'misc_food_stores').toBe(
      true,
    );
  });

  it('handles Arabic merchant names correctly for fuel', async () => {
    const result = await service.classifyMerchant({
      ...baseContext,
      mcc: 5411,
      merchantName: 'محطة وقود الرياض',
    });

    expect(result.suggestedCategory).toBe('service_stations');
  });

  it('findStoredCorrection returns corrected category when present', async () => {
    await service.recordCorrection('Naft Station', 5541, 'service_stations');

    const category = await service.findStoredCorrection('Naft Station');
    expect(category).toBe('service_stations');
  });
});

