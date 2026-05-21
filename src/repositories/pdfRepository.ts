import { createSupabaseServerClient } from '@/lib/supabase';
import { DBPdf, DBParserLog } from '@/types';

export class PDFRepository {
  private static getClient() {
    return createSupabaseServerClient() as any;
  }

  static async createPDF(filename: string, storagePath: string, userId: string | null): Promise<DBPdf> {
    const supabase = this.getClient();
    const { data, error } = await (supabase.from('pdfs') as any)
      .insert({
        filename,
        storage_path: storagePath,
        status: 'pending',
        uploaded_by: userId,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async updateStatus(pdfId: string, status: 'pending' | 'processing' | 'parsed' | 'failed', errorLog?: string): Promise<DBPdf> {
    const supabase = this.getClient();
    const { data, error } = await (supabase.from('pdfs') as any)
      .update({
        status,
        error_log: errorLog || null,
      })
      .eq('id', pdfId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async updateStats(pdfId: string, total: number, failed: number, accuracy: number): Promise<DBPdf> {
    const supabase = this.getClient();
    const { data, error } = await (supabase.from('pdfs') as any)
      .update({
        total_questions: total,
        failed_questions: failed,
        accuracy_score: accuracy,
      })
      .eq('id', pdfId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async getAllPDFs(): Promise<DBPdf[]> {
    const supabase = this.getClient();
    const { data, error } = await supabase
      .from('pdfs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async logParserEvent(pdfId: string, level: 'info' | 'warn' | 'error', stage: string, message: string, details?: any): Promise<DBParserLog> {
    const supabase = this.getClient();
    const { data, error } = await (supabase.from('parser_logs') as any)
      .insert({
        pdf_id: pdfId,
        level,
        stage,
        message,
        details: details || {},
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async getLogs(pdfId: string): Promise<DBParserLog[]> {
    const supabase = this.getClient();
    const { data, error } = await supabase
      .from('parser_logs')
      .select('*')
      .eq('pdf_id', pdfId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  }
}
