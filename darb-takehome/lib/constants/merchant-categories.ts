/**
 * Merchant Category Codes (MCC) mapping
 * Maps MCC codes to category keys
 */
export const MERCHANT_CATEGORY_CODES: Record<number, string> = {
    // Fuel & Automotive
    5541: 'service_stations',
    5542: 'automated_fuel_dispensers',
    5983: 'fuel_dealers',
  
    // Grocery & Food
    5411: 'grocery_stores_supermarkets',
    5462: 'bakeries',
    5812: 'restaurants',
    5814: 'fast_food_restaurants',
  
    // Convenience
    5331: 'variety_stores',
    5499: 'misc_food_stores',
  
    // Vehicle Services
    5511: 'car_dealers',
    5521: 'used_car_dealers',
    5531: 'auto_parts_stores',
    5533: 'automotive_parts_accessories',
    7538: 'auto_service_shops',
  
    // Lodging & Travel
    3501: 'hotel_motel_inns',
    4111: 'local_and_suburban_transportation',
    4121: 'taxicabs_limousines',
    4511: 'airlines_air_carriers',
    4722: 'travel_agencies',
  
    // Retail & General Merchandise
    5311: 'department_stores',
    5399: 'misc_general_merchandise',
    5651: 'family_clothing_stores',
    5732: 'electronics_stores',
    5943: 'stationery_office_supplies',
  
    // Services & Utilities
    4814: 'telecommunication_services',
    4899: 'cable_satellite_other_pay_tv',
    4900: 'utilities',
    6300: 'insurance_sales_underwriting',
  
    // Government, Education & Healthcare
    8211: 'elementary_secondary_schools',
    8220: 'colleges_universities',
    8398: 'charitable_social_service_orgs',
    8062: 'hospitals',
    8099: 'health_practitioners_medical_services',
  };
  
  export function getCategoryFromMcc(mcc: number | null): string {
    if (!mcc) return 'miscellaneous';
    return MERCHANT_CATEGORY_CODES[mcc] || 'miscellaneous';
  }
  
  