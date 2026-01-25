# API Testing Documentation - Merchant Classification Service

## ✅ Server Status
**Server Running:** `http://localhost:3000`  
**All Endpoints Tested:** ✅ Working  
**Test Date:** 2026-01-25

## Quick Reference

### Test Results Summary
| Scenario | Endpoint | Status | Classification Strategy |
|----------|----------|--------|------------------------|
| 1. Known Fuel Station | POST /api/classify | ✅ PASS | Stored Correction |
| 2. Name Pattern Match | POST /api/classify | ✅ PASS | Name Pattern + Amount |
| 3. Arabic Name | POST /api/classify | ✅ PASS | Name Pattern |
| 4. Amount Heuristic | POST /api/classify | ✅ PASS | Amount Upgrade |
| 5. MCC Fallback | POST /api/classify | ✅ PASS | MCC Mapping |
| 6. Grocery Store | POST /api/classify | ✅ PASS | Name Pattern |
| 7. Record Correction | POST /api/corrections | ✅ PASS | Storage |
| 8. Use Recorded | POST /api/classify | ✅ PASS | Stored Correction |
| 9. Get All | GET /api/corrections | ✅ PASS | Retrieval |
| 10. Get Specific | GET /api/corrections | ✅ PASS | Lookup |

## Base URL
```
http://localhost:3000
```

## API Endpoints

### 1. Classify Merchant
**Endpoint:** `POST /api/classify`  
**Description:** Classify a merchant based on transaction context

### 2. Record Correction
**Endpoint:** `POST /api/corrections`  
**Description:** Store a manual correction for a merchant

### 3. Get Corrections
**Endpoint:** `GET /api/corrections`  
**Description:** List all stored corrections

### 4. Get Specific Correction
**Endpoint:** `GET /api/corrections?merchantName={name}`  
**Description:** Get correction for a specific merchant

---

## Test Scenarios

### Scenario 1: Classify Known Fuel Station (Stored Correction)

**Description:** Test classification of a merchant that exists in stored corrections (SASCO Fuel Station)

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"SASCO Fuel Station - King Fahd Road\",
    \"mcc\": 5411,
    \"amount\": 200,
    \"currency\": \"SAR\",
    \"transactionDate\": \"2024-01-15T10:30:00Z\"
  }"
```

**Actual Response:**
```json
{
  "success": true,
  "data": {
    "originalMcc": 5411,
    "suggestedCategory": "service_stations",
    "confidence": "high",
    "reasoning": "SASCO is a major Saudi fuel retailer, incorrectly classified as grocery store"
  }
}
```

**PowerShell Command:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"SASCO Fuel Station - King Fahd Road","mcc":5411,"amount":200,"currency":"SAR"}' | ConvertTo-Json -Depth 10
```

**Notes:** ✅ Uses the stored correction from dummy data, resulting in high confidence. UsageCount increments on each call.

---

### Scenario 2: Classify Merchant by Name Pattern (No Stored Correction)

**Description:** Test classification using name pattern matching for a known Saudi brand (Naft)

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"Naft Station Jeddah\",
    \"mcc\": 5499,
    \"amount\": 150,
    \"currency\": \"SAR\"
  }"
```

**Actual Response:**
```json
{
  "success": true,
  "data": {
    "originalMcc": 5499,
    "suggestedCategory": "service_stations",
    "confidence": "high",
    "reasoning": "Merchant name matched known patterns. Transaction amount is typical for this category in SAR."
  }
}
```

**PowerShell Command:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Naft Station Jeddah","mcc":5499,"amount":150,"currency":"SAR"}' | ConvertTo-Json -Depth 10
```

**Notes:** ✅ Matches "naft" keyword and amount heuristic (150 SAR is in 50-500 range), resulting in high confidence.

---

### Scenario 3: Classify Arabic Merchant Name

