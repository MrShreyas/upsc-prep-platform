import { create } from 'zustand';
import { QuestionWithOptions } from '@/types';

interface AnswerState {
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
  timeSpentSeconds: number;
  markedForReview: boolean;
}

interface TestState {
  attemptId: string | null;
  questions: Omit<QuestionWithOptions, 'correct_answer' | 'explanation'>[];
  currentQuestionIndex: number;
  answers: Record<string, AnswerState>;
  secondsRemaining: number;
  timerActive: boolean;
  
  // Actions
  startTest: (attemptId: string, questions: Omit<QuestionWithOptions, 'correct_answer' | 'explanation'>[], durationMinutes: number) => void;
  setQuestionIndex: (index: number) => void;
  selectOption: (questionId: string, option: 'A' | 'B' | 'C' | 'D' | null) => void;
  toggleMarked: (questionId: string) => void;
  tickTimer: () => void;
  incrementTimeSpent: () => void;
  resetTest: () => void;
}

export const useTestStore = create<TestState>((set, get) => ({
  attemptId: null,
  questions: [],
  currentQuestionIndex: 0,
  answers: {},
  secondsRemaining: 0,
  timerActive: false,

  startTest: (attemptId, questions, durationMinutes) => {
    const initialAnswers: Record<string, AnswerState> = {};
    questions.forEach((q) => {
      initialAnswers[q.id] = {
        selectedOption: null,
        timeSpentSeconds: 0,
        markedForReview: false,
      };
    });

    set({
      attemptId,
      questions,
      currentQuestionIndex: 0,
      answers: initialAnswers,
      secondsRemaining: durationMinutes * 60,
      timerActive: true,
    });
  },

  setQuestionIndex: (index) => {
    const { questions } = get();
    if (index >= 0 && index < questions.length) {
      set({ currentQuestionIndex: index });
    }
  },

  selectOption: (questionId, option) => {
    set((state) => {
      const currentAns = state.answers[questionId] || { timeSpentSeconds: 0, markedForReview: false };
      return {
        answers: {
          ...state.answers,
          [questionId]: {
            ...currentAns,
            selectedOption: option,
          },
        },
      };
    });
  },

  toggleMarked: (questionId) => {
    set((state) => {
      const currentAns = state.answers[questionId] || { selectedOption: null, timeSpentSeconds: 0 };
      return {
        answers: {
          ...state.answers,
          [questionId]: {
            ...currentAns,
            markedForReview: !currentAns.markedForReview,
          },
        },
      };
    });
  },

  tickTimer: () => {
    set((state) => {
      if (state.secondsRemaining <= 1) {
        return { secondsRemaining: 0, timerActive: false };
      }
      return { secondsRemaining: state.secondsRemaining - 1 };
    });
  },

  incrementTimeSpent: () => {
    const { questions, currentQuestionIndex, timerActive } = get();
    if (!timerActive || questions.length === 0) return;

    const currentQuestion = questions[currentQuestionIndex];
    set((state) => {
      const currentAns = state.answers[currentQuestion.id] || { selectedOption: null, markedForReview: false, timeSpentSeconds: 0 };
      return {
        answers: {
          ...state.answers,
          [currentQuestion.id]: {
            ...currentAns,
            timeSpentSeconds: currentAns.timeSpentSeconds + 1,
          },
        },
      };
    });
  },

  resetTest: () => {
    set({
      attemptId: null,
      questions: [],
      currentQuestionIndex: 0,
      answers: {},
      secondsRemaining: 0,
      timerActive: false,
    });
  },
}));
