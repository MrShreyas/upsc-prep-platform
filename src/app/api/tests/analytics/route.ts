import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase';
import { UserPerformanceStats, SectionAnalytics } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const supabase = createSupabaseServerClient();

    // 1. Fetch user attempts
    const { data: attempts, error: aError } = await supabase
      .from('test_attempts')
      .select('*, test:tests(*)')
      .eq('user_id', userId)
      .eq('status', 'submitted')
      .order('started_at', { ascending: true });

    if (aError) throw aError;

    // Check if there are no attempts yet. Return defaults.
    if (!attempts || attempts.length === 0) {
      const emptyStats: UserPerformanceStats = {
        totalAttempts: 0,
        overallAccuracy: 0,
        averageScore: 0,
        highestScore: 0,
        timeSpentSeconds: 0,
        sectionBreakdown: [],
        recentAttempts: [],
        improvementTrend: [],
      };
      return NextResponse.json(emptyStats);
    }

    // Normalize attempt records for type-safe processing
    const attemptRecords = attempts as any[];

    // Calculate core metrics
    const totalAttempts = attemptRecords.length;
    const scores = attemptRecords.map(a => Number(a.score || 0));
    const averageScore = parseFloat((scores.reduce((acc, curr) => acc + curr, 0) / totalAttempts).toFixed(2));
    const highestScore = Math.max(...scores);
    const timeSpentSeconds = attemptRecords.reduce((acc, curr) => acc + Number(curr.time_spent_seconds || 0), 0);

    let totalCorrectAll = 0;
    let totalIncorrectAll = 0;
    attemptRecords.forEach(a => {
      totalCorrectAll += a.total_correct || 0;
      totalIncorrectAll += a.total_incorrect || 0;
    });
    const totalAnsweredAll = totalCorrectAll + totalIncorrectAll;
    const overallAccuracy = totalAnsweredAll > 0 
      ? parseFloat(((totalCorrectAll / totalAnsweredAll) * 100).toFixed(2)) 
      : 0;

    // 2. Fetch all answers for section analysis
    const attemptIds = (attempts as any[]).map(a => a.id);
    const { data: answers, error: ansError } = await supabase
      .from('test_answers')
      .select(`
        *,
        question:questions (
          section_id,
          section:sections(id, name)
        )
      `)
      .in('attempt_id', attemptIds);

    if (ansError) throw ansError;

    // Group answers by Section
    const sectionMap = new Map<string, {
      name: string;
      correct: number;
      incorrect: number;
      unanswered: number;
      timeSpent: number;
    }>();

    const sectionAnswers = (answers || []) as any[];
    for (const ans of sectionAnswers) {
      const q = (ans as any).question as any;
      if (!q || !q.section) continue;

      const secId = q.section.id;
      const secName = q.section.name;

      if (!sectionMap.has(secId)) {
        sectionMap.set(secId, { name: secName, correct: 0, incorrect: 0, unanswered: 0, timeSpent: 0 });
      }

      const metrics = sectionMap.get(secId)!;
      metrics.timeSpent += ans.time_spent_seconds || 0;

      if (ans.selected_option_letter === null) {
        metrics.unanswered++;
      } else if (ans.is_correct) {
        metrics.correct++;
      } else {
        metrics.incorrect++;
      }
    }

    const sectionBreakdown: SectionAnalytics[] = Array.from(sectionMap.entries()).map(([secId, m]) => {
      const totalQs = m.correct + m.incorrect + m.unanswered;
      const totalAns = m.correct + m.incorrect;
      const accuracy = totalAns > 0 ? parseFloat(((m.correct / totalAns) * 100).toFixed(2)) : 0;
      const averageTime = totalQs > 0 ? parseFloat((m.timeSpent / totalQs).toFixed(1)) : 0;

      return {
        sectionId: secId,
        sectionName: m.name,
        totalQuestions: totalQs,
        correctAnswers: m.correct,
        incorrectAnswers: m.incorrect,
        unansweredCount: m.unanswered,
        accuracy,
        averageTimeSeconds: averageTime,
      };
    });

    // 3. Formulate recent attempts (descending order)
    const recentAttempts = [...attemptRecords]
      .reverse()
      .slice(0, 5)
      .map(a => {
        const total = (a.total_correct || 0) + (a.total_incorrect || 0);
        const accuracy = total > 0 ? parseFloat((((a.total_correct || 0) / total) * 100).toFixed(2)) : 0;
        return {
          id: a.id,
          testTitle: a.test?.title || 'UPSC Practice Mock',
          score: Number(a.score || 0),
          accuracy,
          startedAt: a.started_at,
          completedAt: a.completed_at,
        };
      });

    // 4. Formulate improvement trend (chronological)
    const improvementTrend = attemptRecords.map(a => {
      const total = (a.total_correct || 0) + (a.total_incorrect || 0);
      const accuracy = total > 0 ? parseFloat((((a.total_correct || 0) / total) * 100).toFixed(2)) : 0;
      return {
        date: new Date(a.started_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        score: Number(a.score || 0),
        accuracy,
      };
    });

    const responseData: UserPerformanceStats = {
      totalAttempts,
      overallAccuracy,
      averageScore,
      highestScore,
      timeSpentSeconds,
      sectionBreakdown,
      recentAttempts,
      improvementTrend,
    };

    return NextResponse.json(responseData);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch analytics' }, { status: 500 });
  }
}