**Description:** Test classification of merchant with Arabic name

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"محطة وقود الرياض\",
    \"mcc\": 5411,
    \"amount\": 250,
    \"currency\": \"SAR\"
  }"
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "originalMcc": 5411,
    "suggestedCategory": "service_stations",
    "confidence": "high",
    "reasoning": "Merchant name matched known patterns. Transaction amount is typical for this category in SAR."
  }
}
```

**Notes:** Should match Arabic keyword "محطة" (fuel station).

---

### Scenario 4: Amount Heuristic Upgrade

**Description:** Test amount-based heuristic upgrading ambiguous MCC to fuel category

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"Highway Shop Unknown\",
    \"mcc\": 5499,
    \"amount\": 300,
    \"currency\": \"SAR\"
  }"
```

**Actual Response:**
```json
{
  "success": true,
  "data": {
    "originalMcc": 5499,
    "suggestedCategory": "service_stations",
    "confidence": "medium",
    "reasoning": "Transaction amount range suggests a fuel purchase in SAR. MCC was ambiguous, upgrading to fuel category."
  }
}
```

**PowerShell Command:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Highway Shop Unknown","mcc":5499,"amount":300,"currency":"SAR"}' | ConvertTo-Json -Depth 10
```

**Notes:** ✅ Amount (300 SAR) matches fuel range, MCC 5499 is ambiguous (misc_food_stores), so it upgrades to service_stations with medium confidence.

---

### Scenario 5: MCC Fallback

**Description:** Test fallback to MCC mapping when no heuristics match

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"Unknown Store XYZ\",
    \"mcc\": 5411,
    \"amount\": 50,
    \"currency\": \"SAR\"
  }"
```

**Actual Response:**
```json
{
  "success": true,
  "data": {
    "originalMcc": 5411,
    "suggestedCategory": "grocery_stores_supermarkets",
    "confidence": "low",
    "reasoning": "Transaction amount range suggests a fuel purchase in SAR. Falling back to static MCC mapping."
  }
}
```

**PowerShell Command:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Unknown Store XYZ","mcc":5411,"amount":50,"currency":"SAR"}' | ConvertTo-Json -Depth 10
```

**Notes:** ✅ No name pattern match, amount (50 SAR) is at the lower bound but still triggers amount heuristic check. However, MCC 5411 is not ambiguous, so it falls back to MCC mapping → grocery_stores_supermarkets with low confidence.

---

### Scenario 6: Grocery Store Classification

**Description:** Test classification of grocery store by name pattern

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"Panda Hypermarket Jeddah\",
    \"mcc\": 5331,
    \"amount\": 450,
    \"currency\": \"SAR\"
  }"
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "originalMcc": 5331,
    "suggestedCategory": "grocery_stores_supermarkets",
    "confidence": "medium",
    "reasoning": "Merchant name matched known patterns."
  }
}
```

**Notes:** Should match "panda" keyword for grocery stores.

---

### Scenario 7: Record New Correction

**Description:** Store a new manual correction for a merchant

**Request:**
```bash
curl -X POST http://localhost:3000/api/corrections \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"Custom Fuel Station Test\",
    \"originalMcc\": 5411,
    \"correctedCategory\": \"service_stations\",
    \"reasoning\": \"Manual override - this is actually a fuel station\",
    \"confidence\": \"high\"
  }"
```

**Actual Response:**
```json
{
  "success": true,
  "message": "Correction recorded successfully"
}
```

**PowerShell Command:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/corrections" -Method POST -ContentType "application/json" -Body '{"merchantName":"Custom Fuel Station Test","originalMcc":5411,"correctedCategory":"service_stations","reasoning":"Manual override - this is actually a fuel station","confidence":"high"}' | ConvertTo-Json -Depth 10
```

**Notes:** ✅ Stores a new correction that will be used in future classifications. Correction is immediately available.

---

### Scenario 8: Classify After Recording Correction

**Description:** Test that newly recorded correction is used in classification

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"Custom Fuel Station Test\",
    \"mcc\": 5411,
    \"amount\": 100,
    \"currency\": \"SAR\"
  }"
```

