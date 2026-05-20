import { NextRequest, NextResponse } from 'next/server';
import { TestRepository } from '@/repositories/testRepository';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const attemptDetails = await TestRepository.getAttemptDetails(attemptId);
    return NextResponse.json(attemptDetails);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load test results' }, { status: 500 });
  }
}
