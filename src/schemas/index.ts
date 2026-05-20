import { z } from 'zod';

// Authentication Validations
export const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters long' }),
});

export const signupSchema = z.object({
  fullName: z.string().min(2, { message: 'Full name must be at least 2 characters long' }),
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters long' }),
});

// Test Configurator Validations
export const testConfigSchema = z.object({
  sectionId: z.string().uuid().or(z.literal('')).optional(),
  questionCount: z.number().min(5).max(100),
  durationMinutes: z.number().min(10).max(180),
});

// Question / Option Validations (for Review Queue & manual modifications)
export const optionSchema = z.object({
  A: z.string().min(1, { message: 'Option A cannot be empty' }),
  B: z.string().min(1, { message: 'Option B cannot be empty' }),
  C: z.string().min(1, { message: 'Option C cannot be empty' }),
  D: z.string().min(1, { message: 'Option D cannot be empty' }),
});

export const questionSaveSchema = z.object({
  questionId: z.string().uuid(),
  questionText: z.string().min(10, { message: 'Question prompt must be at least 10 characters long' }),
  correctAnswer: z.enum(['A', 'B', 'C', 'D']),
  explanation: z.string().min(10, { message: 'Explanation must be at least 10 characters long' }),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  nature: z.enum(['factual', 'conceptual', 'analytical']).optional(),
  options: optionSchema,
});
