# Merchant Classification Service - Flow Diagrams

This document describes the flow and decision logic of the merchant classification service.

## Overview

The merchant classification service uses a multi-strategy approach to classify merchants, prioritizing stored corrections over heuristics, and falling back to MCC mapping when needed.

## Main Classification Flow

```mermaid
flowchart TD
    Start([Transaction Received]) --> Validate[Validate Transaction Context<br/>Zod Schema]
    Validate -->|Invalid| Error([Return Error])
    Validate -->|Valid| Normalize[Normalize Merchant Name<br/>lowercase, trimmed]
    
    Normalize --> CheckStored{Check Stored<br/>Corrections}
    CheckStored -->|Found| UseStored[Use Stored Correction<br/>Increment Usage Count]
    UseStored --> ReturnStored([Return Result<br/>High/Medium Confidence])
    
    CheckStored -->|Not Found| CheckName{Check Name<br/>Patterns}
    CheckName -->|Fuel Keywords<br/>SASCO, Naft, Petromin, etc.| CheckAmount{Check Amount<br/>50-500 SAR?}
    CheckAmount -->|Yes| ReturnNameHigh([Return Result<br/>High Confidence])
    CheckAmount -->|No| ReturnNameMedium([Return Result<br/>Medium Confidence])
    
    CheckName -->|Grocery Keywords<br/>Panda, Al-Othaim, etc.| ReturnGrocery([Return Result<br/>Medium/High Confidence])
    
    CheckName -->|No Match| CheckAmountHeuristic{Amount Heuristic<br/>50-500 SAR?}
    CheckAmountHeuristic -->|Yes + Ambiguous MCC| UpgradeFuel([Upgrade to Fuel Category<br/>Medium Confidence])
    CheckAmountHeuristic -->|No| UseMCC[Use MCC Mapping<br/>Low Confidence]
    
    UpgradeFuel --> ReturnUpgrade([Return Result])
    UseMCC --> ReturnMCC([Return Result])
    
    style Start fill:#e1f5ff
    style ReturnStored fill:#c8e6c9
    style ReturnNameHigh fill:#c8e6c9
    style ReturnNameMedium fill:#fff9c4
    style ReturnGrocery fill:#fff9c4
    style ReturnUpgrade fill:#fff9c4
    style ReturnMCC fill:#ffccbc
    style Error fill:#ffcdd2
```

## Classification Priority Order

```mermaid
graph LR
    A[Transaction Input] --> B[1. Stored Corrections<br/>Highest Priority]
    B -->|Found| C[Return Correction]
    B -->|Not Found| D[2. Name Pattern Matching<br/>Saudi Brands + Arabic]
    D -->|Match| E[Check Amount Heuristic]
    E -->|Match| F[High Confidence]
    E -->|No Match| G[Medium Confidence]
    D -->|No Match| H[3. Amount Heuristic<br/>50-500 SAR]
    H -->|Match + Ambiguous MCC| I[Upgrade to Fuel<br/>Medium Confidence]
    H -->|No Match| J[4. MCC Fallback<br/>Low Confidence]
    
    style B fill:#4caf50,color:#fff
    style D fill:#8bc34a,color:#fff
    style H fill:#ffc107,color:#000
    style J fill:#ff9800,color:#fff
```

## Correction Storage Flow

```mermaid
flowchart TD
    Start([recordCorrection Called]) --> Validate[Validate Input<br/>merchantName required]
    Validate -->|Invalid| Error([Throw Error])
    Validate -->|Valid| Normalize[Normalize Merchant Name]
    Normalize --> CheckExists{Correction<br/>Exists?}
    
    CheckExists -->|Yes| Update[Update Existing Correction<br/>- Update category<br/>- Update confidence<br/>- Update reasoning<br/>- Update timestamp]
    CheckExists -->|No| Create[Create New Correction<br/>- Set ID<br/>- Initialize usageCount = 0<br/>- Set timestamps]
    
    Update --> Success([Success])
    Create --> Success
    
    style Start fill:#e1f5ff
    style Success fill:#c8e6c9
    style Error fill:#ffcdd2
```

## Stored Correction Lookup Flow

