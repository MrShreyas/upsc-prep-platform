import { NextRequest, NextResponse } from 'next/server';
import { TestRepository } from '@/repositories/testRepository';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const attempt = await TestRepository.submitAttempt(attemptId);
    return NextResponse.json({ success: true, attempt });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to submit test' }, { status: 500 });
  }
}
