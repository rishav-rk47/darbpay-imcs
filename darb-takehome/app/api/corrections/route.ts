import { NextRequest, NextResponse } from 'next/server';
import { MerchantClassificationService } from '@/lib/services/merchant-classification';
import inMemoryStore from '@/lib/storage/in-memory-store';

const service = new MerchantClassificationService();

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const merchantName = searchParams.get('merchantName');

    if (merchantName) {
      // Get specific correction
      const category = await service.findStoredCorrection(merchantName);
      
      if (category) {
        const normalizedName = merchantName.toLowerCase().trim();
        const correction = inMemoryStore.findUnique(normalizedName);
        return NextResponse.json({
          success: true,
          data: {
            merchantName,
            correctedCategory: category,
            correction: correction,
          },
        });
      } else {
        return NextResponse.json({
          success: true,
          data: null,
          message: 'No correction found for this merchant',
        });
      }
    } else {
      // Get all corrections
      const allCorrections = inMemoryStore.getAll();
      return NextResponse.json({
        success: true,
        data: allCorrections,
        count: allCorrections.length,
      });
    }
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    await service.recordCorrection(
      body.merchantName,
      body.originalMcc ?? null,
      body.correctedCategory,
      body.reasoning,
      body.confidence || 'high'
    );

    return NextResponse.json({
      success: true,
      message: 'Correction recorded successfully',
    });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
