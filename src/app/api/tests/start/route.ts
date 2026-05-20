import { NextRequest, NextResponse } from 'next/server';
import { QuestionRepository } from '@/repositories/questionRepository';
import { TestRepository } from '@/repositories/testRepository';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sectionId, questionCount = 20, durationMinutes = 40, isPractice = true, userId } = body;

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // 1. Fetch random questions from the pool
    const limit = Math.min(100, Math.max(5, questionCount));
    const questions = await QuestionRepository.getRandomQuestions({
      sectionId: sectionId || undefined,
      limit,
    });

    if (questions.length === 0) {
      return NextResponse.json({ error: 'No approved questions available for this section' }, { status: 404 });
    }

    // 2. Generate a title
    let title = 'UPSC Practice Mock Test';
    if (sectionId) {
      const sectionName = questions[0]?.section?.name || 'Subject-wise';
      title = `${sectionName} Subject Mock Test`;
    } else {
      title = `Full-length UPSC Practice Test (${questions.length} Qs)`;
    }

    // 3. Create the test template in database
    const questionIds = questions.map((q) => q.id);
    const test = await TestRepository.createTest({
      title,
      description: `Timed practice test consisting of ${questions.length} questions.`,
      durationMinutes,
      totalMarks: questions.length * 2, // UPSC style: 2 marks per question
      isPractice,
      sectionId: sectionId || undefined,
      questionIds,
    });

    // 4. Start the user attempt
    const attempt = await TestRepository.startAttempt(test.id, userId);

    // 5. Scrub correct answers from the questions returned to the user to prevent client-side inspection
    const scrubbedQuestions = questions.map((q) => {
      const { correct_answer, explanation, ...rest } = q;
      return rest;
    });

    return NextResponse.json({
      attemptId: attempt.id,
      test: {
        id: test.id,
        title: test.title,
        durationMinutes: test.duration_minutes,
        totalQuestions: questions.length,
      },
      questions: scrubbedQuestions,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to start test' }, { status: 500 });
  }
}
