import { Database } from './database'

export type DBProfile = Database['public']['Tables']['profiles']['Row']
export type DBSection = Database['public']['Tables']['sections']['Row']
export type DBPdf = Database['public']['Tables']['pdfs']['Row']
export type DBQuestion = Database['public']['Tables']['questions']['Row']
export type DBOption = Database['public']['Tables']['question_options']['Row']
export type DBTest = Database['public']['Tables']['tests']['Row']
export type DBTestAttempt = Database['public']['Tables']['test_attempts']['Row']
export type DBTestAnswer = Database['public']['Tables']['test_answers']['Row']
export type DBReviewQueue = Database['public']['Tables']['review_queue']['Row']
export type DBParserLog = Database['public']['Tables']['parser_logs']['Row']

// Domain Question Model with nested options
export interface QuestionWithOptions extends DBQuestion {
  options: DBOption[]
  section?: DBSection | null
}

// Parsed Question format from Parser Engine
export interface ParsedMCQ {
  questionNumber: number
  sectionName?: string
  questionText: string
  options: {
    A: string
    B: string
    C: string
    D: string
  }
  correctAnswer: 'A' | 'B' | 'C' | 'D' | null
  explanation?: string
  difficulty: 'easy' | 'medium' | 'hard'
  nature: 'factual' | 'conceptual' | 'analytical'
  tags: string[]
  parseConfidence: number
  needsManualReview: boolean
  flagReason?: string
}

// Attempt overview with details
export interface TestAttemptDetails extends DBTestAttempt {
  test: DBTest
  answers?: (DBTestAnswer & { question: QuestionWithOptions })[]
}

// User Dashboard & Section Performance Analytics Types
export interface SectionAnalytics {
  sectionId: string
  sectionName: string
  totalQuestions: number
  correctAnswers: number
  incorrectAnswers: number
  unansweredCount: number
  accuracy: number // percentage
  averageTimeSeconds: number
}

export interface UserPerformanceStats {
  totalAttempts: number
  overallAccuracy: number // percentage
  averageScore: number
  highestScore: number
  timeSpentSeconds: number
  sectionBreakdown: SectionAnalytics[]
  recentAttempts: {
    id: string
    testTitle: string
    score: number
    accuracy: number
    startedAt: string
    completedAt: string | null
  }[]
  improvementTrend: {
    date: string
    score: number
    accuracy: number
  }[]
}

export interface AdminStats {
  totalPdfs: number
  totalQuestions: number
  totalUsers: number
  totalAttempts: number
  pendingReviews: number
  parserAccuracy: number
  recentPdfs: DBPdf[]
  recentLogs: DBParserLog[]
}
