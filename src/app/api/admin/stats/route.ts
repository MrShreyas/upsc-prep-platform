import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase';
import { AdminStats } from '@/types';

export async function GET() {
  try {
    const supabase = createSupabaseServerClient();

    // 1. Total counts
    const { count: pdfsCount, error: pdfError } = await supabase
      .from('pdfs')
      .select('*', { count: 'exact', head: true });
      
    const { count: questionsCount, error: qError } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true });

    const { count: usersCount, error: uError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    const { count: attemptsCount, error: aError } = await supabase
      .from('test_attempts')
      .select('*', { count: 'exact', head: true });

    const { count: pendingReviews, error: rError } = await supabase
      .from('review_queue')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    if (pdfError || qError || uError || aError || rError) {
      throw new Error('Database fetch failed');
    }

    // 2. Average accuracy from parsed PDFs
    const { data: pdfsData } = await supabase
      .from('pdfs')
      .select('accuracy_score, created_at, filename, status, total_questions, failed_questions')
      .order('created_at', { ascending: false });

    let parserAccuracy = 100.0;
    if (pdfsData && pdfsData.length > 0) {
      const sum = (pdfsData as any[]).reduce((acc, curr) => acc + Number(curr.accuracy_score || 0), 0);
      parserAccuracy = parseFloat((sum / pdfsData.length).toFixed(2));
    }

    // 3. Recent parser logs
    const { data: recentLogs } = await supabase
      .from('parser_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    const stats: AdminStats = {
      totalPdfs: pdfsCount || 0,
      totalQuestions: questionsCount || 0,
      totalUsers: usersCount || 0,
      totalAttempts: attemptsCount || 0,
      pendingReviews: pendingReviews || 0,
      parserAccuracy,
      recentPdfs: (pdfsData || []).slice(0, 5) as any,
      recentLogs: recentLogs || [],
    };

    return NextResponse.json(stats);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