```mermaid
flowchart LR
    A[findStoredCorrection Called] --> B[Validate merchantName]
    B -->|Empty| C[Return null]
    B -->|Valid| D[Normalize Name]
    D --> E[Lookup in Store]
    E -->|Found| F[Return correctedCategory]
    E -->|Not Found| G[Return null]
    
    style F fill:#c8e6c9
    style G fill:#ffccbc
```

## Detailed Decision Tree

### Strategy 1: Stored Corrections (Priority 1)

```
IF stored correction exists for normalized merchant name:
  ├─ Increment usageCount
  ├─ Return:
  │   ├─ suggestedCategory: stored.correctedCategory
  │   ├─ confidence: stored.confidence (high/medium/low)
  │   ├─ reasoning: stored.reasoning OR default message
  │   └─ originalMcc: stored.originalMcc OR input mcc
  └─ END (highest priority, no further checks)
```

### Strategy 2: Name Pattern Matching (Priority 2)

```
IF no stored correction:
  ├─ Check merchant name for fuel keywords:
  │   ├─ English: sasco, naft, petromin, petrol, fuel, gas station, station
  │   └─ Arabic: محطة, بنزين
  │
  ├─ IF fuel keyword found:
  │   ├─ Check amount heuristic (50-500 SAR)
  │   │   ├─ IF amount matches: confidence = HIGH
  │   │   └─ ELSE: confidence = MEDIUM
  │   ├─ Return: service_stations category
  │   └─ END
  │
  └─ ELSE check for grocery keywords:
      ├─ English: panda, othaim, tamimi, hypermarket, supermarket
      ├─ Arabic: بنده, العثيم
      ├─ IF grocery keyword found:
      │   ├─ Return: grocery_stores_supermarkets category
      │   └─ END
      └─ ELSE: Continue to Strategy 3
```

### Strategy 3: Amount Heuristic (Priority 3)

```
IF no name pattern match:
  ├─ Check if amount is 50-500 SAR
  ├─ IF amount matches fuel range:
  │   ├─ Check MCC category
  │   ├─ IF MCC is ambiguous (miscellaneous OR misc_food_stores):
  │   │   ├─ Upgrade to: service_stations
  │   │   ├─ confidence = MEDIUM
  │   │   └─ END
  │   └─ ELSE: Continue to Strategy 4
  └─ ELSE: Continue to Strategy 4
```

### Strategy 4: MCC Fallback (Priority 4)

```
IF no heuristics matched:
  ├─ Lookup MCC in MERCHANT_CATEGORY_CODES mapping
  ├─ IF MCC found:
  │   ├─ Return: mapped category
  │   └─ confidence = LOW
  └─ ELSE:
      ├─ Return: miscellaneous
      └─ confidence = LOW
```

## Data Flow: In-Memory Store

```mermaid
flowchart TD
    AppStart([Application Starts]) --> LoadJSON[Load dummy-corrections.json]
    LoadJSON --> Parse[Parse JSON Data]
    Parse --> Normalize[Normalize Each Merchant Name]
    Normalize --> Store[Store in Map<br/>Key: normalizedName<br/>Value: MerchantCorrection]
    
    Classify[classifyMerchant Called] --> Lookup[Lookup in Map]
    Lookup -->|Found| UseCorrection[Use Correction]
    Lookup -->|Not Found| ContinueHeuristics[Continue with Heuristics]
    
    Record[recordCorrection Called] --> Upsert[Upsert in Map]
    Upsert -->|Exists| Update[Update Existing]
    Upsert -->|New| Create[Create New Entry]
    
    style AppStart fill:#e1f5ff
    style Store fill:#c8e6c9
    style UseCorrection fill:#c8e6c9
```

## Example Flows

### Example 1: Known Fuel Station (Stored Correction)

```
Input:
  merchantName: "SASCO Fuel Station - King Fahd Road"
  mcc: 5411
  amount: 200 SAR

Flow:
  1. Normalize: "sasco fuel station - king fahd road"
  2. Check stored corrections → FOUND
  3. Increment usageCount
  4. Return:
     - suggestedCategory: "service_stations"
     - confidence: "high"
     - reasoning: "SASCO is a major Saudi fuel retailer..."
```

