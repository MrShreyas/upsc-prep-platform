import { createSupabaseServerClient } from '@/lib/supabase';
import { DBQuestion, DBSection, QuestionWithOptions, ParsedMCQ } from '@/types';

export class QuestionRepository {
  private static getClient() {
    return createSupabaseServerClient() as any;
  }

  /**
   * Find a section by name or create it
   */
  static async getOrCreateSection(name: string): Promise<DBSection> {
    const supabase = this.getClient();
    
    // Attempt lookup
    const { data: existing, error: findError } = await (supabase.from('sections') as any)
      .select('*')
      .eq('name', name)
      .maybeSingle();

    if (findError) throw findError;
    if (existing) return existing;

    // Create if missing
    const { data: created, error: insertError } = await (supabase.from('sections') as any)
      .insert({ name, description: `UPSC category: ${name}` })
      .select()
      .single();

    if (insertError) throw insertError;
    return created;
  }

  /**
   * Insert a parsed question into the database along with options
   */
  static async insertParsedQuestion(pdfId: string, parsed: ParsedMCQ): Promise<string> {
    const supabase = this.getClient();
    
    // Resolve section
    const sectionName = parsed.sectionName || 'General Studies';
    const section = await this.getOrCreateSection(sectionName);

    // 1. Insert question base row
    const { data: question, error: qError } = await (supabase.from('questions') as any)
      .insert({
        pdf_id: pdfId,
        section_id: section.id,
        question_number: parsed.questionNumber,
        question_text: parsed.questionText,
        correct_answer: parsed.correctAnswer,
        explanation: parsed.explanation,
        difficulty: parsed.difficulty,
        nature: parsed.nature,
        parse_confidence: parsed.parseConfidence,
        validation_status: parsed.needsManualReview ? 'pending' : 'approved',
        needs_manual_review: parsed.needsManualReview,
        tags: parsed.tags,
      })
      .select()
      .single();

    if (qError) throw qError;

    // 2. Insert option rows (A, B, C, D)
    const optionsData = [
      { question_id: question.id, option_letter: 'A' as const, option_text: parsed.options.A },
      { question_id: question.id, option_letter: 'B' as const, option_text: parsed.options.B },
      { question_id: question.id, option_letter: 'C' as const, option_text: parsed.options.C },
      { question_id: question.id, option_letter: 'D' as const, option_text: parsed.options.D },
    ];

    const { error: optError } = await (supabase.from('question_options') as any)
      .insert(optionsData);

    if (optError) throw optError;

    // 3. If it needs review, insert a row in the review queue
    if (parsed.needsManualReview) {
      await (supabase.from('review_queue') as any)
        .insert({
          question_id: question.id,
          flag_reason: parsed.flagReason || 'Parser confidence low',
          status: 'pending',
        });
    }

    return question.id;
  }

  /**
   * Fetch random questions for test generation
   */
  static async getRandomQuestions(params: {
    sectionId?: string;
    limit: number;
    difficulty?: 'easy' | 'medium' | 'hard';
  }): Promise<QuestionWithOptions[]> {
    const supabase = this.getClient();
    
    // We fetch questions that do not need manual review and are approved
    let query = (supabase.from('questions') as any)
      .select('*, options:question_options(*), section:sections(*)')
      .eq('validation_status', 'approved')
      .eq('needs_manual_review', false);

    if (params.sectionId) {
      query = query.eq('section_id', params.sectionId);
    }
    if (params.difficulty) {
      query = query.eq('difficulty', params.difficulty);
    }

    // Limit first, standard sample size is fine or random sorting.
    // In SQL we'd do random(), but here we can select a subset and shuffle,
    // or run a basic paginated query. For high production-grade,
    // we fetch candidate IDs first or fetch a larger pool and shuffle.
    const { data, error } = await query.limit(params.limit * 2);

    if (error) throw error;
    if (!data) return [];

    // Shuffle and slice in TS to get random subset
    const shuffled = [...data].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, params.limit) as unknown as QuestionWithOptions[];
  }

  /**
   * Fetch all questions pending review (Admin Dashboard)
   */
  static async getPendingReviewQuestions(): Promise<(QuestionWithOptions & { flag_reason: string; queue_id: string })[]> {
    const supabase = this.getClient();

    const { data, error } = await (supabase.from('review_queue') as any)
      .select(`
        id,
        flag_reason,
        status,
        question:questions (
          *,
          options:question_options(*),
          section:sections(*)
        )
      `)
      .eq('status', 'pending');

    if (error) throw error;
    if (!data) return [];

    return data.map((item: any) => ({
      ...item.question,
      flag_reason: item.flag_reason,
      queue_id: item.id,
    }));
  }

  /**
   * Update and approve a question (clears review queue)
   */
  static async approveQuestion(
    questionId: string,
    updates: {
      questionText?: string;
      correctAnswer?: 'A' | 'B' | 'C' | 'D';
      explanation?: string;
      difficulty?: 'easy' | 'medium' | 'hard';
      nature?: 'factual' | 'conceptual' | 'analytical';
      options?: { A: string; B: string; C: string; D: string };
      sectionId?: string;
    }
  ): Promise<void> {
    const supabase = this.getClient();

    // 1. Update question fields
    const { error: qError } = await (supabase.from('questions') as any)
      .update({
        question_text: updates.questionText,
        correct_answer: updates.correctAnswer,
        explanation: updates.explanation,
        difficulty: updates.difficulty,
        nature: updates.nature,
        section_id: updates.sectionId,
        validation_status: 'approved',
        needs_manual_review: false,
      })
      .eq('id', questionId);

    if (qError) throw qError;

    // 2. Update options if provided
    if (updates.options) {
      const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
      for (const letter of letters) {
        const { error: optError } = await (supabase.from('question_options') as any)
          .update({ option_text: updates.options[letter] })
          .eq('question_id', questionId)
          .eq('option_letter', letter);

        if (optError) throw optError;
      }
    }

    // 3. Mark review queue entry as resolved
    await (supabase.from('review_queue') as any)
      .update({ status: 'resolved' })
      .eq('question_id', questionId);
  }

  /**
   * Delete a question (fails parser/cascades)
   */
  static async deleteQuestion(questionId: string): Promise<void> {
    const supabase = this.getClient();
    const { error } = await (supabase.from('questions') as any)
      .delete()
      .eq('id', questionId);

    if (error) throw error;
  }
}
