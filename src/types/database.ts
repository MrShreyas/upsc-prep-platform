export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          role: 'admin' | 'user'
          full_name: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          role?: 'admin' | 'user'
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          role?: 'admin' | 'user'
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      sections: {
        Row: {
          id: string
          name: string
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_at?: string
        }
      }
      pdfs: {
        Row: {
          id: string
          filename: string
          storage_path: string
          status: 'pending' | 'processing' | 'parsed' | 'failed'
          total_questions: number
          failed_questions: number
          accuracy_score: number
          uploaded_by: string | null
          error_log: string | null
          created_at: string
        }
        Insert: {
          id?: string
          filename: string
          storage_path: string
          status?: 'pending' | 'processing' | 'parsed' | 'failed'
          total_questions?: number
          failed_questions?: number
          accuracy_score?: number
          uploaded_by?: string | null
          error_log?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          filename?: string
          storage_path?: string
          status?: 'pending' | 'processing' | 'parsed' | 'failed'
          total_questions?: number
          failed_questions?: number
          accuracy_score?: number
          uploaded_by?: string | null
          error_log?: string | null
          created_at?: string
        }
      }
      questions: {
        Row: {
          id: string
          pdf_id: string | null
          section_id: string | null
          question_number: number
          question_text: string
          correct_answer: 'A' | 'B' | 'C' | 'D' | null
          explanation: string | null
          difficulty: 'easy' | 'medium' | 'hard'
          nature: 'factual' | 'conceptual' | 'analytical'
          source_type: 'test_series' | 'PYQ'
          parse_confidence: number
          validation_status: 'pending' | 'approved' | 'rejected'
          needs_manual_review: boolean
          tags: string[]
          created_at: string
        }
        Insert: {
          id?: string
          pdf_id?: string | null
          section_id?: string | null
          question_number: number
          question_text: string
          correct_answer?: 'A' | 'B' | 'C' | 'D' | null
          explanation?: string | null
          difficulty?: 'easy' | 'medium' | 'hard'
          nature?: 'factual' | 'conceptual' | 'analytical'
          source_type?: 'test_series' | 'PYQ'
          parse_confidence?: number
          validation_status?: 'pending' | 'approved' | 'rejected'
          needs_manual_review?: boolean
          tags?: string[]
          created_at?: string
        }
        Update: {
          id?: string
          pdf_id?: string | null
          section_id?: string | null
          question_number?: number
          question_text?: string
          correct_answer?: 'A' | 'B' | 'C' | 'D' | null
          explanation?: string | null
          difficulty?: 'easy' | 'medium' | 'hard'
          nature?: 'factual' | 'conceptual' | 'analytical'
          source_type?: 'test_series' | 'PYQ'
          parse_confidence?: number
          validation_status?: 'pending' | 'approved' | 'rejected'
          needs_manual_review?: boolean
          tags?: string[]
          created_at?: string
        }
      }
      question_options: {
        Row: {
          id: string
          question_id: string
          option_letter: 'A' | 'B' | 'C' | 'D'
          option_text: string
        }
        Insert: {
          id?: string
          question_id: string
          option_letter: 'A' | 'B' | 'C' | 'D'
          option_text: string
        }
        Update: {
          id?: string
          question_id?: string
          option_letter?: 'A' | 'B' | 'C' | 'D'
          option_text?: string
        }
      }
      tests: {
        Row: {
          id: string
          title: string
          description: string | null
          duration_minutes: number
          total_marks: number
          is_practice: boolean
          section_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          duration_minutes: number
          total_marks?: number
          is_practice?: boolean
          section_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          duration_minutes?: number
          total_marks?: number
          is_practice?: boolean
          section_id?: string | null
          created_at?: string
        }
      }
      test_questions: {
        Row: {
          test_id: string
          question_id: string
          sort_order: number
        }
        Insert: {
          test_id: string
          question_id: string
          sort_order: number
        }
        Update: {
          test_id?: string
          question_id?: string
          sort_order?: number
        }
      }
      test_attempts: {
        Row: {
          id: string
          user_id: string
          test_id: string
          started_at: string
          completed_at: string | null
          status: 'in_progress' | 'submitted' | 'abandoned'
          score: number
          total_correct: number
          total_incorrect: number
          total_unanswered: number
          time_spent_seconds: number
        }
        Insert: {
          id?: string
          user_id: string
          test_id: string
          started_at?: string
          completed_at?: string | null
          status?: 'in_progress' | 'submitted' | 'abandoned'
          score?: number
          total_correct?: number
          total_incorrect?: number
          total_unanswered?: number
          time_spent_seconds?: number
        }
        Update: {
          id?: string
          user_id?: string
          test_id?: string
          started_at?: string
          completed_at?: string | null
          status?: 'in_progress' | 'submitted' | 'abandoned'
          score?: number
          total_correct?: number
          total_incorrect?: number
          total_unanswered?: number
          time_spent_seconds?: number
        }
      }
      test_answers: {
        Row: {
          id: string
          attempt_id: string
          question_id: string
          selected_option_letter: 'A' | 'B' | 'C' | 'D' | null
          is_correct: boolean | null
          time_spent_seconds: number
          marked_for_review: boolean
        }
        Insert: {
          id?: string
          attempt_id: string
          question_id: string
          selected_option_letter?: 'A' | 'B' | 'C' | 'D' | null
          is_correct?: boolean | null
          time_spent_seconds?: number
          marked_for_review?: boolean
        }
        Update: {
          id?: string
          attempt_id?: string
          question_id?: string
          selected_option_letter?: 'A' | 'B' | 'C' | 'D' | null
          is_correct?: boolean | null
          time_spent_seconds?: number
          marked_for_review?: boolean
        }
      }
      review_queue: {
        Row: {
          id: string
          question_id: string
          flag_reason: string | null
          reviewer_id: string | null
          status: 'pending' | 'resolved'
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          question_id: string
          flag_reason?: string | null
          reviewer_id?: string | null
          status?: 'pending' | 'resolved'
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          question_id?: string
          flag_reason?: string | null
          reviewer_id?: string | null
          status?: 'pending' | 'resolved'
          notes?: string | null
          created_at?: string
        }
      }
      parser_logs: {
        Row: {
          id: string
          pdf_id: string
          level: 'info' | 'warn' | 'error'
          stage: string
          message: string
          details: Json
          created_at: string
        }
        Insert: {
          id?: string
          pdf_id: string
          level: 'info' | 'warn' | 'error'
          stage: string
          message: string
          details?: Json
          created_at?: string
        }
        Update: {
          id?: string
          pdf_id?: string
          level?: 'info' | 'warn' | 'error'
          stage?: string
          message?: string
          details?: Json
          created_at?: string
        }
      }
    }
  }
}