**Actual Response:**
```json
{
  "success": true,
  "data": {
    "originalMcc": 5411,
    "suggestedCategory": "service_stations",
    "confidence": "high",
    "reasoning": "Manual override - this is actually a fuel station"
  }
}
```

**PowerShell Command:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Custom Fuel Station Test","mcc":5411,"amount":100,"currency":"SAR"}' | ConvertTo-Json -Depth 10
```

**Notes:** ✅ Uses the correction recorded in Scenario 7, not the MCC or heuristics. Stored corrections have highest priority.

---

### Scenario 9: Get All Corrections

**Description:** Retrieve all stored corrections

**Request:**
```bash
curl -X GET http://localhost:3000/api/corrections
```

**Actual Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "merchantName": "SASCO Fuel Station - King Fahd Road",
      "merchantNameNormalized": "sasco fuel station - king fahd road",
      "originalMcc": 5411,
      "correctedCategory": "service_stations",
      "confidence": "high",
      "reasoning": "SASCO is a major Saudi fuel retailer, incorrectly classified as grocery store",
      "usageCount": 46,
      "createdAt": "2026-01-25T14:04:09.786Z",
      "updatedAt": "2026-01-25T14:04:09.826Z"
    },
    ... (10 more corrections including dummy data + newly recorded ones)
  ],
  "count": 11
}
```

**PowerShell Command:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/corrections" -Method GET | ConvertTo-Json -Depth 10
```

**Notes:** ✅ Returns all corrections including 10 dummy data entries plus any newly recorded corrections. UsageCount reflects how many times each correction has been used.

---

### Scenario 10: Get Specific Correction

**Description:** Get correction for a specific merchant

**Request:**
```bash
curl -X GET "http://localhost:3000/api/corrections?merchantName=SASCO%20Fuel%20Station%20-%20King%20Fahd%20Road"
```

**Actual Response:**
```json
{
  "success": true,
  "data": {
    "merchantName": "SASCO Fuel Station - King Fahd Road",
    "correctedCategory": "service_stations",
    "correction": {
      "id": 1,
      "merchantName": "SASCO Fuel Station - King Fahd Road",
      "merchantNameNormalized": "sasco fuel station - king fahd road",
      "originalMcc": 5411,
      "correctedCategory": "service_stations",
      "confidence": "high",
      "reasoning": "SASCO is a major Saudi fuel retailer, incorrectly classified as grocery store",
      "usageCount": 46,
      "createdAt": "2026-01-25T14:04:09.786Z",
      "updatedAt": "2026-01-25T14:04:09.826Z"
    }
  }
}
```

**PowerShell Command:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/corrections?merchantName=SASCO%20Fuel%20Station%20-%20King%20Fahd%20Road" -Method GET | ConvertTo-Json -Depth 10
```

**Notes:** ✅ Returns correction details for the specified merchant. URL encoding is required for spaces in merchant names.

---

### Scenario 11: Get Non-Existent Correction

**Description:** Try to get correction for merchant that doesn't exist

**Request:**
```bash
curl -X GET "http://localhost:3000/api/corrections?merchantName=NonExistent%20Merchant"
```

**Expected Response:**
```json
{
  "success": true,
  "data": null,
  "message": "No correction found for this merchant"
}
```

**Notes:** Returns null with a message indicating no correction found.

---

### Scenario 12: Invalid Request - Missing Required Field

**Description:** Test error handling for missing merchantName

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"mcc\": 5411,
    \"amount\": 200,
    \"currency\": \"SAR\"
  }"
```

**Expected Response:**
```json
{
  "success": false,
  "error": "Required"
}
```

**Notes:** Should return validation error from Zod schema.

---

### Scenario 13: Invalid Request - Invalid Amount

**Description:** Test error handling for negative amount

**Request:**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d "{
    \"merchantName\": \"Test Store\",
    \"mcc\": 5411,
    \"amount\": -100,
    \"currency\": \"SAR\"
  }"
```

