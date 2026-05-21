import { createSupabaseServerClient } from '@/lib/supabase';
import { DBTest, DBTestAttempt, DBTestAnswer, QuestionWithOptions, TestAttemptDetails } from '@/types';

export class TestRepository {
  private static getClient() {
    return createSupabaseServerClient() as any;
  }

  /**
   * Create a new test template
   */
  static async createTest(params: {
    title: string;
    description?: string;
    durationMinutes: number;
    totalMarks: number;
    isPractice?: boolean;
    sectionId?: string;
    questionIds: string[];
  }): Promise<DBTest> {
    const supabase = this.getClient();

    // 1. Insert test
    const { data: test, error: tError } = await supabase
      .from('tests')
      .insert({
        title: params.title,
        description: params.description || null,
        duration_minutes: params.durationMinutes,
        total_marks: params.totalMarks,
        is_practice: params.isPractice || false,
        section_id: params.sectionId || null,
      })
      .select()
      .single();

    if (tError) throw tError;

    // 2. Insert test-question mappings
    const mappings = params.questionIds.map((qId, idx) => ({
      test_id: test.id,
      question_id: qId,
      sort_order: idx + 1,
    }));

    const { error: mError } = await supabase
      .from('test_questions')
      .insert(mappings);

    if (mError) throw mError;

    return test;
  }

