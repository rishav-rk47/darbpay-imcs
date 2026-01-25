import { NextRequest, NextResponse } from 'next/server';
import { MerchantClassificationService } from '@/lib/services/merchant-classification';

const service = new MerchantClassificationService();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const result = await service.classifyMerchant({
      mcc: body.mcc ?? null,
      merchantName: body.merchantName,
      amount: body.amount,
      currency: body.currency || 'SAR',
      transactionDate: body.transactionDate ? new Date(body.transactionDate) : new Date(),
    });

    return NextResponse.json({
      success: true,
      data: result,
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