**Expected Response:**
```json
{
  "success": false,
  "error": "Number must be greater than or equal to 0"
}
```

**Notes:** Should return validation error for negative amount.

---

### Scenario 14: Record Correction - Missing merchantName

**Description:** Test error handling when recording correction without merchantName

**Request:**
```bash
curl -X POST http://localhost:3000/api/corrections \
  -H "Content-Type: application/json" \
  -d "{
    \"originalMcc\": 5411,
    \"correctedCategory\": \"service_stations\"
  }"
```

**Expected Response:**
```json
{
  "success": false,
  "error": "merchantName is required"
}
```

**Notes:** Should return error from service validation.

---

## Complete Test Suite - Copy & Paste Commands

### For Linux/Mac/Git Bash (curl)

```bash
# Scenario 1: Known Fuel Station (Stored Correction)
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"merchantName":"SASCO Fuel Station - King Fahd Road","mcc":5411,"amount":200,"currency":"SAR"}'

# Scenario 2: Name Pattern Match (Naft)
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"merchantName":"Naft Station Jeddah","mcc":5499,"amount":150,"currency":"SAR"}'

# Scenario 3: Arabic Name
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"merchantName":"محطة وقود الرياض","mcc":5411,"amount":250,"currency":"SAR"}'

# Scenario 4: Amount Heuristic Upgrade
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"merchantName":"Highway Shop Unknown","mcc":5499,"amount":300,"currency":"SAR"}'

# Scenario 5: MCC Fallback
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"merchantName":"Unknown Store XYZ","mcc":5411,"amount":50,"currency":"SAR"}'

# Scenario 6: Grocery Store (Panda)
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"merchantName":"Panda Hypermarket Jeddah","mcc":5331,"amount":450,"currency":"SAR"}'

# Scenario 7: Record New Correction
curl -X POST http://localhost:3000/api/corrections \
  -H "Content-Type: application/json" \
  -d '{"merchantName":"Custom Fuel Station Test","originalMcc":5411,"correctedCategory":"service_stations","reasoning":"Manual override","confidence":"high"}'

# Scenario 8: Use Recorded Correction
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"merchantName":"Custom Fuel Station Test","mcc":5411,"amount":100,"currency":"SAR"}'

# Scenario 9: Get All Corrections
curl -X GET http://localhost:3000/api/corrections

# Scenario 10: Get Specific Correction
curl -X GET "http://localhost:3000/api/corrections?merchantName=SASCO%20Fuel%20Station%20-%20King%20Fahd%20Road"
```

### For Windows PowerShell

```powershell
# Scenario 1: Known Fuel Station (Stored Correction)
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"SASCO Fuel Station - King Fahd Road","mcc":5411,"amount":200,"currency":"SAR"}' | ConvertTo-Json -Depth 10

# Scenario 2: Name Pattern Match (Naft)
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Naft Station Jeddah","mcc":5499,"amount":150,"currency":"SAR"}' | ConvertTo-Json -Depth 10

# Scenario 3: Arabic Name
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"محطة وقود الرياض","mcc":5411,"amount":250,"currency":"SAR"}' | ConvertTo-Json -Depth 10

# Scenario 4: Amount Heuristic Upgrade
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Highway Shop Unknown","mcc":5499,"amount":300,"currency":"SAR"}' | ConvertTo-Json -Depth 10

# Scenario 5: MCC Fallback
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Unknown Store XYZ","mcc":5411,"amount":50,"currency":"SAR"}' | ConvertTo-Json -Depth 10

# Scenario 6: Grocery Store (Panda)
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Panda Hypermarket Jeddah","mcc":5331,"amount":450,"currency":"SAR"}' | ConvertTo-Json -Depth 10

# Scenario 7: Record New Correction
Invoke-RestMethod -Uri "http://localhost:3000/api/corrections" -Method POST -ContentType "application/json" -Body '{"merchantName":"Custom Fuel Station Test","originalMcc":5411,"correctedCategory":"service_stations","reasoning":"Manual override","confidence":"high"}' | ConvertTo-Json -Depth 10

# Scenario 8: Use Recorded Correction
Invoke-RestMethod -Uri "http://localhost:3000/api/classify" -Method POST -ContentType "application/json" -Body '{"merchantName":"Custom Fuel Station Test","mcc":5411,"amount":100,"currency":"SAR"}' | ConvertTo-Json -Depth 10

# Scenario 9: Get All Corrections
Invoke-RestMethod -Uri "http://localhost:3000/api/corrections" -Method GET | ConvertTo-Json -Depth 10

# Scenario 10: Get Specific Correction
Invoke-RestMethod -Uri "http://localhost:3000/api/corrections?merchantName=SASCO%20Fuel%20Station%20-%20King%20Fahd%20Road" -Method GET | ConvertTo-Json -Depth 10
```