  /**
   * Fetch available tests
   */
  static async getTests(): Promise<DBTest[]> {
    const supabase = this.getClient();
    const { data, error } = await supabase
      .from('tests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Fetch a single test with its questions in order
   */
  static async getTestById(testId: string): Promise<DBTest & { questions: QuestionWithOptions[] }> {
    const supabase = this.getClient();

    // Get test details
    const { data: test, error: tError } = await supabase
      .from('tests')
      .select('*')
      .eq('id', testId)
      .single();

    if (tError) throw tError;

    // Get associated questions sorted by sort_order
    const { data: qMappings, error: qError } = await supabase
      .from('test_questions')
      .select(`
        sort_order,
        question:questions (
          *,
          options:question_options(*),
          section:sections(*)
        )
      `)
      .eq('test_id', testId)
      .order('sort_order', { ascending: true });

    if (qError) throw qError;

    const questions = (qMappings || []).map((m: any) => m.question);

    return {
      ...test,
      questions: questions as unknown as QuestionWithOptions[],
    };
  }

  /**
   * Start a new test attempt for a user
   */
  static async startAttempt(testId: string, userId: string): Promise<DBTestAttempt> {
    const supabase = this.getClient();
    const { data, error } = await supabase
      .from('test_attempts')
      .insert({
        test_id: testId,
        user_id: userId,
        status: 'in_progress',
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Log/Update a user's answer during a test
   */
  static async saveAnswer(params: {
    attemptId: string;
    questionId: string;
    selectedOption: 'A' | 'B' | 'C' | 'D' | null;
    timeSpentSeconds: number;
    markedForReview: boolean;
  }): Promise<DBTestAnswer> {
    const supabase = this.getClient();

    // Check if the answer has already been recorded
    const { data: existing } = await supabase
      .from('test_answers')
      .select('id')
      .eq('attempt_id', params.attemptId)
      .eq('question_id', params.questionId)
      .maybeSingle();

    let result;
    if (existing) {
      // Update
      const { data, error } = await supabase
        .from('test_answers')
        .update({
          selected_option_letter: params.selectedOption,
          time_spent_seconds: params.timeSpentSeconds,
          marked_for_review: params.markedForReview,
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw error;
      result = data;
    } else {
      // Insert
      const { data, error } = await supabase
        .from('test_answers')
        .insert({
          attempt_id: params.attemptId,
          question_id: params.questionId,
          selected_option_letter: params.selectedOption,
          time_spent_seconds: params.timeSpentSeconds,
          marked_for_review: params.markedForReview,
        })
        .select()
        .single();

      if (error) throw error;
      result = data;
    }

    return result;
  }

  /**
   * Complete and grade a test attempt (UPSC rules: +2.0 marks for correct, -0.66 marks for wrong, 0 for skip)
   */
  static async submitAttempt(attemptId: string): Promise<DBTestAttempt> {
    const supabase = this.getClient();

    // 1. Get the attempt and associated test info
    const { data: attempt, error: aError } = await supabase
      .from('test_attempts')
      .select('*')
      .eq('id', attemptId)
      .single();

    if (aError) throw aError;
    if (attempt.status !== 'in_progress') return attempt;

    // 2. Fetch the test questions to compare answers
    const testDetails = await this.getTestById(attempt.test_id);
    const questionsMap = new Map<string, QuestionWithOptions>();
    for (const q of testDetails.questions) {
      questionsMap.set(q.id, q);
    }

    // 3. Fetch all logged answers for this attempt
    const { data: loggedAnswers, error: ansError } = await supabase
      .from('test_answers')
      .select('*')
      .eq('attempt_id', attemptId);

    if (ansError) throw ansError;
    const answersMap = new Map<string, typeof loggedAnswers[number]>();
    for (const ans of loggedAnswers || []) {
      answersMap.set(ans.question_id, ans);
    }

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let totalTimeSpent = 0;

    // Iterate through all questions to evaluate
    for (const q of testDetails.questions) {
      const userAns = answersMap.get(q.id);
      
      const selected = userAns?.selected_option_letter || null;
      totalTimeSpent += userAns?.time_spent_seconds || 0;

      if (!selected) {
        unansweredCount++;
        // Save correct state as null
        if (userAns) {
          await supabase
            .from('test_answers')
            .update({ is_correct: null })
            .eq('id', userAns.id);
        }
      } else {
        const isCorrect = selected === q.correct_answer;
        if (isCorrect) {
          correctCount++;
        } else {
          incorrectCount++;
        }

        // Update correct state in db
        if (userAns) {
          await supabase
            .from('test_answers')
            .update({ is_correct: isCorrect })
            .eq('id', userAns.id);
        } else {
          // If option was chosen but no row (shouldn't happen with autosave, but safe fallback)
          await supabase
            .from('test_answers')
            .insert({
              attempt_id: attemptId,
              question_id: q.id,
              selected_option_letter: selected,
              is_correct: isCorrect,
              time_spent_seconds: 0,
            });
        }
      }
    }

    // UPSC Score Formula: correct * 2 - incorrect * 0.66 (roughly 2/3)
    const score = correctCount * 2 - incorrectCount * 0.666;
    const finalScore = parseFloat(Math.max(-100, score).toFixed(2));

    // Update test attempt state
    const { data: updatedAttempt, error: updateError } = await supabase
      .from('test_attempts')
      .update({
        status: 'submitted',
        completed_at: new Date().toISOString(),
        score: finalScore,
        total_correct: correctCount,
        total_incorrect: incorrectCount,
        total_unanswered: unansweredCount,
        time_spent_seconds: totalTimeSpent,
      })
      .eq('id', attemptId)
      .select()
      .single();

    if (updateError) throw updateError;
    return updatedAttempt;
  }

  /**
   * Fetch detailed attempt results with explanations
   */
  static async getAttemptDetails(attemptId: string): Promise<TestAttemptDetails> {
    const supabase = this.getClient();

    const { data: attempt, error: aError } = await supabase
      .from('test_attempts')
      .select('*, test:tests(*)')
      .eq('id', attemptId)
      .single();

    if (aError) throw aError;

    // Get answers with questions
    const { data: answers, error: ansError } = await supabase
      .from('test_answers')
      .select(`
        *,
        question:questions (
          *,
          options:question_options(*),
          section:sections(*)
        )
      `)
      .eq('attempt_id', attemptId);

    if (ansError) throw ansError;

    return {
      ...attempt,
      test: attempt.test,
      answers: answers as unknown as TestAttemptDetails['answers'],
    };
  }

  /**
   * Fetch past attempts for a user
   */
  static async getUserAttempts(userId: string): Promise<TestAttemptDetails[]> {
    const supabase = this.getClient();

    const { data, error } = await supabase
      .from('test_attempts')
      .select('*, test:tests(*)')
      .eq('user_id', userId)
      .order('started_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }
}
