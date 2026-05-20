import { NextRequest, NextResponse } from 'next/server';
import { QuestionRepository } from '@/repositories/questionRepository';

export async function GET() {
  try {
    const questions = await QuestionRepository.getPendingReviewQuestions();
    return NextResponse.json(questions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch review queue' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { questionId, ...updates } = body;

    if (!questionId) {
      return NextResponse.json({ error: 'Question ID is required' }, { status: 400 });
    }

    await QuestionRepository.approveQuestion(questionId, updates);
    return NextResponse.json({ success: true, message: 'Question approved successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to approve question' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const questionId = searchParams.get('questionId');

    if (!questionId) {
      return NextResponse.json({ error: 'Question ID is required' }, { status: 400 });
    }

    await QuestionRepository.deleteQuestion(questionId);
    return NextResponse.json({ success: true, message: 'Question deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete question' }, { status: 500 });
  }
}