### Example 2: Name Pattern Match (No Stored Correction)

```
Input:
  merchantName: "Naft Station Jeddah"
  mcc: 5499
  amount: 150 SAR

Flow:
  1. Normalize: "naft station jeddah"
  2. Check stored corrections → NOT FOUND
  3. Check name patterns → MATCH "naft"
  4. Check amount (150 SAR) → MATCHES fuel range (50-500)
  5. Return:
     - suggestedCategory: "service_stations"
     - confidence: "high"
     - reasoning: "Merchant name matched known patterns. Transaction amount is typical for this category in SAR."
```

### Example 3: Amount Heuristic Upgrade

```
Input:
  merchantName: "Highway Shop"
  mcc: 5499 (misc_food_stores)
  amount: 300 SAR

Flow:
  1. Normalize: "highway shop"
  2. Check stored corrections → NOT FOUND
  3. Check name patterns → NO MATCH
  4. Check amount (300 SAR) → MATCHES fuel range
  5. Check MCC (5499) → AMBIGUOUS (misc_food_stores)
  6. Upgrade to fuel category
  7. Return:
     - suggestedCategory: "service_stations"
     - confidence: "medium"
     - reasoning: "Transaction amount range suggests a fuel purchase in SAR. MCC was ambiguous, upgrading to fuel category."
```

### Example 4: MCC Fallback

```
Input:
  merchantName: "Unknown Store XYZ"
  mcc: 5411
  amount: 50 SAR

Flow:
  1. Normalize: "unknown store xyz"
  2. Check stored corrections → NOT FOUND
  3. Check name patterns → NO MATCH
  4. Check amount → NO MATCH (too low for fuel heuristic)
  5. Use MCC mapping (5411 → grocery_stores_supermarkets)
  6. Return:
     - suggestedCategory: "grocery_stores_supermarkets"
     - confidence: "low"
     - reasoning: "Falling back to static MCC mapping."
```

## Confidence Level Assignment

| Strategy | Condition | Confidence |
|----------|-----------|------------|
| Stored Correction | Any stored correction | Uses stored confidence (high/medium/low) |
| Name Pattern + Amount | Fuel/grocery keyword + amount matches range | **HIGH** |
| Name Pattern Only | Fuel/grocery keyword but amount doesn't match | **MEDIUM** |
| Amount Heuristic | Amount matches + ambiguous MCC | **MEDIUM** |
| MCC Fallback | No heuristics matched | **LOW** |

## Error Handling Flow

```mermaid
flowchart TD
    Input[Transaction Input] --> Validate[Zod Validation]
    Validate -->|Valid| Process[Process Classification]
    Validate -->|Invalid| ZodError[Zod Validation Error]
    ZodError --> ReturnError([Return Error to Caller])
    
    Process --> CheckStore[Check In-Memory Store]
    CheckStore -->|Error| LogError[Log Error via logger]
    LogError --> FallbackMCC[Fallback to MCC Mapping]
    FallbackMCC --> ReturnSafe([Return Safe Result<br/>Low Confidence])
    
    style ZodError fill:#ffcdd2
    style ReturnError fill:#ffcdd2
    style ReturnSafe fill:#fff9c4
```

## Performance Characteristics

- **Stored Correction Lookup**: O(1) - Map lookup by normalized name
- **Name Pattern Matching**: O(n) - Linear scan through keyword arrays (small, constant time)
- **Amount Heuristic**: O(1) - Simple numeric comparison
- **MCC Lookup**: O(1) - Object property access

**Overall Complexity**: O(1) average case (stored correction found) to O(n) worst case (full heuristic chain), where n is the number of keywords (small constant).

## State Management

The in-memory store maintains state during the application lifecycle:

- **Initialization**: Loads dummy data from JSON on service creation
- **Runtime**: Corrections persist in memory until application restart
- **Updates**: `usageCount` increments on each correction usage
- **New Corrections**: Added via `recordCorrection()` persist until restart

**Note**: For production use, consider implementing persistence layer (database) to maintain corrections across restarts.
