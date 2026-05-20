import { NextRequest, NextResponse } from 'next/server';
import { TestRepository } from '@/repositories/testRepository';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const body = await req.json();
    const { questionId, selectedOption, timeSpentSeconds = 0, markedForReview = false } = body;

    if (!questionId) {
      return NextResponse.json({ error: 'Question ID is required' }, { status: 400 });
    }

    const answer = await TestRepository.saveAnswer({
      attemptId,
      questionId,
      selectedOption,
      timeSpentSeconds,
      markedForReview,
    });

    return NextResponse.json({ success: true, answer });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save answer' }, { status: 500 });
  }
}
