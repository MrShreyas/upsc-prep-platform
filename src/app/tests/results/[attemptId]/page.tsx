'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { TestAttemptDetails } from '@/types';
import { 
  Trophy, 
  Target, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Sparkles, 
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Loader2,
  BookOpen
} from 'lucide-react';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';

export default function TestResults() {
  const { attemptId } = useParams();

  // Fetch results
  const { data: results, isLoading } = useQuery<TestAttemptDetails>({
    queryKey: ['testResults', attemptId],
    queryFn: async () => {
      const res = await fetch(`/api/tests/${attemptId}/results`);
      if (!res.ok) throw new Error('Failed to load test results');
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!results) {
    return (
      <div className="text-center py-12 text-slate-500">
        Results not found for attempt ID: {attemptId}
      </div>
    );
  }

  const { test } = results;
  const answers = results.answers || [];
  
  // Percentile approximation
  const score = Number(results.score || 0);
  let percentile = 50.0;
  let rankEstimate = 'Candidate (Needs Revision)';
  let advice = 'Review your mistakes and focus on your weaker sections before taking another attempt.';

  if (score >= 120) {
    percentile = 99.1;
    rankEstimate = 'High Performer (IFS/IAS Grade)';
    advice = 'Excellent score! Your concepts are solid. Maintain this standard.';
  } else if (score >= 100) {
    percentile = 96.5;
    rankEstimate = 'Officer Grade (Pre-qualified)';
    advice = 'Very strong attempt. Minor errors in conceptual details detected. Revise explanations.';
  } else if (score >= 85) {
    percentile = 88.0;
    rankEstimate = 'Aspirant Grade (Borderline)';
    advice = 'Borderline score. Analyze incorrect answers carefully to gain 10-15 more marks.';
  } else if (score >= 70) {
    percentile = 72.2;
    rankEstimate = 'Junior Aspirant';
  }

  const totalQuestions = results.total_correct + results.total_incorrect + results.total_unanswered;
  const timeSpentMins = Math.round(results.time_spent_seconds / 60);

  // Performance data for charts
  const chartData = [
    { name: 'Correct', count: results.total_correct, color: '#10b981' },
    { name: 'Wrong', count: results.total_incorrect, color: '#ef4444' },
    { name: 'Skipped', count: results.total_unanswered, color: '#64748b' }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-16">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Link href="/dashboard" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-white mb-2">
            <ArrowLeft className="h-3.5 w-3.5 mr-1" />
            Back to Dashboard
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight">Mock Graded Scorecard</h1>
          <p className="text-slate-400 text-sm mt-1">
            Exam Sheet: <span className="text-indigo-400 font-semibold">{test?.title}</span>
          </p>
        </div>
      </div>

      {/* GRADED HIGHLIGHT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/30 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Graded Score</CardTitle>
            <Trophy className="h-4 w-4 text-indigo-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-indigo-400">{results.score} <span className="text-sm font-semibold text-slate-500">/ {test?.total_marks}</span></div>
            <p className="text-[10px] text-slate-500 mt-1">UPSC rules (+2.0 / -0.666)</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/30 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Attempt Accuracy</CardTitle>
            <Target className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-emerald-400">
              {totalQuestions - results.total_unanswered > 0 
                ? Math.round((results.total_correct / (totalQuestions - results.total_unanswered)) * 100)
                : 0}%
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Ratio of correct answers chosen</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/30 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Time Consumed</CardTitle>
            <Clock className="h-4 w-4 text-cyan-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold">{timeSpentMins} <span className="text-sm font-semibold text-slate-500">mins</span></div>
            <p className="text-[10px] text-slate-500 mt-1">Average: {totalQuestions > 0 ? Math.round(results.time_spent_seconds / totalQuestions) : 0} seconds/question</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/30 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Percentile Rank</CardTitle>
            <Sparkles className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-purple-400">{percentile}th <span className="text-sm font-semibold text-slate-500">pct</span></div>
            <p className="text-[10px] text-slate-500 mt-1">{rankEstimate}</p>
          </CardContent>
        </Card>
      </div>

      {/* ADVISORY ROW */}
      <div className="bg-indigo-950/20 border border-indigo-900/50 rounded-xl p-4 flex gap-3">
        <Sparkles className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Expert Aspirant Feedback</h4>
          <p className="text-xs text-slate-400 leading-relaxed">{advice}</p>
        </div>
      </div>

      {/* DETAILED RATIOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="bg-slate-900/20 border-slate-800">
          <CardHeader>
            <CardTitle className="text-base font-bold">Answer Breakdown</CardTitle>
            <CardDescription>Ratios of correct, incorrect, and skipped selections.</CardDescription>
          </CardHeader>
          <CardContent className="h-64 flex flex-col justify-between">
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                  <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 bg-emerald-500/5 border border-emerald-500/10 rounded-lg text-emerald-400">
                <span className="block text-lg font-bold">{results.total_correct}</span>
                Correct
              </div>
              <div className="p-2 bg-red-500/5 border border-red-500/10 rounded-lg text-red-400">
                <span className="block text-lg font-bold">{results.total_incorrect}</span>
                Wrong
              </div>
              <div className="p-2 bg-slate-900/40 border border-slate-800 rounded-lg text-slate-400">
                <span className="block text-lg font-bold">{results.total_unanswered}</span>
                Skipped
              </div>
            </div>
          </CardContent>
        </Card>

        {/* REVIEW SHEET (2/3 Cols) */}
        <Card className="bg-slate-900/20 border-slate-800 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-bold">Question Audit & Explanation Panel</CardTitle>
            <CardDescription>Scroll through your questions to study core UPSC explanations.</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[380px] overflow-y-auto space-y-4 pr-2">
            {answers.map((ans, idx) => {
              const q = ans.question;
              const isCorrect = ans.is_correct;
              const selected = ans.selected_option_letter;
              const correct = q.correct_answer;

              return (
                <div key={ans.id} className="p-4 rounded-xl border border-slate-800 bg-slate-950/40 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-900 pb-2">
                    <span className="text-xs font-bold text-slate-500 uppercase">
                      Q.{q.question_number} &bull; {q.section?.name || 'GS'}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      selected === null ? 'bg-slate-900 text-slate-500' :
                      isCorrect ? 'bg-emerald-500/10 text-emerald-400' :
                      'bg-red-500/10 text-red-400'
                    }`}>
                      {selected === null && 'Skipped'}
                      {selected !== null && isCorrect && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {selected !== null && isCorrect && 'Correct'}
                      {selected !== null && !isCorrect && <XCircle className="h-3.5 w-3.5" />}
                      {selected !== null && !isCorrect && 'Wrong'}
                    </span>
                  </div>

                  <p className="text-xs font-semibold leading-relaxed text-slate-200">
                    {q.question_text}
                  </p>

                  {/* Options Audit */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    {q.options?.map((opt: any) => {
                      const letter = opt.option_letter;
                      const isUserSelected = selected === letter;
                      const isCorrectAnswer = correct === letter;
                      
                      let optBorder = 'border-slate-900 bg-slate-950/40 text-slate-500';
                      if (isCorrectAnswer) {
                        optBorder = 'border-emerald-500/40 bg-emerald-500/5 text-emerald-400';
                      } else if (isUserSelected && !isCorrectAnswer) {
                        optBorder = 'border-red-500/40 bg-red-500/5 text-red-400';
                      }

                      return (
                        <div key={letter} className={`p-2 rounded-lg border flex items-center gap-2 ${optBorder}`}>
                          <span className={`h-5 w-5 rounded text-[10px] font-bold flex items-center justify-center shrink-0 ${
                            isCorrectAnswer ? 'bg-emerald-500 text-slate-950' :
                            isUserSelected ? 'bg-red-500 text-slate-950' : 'bg-slate-900 text-slate-500'
                          }`}>
                            {letter}
                          </span>
                          <span className="truncate">{opt.option_text}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation panel */}
                  <div className="p-3 bg-slate-900/60 rounded-lg text-xs leading-relaxed text-slate-400 border-l-2 border-indigo-500 space-y-1">
                    <span className="font-bold text-[10px] uppercase text-indigo-400 block tracking-wider">Explanation</span>
                    <p>{q.explanation || 'No explanation available.'}</p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
