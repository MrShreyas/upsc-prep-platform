'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { QuestionWithOptions } from '@/types';
import { 
  ClipboardList, 
  CheckCircle2, 
  Trash2, 
  Loader2, 
  AlertTriangle,
  HelpCircle,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { Card, CardHeader, CardContent, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function AdminReview() {
  const queryClient = useQueryClient();
  const [selectedQuestion, setSelectedQuestion] = useState<any | null>(null);

  // Form states for active edit panel
  const [questionText, setQuestionText] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [explanation, setExplanation] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  // Fetch pending review items
  const { data: queue, isLoading } = useQuery<any[]>({
    queryKey: ['reviewQueue'],
    queryFn: async () => {
      const res = await fetch('/api/parser/review');
      if (!res.ok) throw new Error('Failed to load review queue');
      return res.json();
    },
  });

  const handleSelectQuestion = (q: any) => {
    setSelectedQuestion(q);
    setQuestionText(q.question_text || '');
    
    // Map options
    const optA = q.options?.find((o: any) => o.option_letter === 'A')?.option_text || '';
    const optB = q.options?.find((o: any) => o.option_letter === 'B')?.option_text || '';
    const optC = q.options?.find((o: any) => o.option_letter === 'C')?.option_text || '';
    const optD = q.options?.find((o: any) => o.option_letter === 'D')?.option_text || '';
    
    setOptionA(optA);
    setOptionB(optB);
    setOptionC(optC);
    setOptionD(optD);
    setCorrectAnswer(q.correct_answer || 'A');
    setExplanation(q.explanation || '');
    setDifficulty(q.difficulty || 'medium');
  };

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedQuestion) return;
      const res = await fetch('/api/parser/review', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: selectedQuestion.id,
          questionText,
          correctAnswer,
          explanation,
          difficulty,
          options: {
            A: optionA,
            B: optionB,
            C: optionC,
            D: optionD,
          },
        }),
      });

      if (!res.ok) throw new Error('Failed to approve question');
      return res.json();
    },
    onSuccess: () => {
      toast.success('Question approved and added to main test pool!');
      queryClient.invalidateQueries({ queryKey: ['reviewQueue'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      setSelectedQuestion(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Approval failed.');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (questionId: string) => {
      const res = await fetch(`/api/parser/review?questionId=${questionId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete question');
      return res.json();
    },
    onSuccess: () => {
      toast.success('Question discarded successfully');
      queryClient.invalidateQueries({ queryKey: ['reviewQueue'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      setSelectedQuestion(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Deletion failed.');
    },
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Manual Review Pipeline</h1>
        <p className="text-slate-400 text-sm mt-1">
          Inspect, modify, and authorize questions flagged during automated PDF parsing.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* LIST PANEL (2/5 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="bg-slate-900/20 border-slate-800">
            <CardHeader className="pb-3 border-b border-slate-800">
              <CardTitle className="text-sm font-bold flex items-center justify-between">
                <span>Flagged Queue</span>
                <span className="bg-indigo-600/10 text-indigo-400 px-2 py-0.5 rounded-full text-xs">
                  {queue?.length || 0} Pending
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 max-h-[600px] overflow-y-auto space-y-2">
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-500" />
                </div>
              ) : queue && queue.length > 0 ? (
                queue.map((item) => {
                  const active = selectedQuestion?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectQuestion(item)}
                      className={`p-3 rounded-lg border transition-all cursor-pointer ${
                        active 
                          ? 'bg-indigo-600/10 border-indigo-600 shadow-md shadow-indigo-600/5' 
                          : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                          Q.{item.question_number} &bull; {item.section?.name || 'GS'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-amber-500 bg-amber-500/5 px-1.5 py-0.5 rounded border border-amber-500/10 max-w-[120px] truncate">
                          <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                          {item.flag_reason || 'Needs review'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                        {item.question_text}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="text-center text-slate-500 py-12 text-xs flex flex-col items-center gap-2">
                  <ClipboardList className="h-8 w-8 text-slate-700" />
                  No questions currently require review. All parsed material is clean!
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* EDITOR PANEL (3/5 Cols) */}
        <div className="lg:col-span-3">
          {selectedQuestion ? (
            <Card className="bg-slate-900/30 border-slate-800 sticky top-4">
              <CardHeader className="border-b border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base font-bold">
                      Question Editor: Q.{selectedQuestion.question_number}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Flag reason: <span className="text-amber-400 font-semibold">{selectedQuestion.flag_reason}</span>
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => deleteMutation.mutate(selectedQuestion.id)}
                    variant="ghost"
                    size="icon"
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    title="Discard Question"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-4 max-h-[500px] overflow-y-auto">
                {/* Question Text */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Question Prompt</label>
                  <textarea
                    rows={4}
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs leading-relaxed text-slate-200 focus:outline-none focus:border-indigo-600"
                  />
                </div>

                {/* Options */}
                <div className="space-y-3">
                  <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Options</label>
                  <div className="grid grid-cols-1 gap-2">
                    {['A', 'B', 'C', 'D'].map((letter) => {
                      const value = letter === 'A' ? optionA : letter === 'B' ? optionB : letter === 'C' ? optionC : optionD;
                      const setter = letter === 'A' ? setOptionA : letter === 'B' ? setOptionB : letter === 'C' ? setOptionC : setOptionD;
                      return (
                        <div key={letter} className="flex items-center gap-2">
                          <span className={`h-7 w-7 rounded-lg border text-xs font-bold flex items-center justify-center shrink-0 ${
                            correctAnswer === letter ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}>
                            {letter}
                          </span>
                          <Input
                            type="text"
                            value={value}
                            onChange={(e) => setter(e.target.value)}
                            className="bg-slate-950 border-slate-800 text-xs text-white placeholder-slate-700 focus-visible:ring-indigo-600 h-9"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Grid Correct Ans & Difficulty */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Correct Answer</label>
                    <div className="flex border border-slate-800 rounded-lg p-0.5 bg-slate-950">
                      {['A', 'B', 'C', 'D'].map((letter) => (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => setCorrectAnswer(letter as any)}
                          className={`flex-1 py-1 text-xs font-bold rounded-md transition-all ${
                            correctAnswer === letter ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {letter}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Difficulty</label>
                    <div className="flex border border-slate-800 rounded-lg p-0.5 bg-slate-950">
                      {['easy', 'medium', 'hard'].map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setDifficulty(level as any)}
                          className={`flex-1 py-1 text-[10px] font-bold rounded-md transition-all uppercase tracking-wider ${
                            difficulty === level ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Explanation */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Explanation</label>
                  <textarea
                    rows={4}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs leading-relaxed text-slate-200 focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </CardContent>
              <CardFooter className="border-t border-slate-800 p-4 flex justify-end gap-2 bg-slate-900/50 rounded-b-xl">
                <Button
                  onClick={() => setSelectedQuestion(null)}
                  variant="outline"
                  className="border-slate-800 text-slate-400 hover:bg-slate-800 text-xs h-9"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => approveMutation.mutate()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-9 font-semibold"
                  disabled={approveMutation.isPending}
                >
                  {approveMutation.isPending ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-2" /> : <CheckCircle2 className="h-4.5 w-4.5 mr-2" />}
                  Approve Question
                </Button>
              </CardFooter>
            </Card>
          ) : (
            <div className="h-full border border-slate-800 border-dashed rounded-xl flex flex-col items-center justify-center text-center p-8 text-slate-500 min-h-[300px]">
              <HelpCircle className="h-10 w-10 text-slate-700 mb-2" />
              <p className="text-sm font-semibold">No Question Selected</p>
              <p className="text-xs text-slate-500 mt-1 max-w-[240px]">
                Click on any flagged card on the left panel to review coordinates, verify text formatting, and approve correct answers.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