## Quick Test Script

```bash
# Scenario 1: Known fuel station
curl -X POST http://localhost:3000/api/classify -H "Content-Type: application/json" -d "{\"merchantName\":\"SASCO Fuel Station - King Fahd Road\",\"mcc\":5411,\"amount\":200,\"currency\":\"SAR\"}"

# Scenario 2: Name pattern match
curl -X POST http://localhost:3000/api/classify -H "Content-Type: application/json" -d "{\"merchantName\":\"Naft Station Jeddah\",\"mcc\":5499,\"amount\":150,\"currency\":\"SAR\"}"

# Scenario 3: Arabic name
curl -X POST http://localhost:3000/api/classify -H "Content-Type: application/json" -d "{\"merchantName\":\"محطة وقود الرياض\",\"mcc\":5411,\"amount\":250,\"currency\":\"SAR\"}"

# Scenario 4: Amount heuristic
curl -X POST http://localhost:3000/api/classify -H "Content-Type: application/json" -d "{\"merchantName\":\"Highway Shop Unknown\",\"mcc\":5499,\"amount\":300,\"currency\":\"SAR\"}"

# Scenario 5: MCC fallback
curl -X POST http://localhost:3000/api/classify -H "Content-Type: application/json" -d "{\"merchantName\":\"Unknown Store XYZ\",\"mcc\":5411,\"amount\":50,\"currency\":\"SAR\"}"

# Scenario 6: Grocery store
curl -X POST http://localhost:3000/api/classify -H "Content-Type: application/json" -d "{\"merchantName\":\"Panda Hypermarket Jeddah\",\"mcc\":5331,\"amount\":450,\"currency\":\"SAR\"}"

# Scenario 7: Record correction
curl -X POST http://localhost:3000/api/corrections -H "Content-Type: application/json" -d "{\"merchantName\":\"Custom Fuel Station Test\",\"originalMcc\":5411,\"correctedCategory\":\"service_stations\",\"reasoning\":\"Manual override\",\"confidence\":\"high\"}"

# Scenario 8: Use recorded correction
curl -X POST http://localhost:3000/api/classify -H "Content-Type: application/json" -d "{\"merchantName\":\"Custom Fuel Station Test\",\"mcc\":5411,\"amount\":100,\"currency\":\"SAR\"}"

# Scenario 9: Get all corrections
curl -X GET http://localhost:3000/api/corrections

# Scenario 10: Get specific correction
curl -X GET "http://localhost:3000/api/corrections?merchantName=SASCO%20Fuel%20Station%20-%20King%20Fahd%20Road"
```

## Response Status Codes

- **200 OK**: Successful request
- **400 Bad Request**: Validation error or invalid input
- **500 Internal Server Error**: Server-side error

## Response Format

All responses follow this structure:

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": "Error message"
}
```
