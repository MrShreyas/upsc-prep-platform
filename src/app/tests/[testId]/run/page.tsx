'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTestStore } from '@/store/testStore';
import { 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  CheckSquare, 
  Bookmark, 
  Maximize2, 
  Minimize2, 
  Loader2,
  Lock,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardTitle, CardFooter } from '@/components/ui/card';
import { toast } from 'sonner';

export default function TestRunner() {
  const router = useRouter();
  const { testId } = useParams();
  const attemptId = testId as string;

  const {
    questions,
    currentQuestionIndex,
    answers,
    secondsRemaining,
    timerActive,
    setQuestionIndex,
    selectOption,
    toggleMarked,
    tickTimer,
    incrementTimeSpent,
    resetTest,
  } = useTestStore();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Timer ticking handler
  useEffect(() => {
    if (!timerActive || secondsRemaining <= 0) return;
    
    const interval = setInterval(() => {
      tickTimer();
      incrementTimeSpent();
    }, 1000);

    return () => clearInterval(interval);
  }, [timerActive, secondsRemaining, tickTimer, incrementTimeSpent]);

  // Check for auto-submit when timer runs out
  useEffect(() => {
    if (timerActive && secondsRemaining === 0) {
      toast.warning('Time expired! Submitting test paper...');
      handleSubmitTest();
    }
  }, [secondsRemaining, timerActive]);

  // Sync active answer choice to database (autosave) on changes
  const handleSelectOption = async (option: 'A' | 'B' | 'C' | 'D' | null) => {
    const activeQ = questions[currentQuestionIndex];
    if (!activeQ) return;

    selectOption(activeQ.id, option);
    
    // Fire API request in background
    try {
      await fetch(`/api/tests/${attemptId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: activeQ.id,
          selectedOption: option,
          timeSpentSeconds: answers[activeQ.id]?.timeSpentSeconds || 0,
          markedForReview: answers[activeQ.id]?.markedForReview || false,
        }),
      });
    } catch (err) {
      console.warn('Autosave sync failed:', err);
    }
  };

  // Toggle Mark for review with DB sync
  const handleToggleMarked = async () => {
    const activeQ = questions[currentQuestionIndex];
    if (!activeQ) return;

    toggleMarked(activeQ.id);

    try {
      await fetch(`/api/tests/${attemptId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: activeQ.id,
          selectedOption: answers[activeQ.id]?.selectedOption || null,
          timeSpentSeconds: answers[activeQ.id]?.timeSpentSeconds || 0,
          markedForReview: !answers[activeQ.id]?.markedForReview,
        }),
      });
    } catch (err) {
      console.warn('Marked state sync failed:', err);
    }
  };

  // Submit mock test
  const handleSubmitTest = async () => {
    try {
      setSubmitting(true);
      const res = await fetch(`/api/tests/${attemptId}/submit`, {
        method: 'POST',
      });

      if (!res.ok) throw new Error('Submission failed');

      toast.success('Test paper submitted! Grading scorecard...');
      resetTest();
      
      // Exit fullscreen if active
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
      
      router.push(`/tests/results/${attemptId}`);
    } catch (err: any) {
      toast.error(err.message || 'Submission error');
      setSubmitting(false);
    }
  };

  // Fullscreen support
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch((err) => toast.error(`Error enabling fullscreen: ${err.message}`));
    } else {
      document.exitFullscreen()
        .then(() => setIsFullscreen(false));
    }
  };

  if (questions.length === 0) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-slate-100">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="text-sm font-semibold">Generating timed exam paper...</p>
        </div>
      </div>
    );
  }

  const activeQuestion = questions[currentQuestionIndex];
  const activeAnswer = answers[activeQuestion.id] || { selectedOption: null, markedForReview: false };

  // Timer format (HH:MM:SS)
  const formatTimer = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const timerWarning = secondsRemaining < 120; // Under 2 minutes warning

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 select-none overflow-hidden">
      {/* HEADER SECTION */}
      <header className="h-16 border-b border-slate-900 px-6 flex items-center justify-between bg-slate-950/80 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <Lock className="h-4.5 w-4.5 text-indigo-400" />
          <div>
            <h1 className="text-sm font-extrabold tracking-wide uppercase">UPSC Mock Exam Hall</h1>
            <span className="text-[10px] text-slate-500">Practice Attempt ID: {attemptId.substring(0, 8)}</span>
          </div>
        </div>

        {/* Timer Box */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-sm font-bold transition-all ${
          timerWarning ? 'bg-red-500/10 border-red-500 text-red-500 animate-pulse' : 'bg-slate-900 border-slate-800 text-slate-200'
        }`}>
          <Clock className="h-4 w-4" />
          <span>{formatTimer(secondsRemaining)}</span>
        </div>

        {/* Action Grid */}
        <div className="flex items-center gap-2">
          <Button
            onClick={toggleFullscreen}
            variant="outline"
            size="icon"
            className="border-slate-900 text-slate-400 hover:text-white"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
          <Button
            onClick={handleSubmitTest}
            disabled={submitting}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold h-9 shadow-md shadow-emerald-600/10"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit Exam'}
          </Button>
        </div>
      </header>

      {/* CORE WORKSPACE GRID */}
      <div className="flex-1 flex overflow-hidden">
        {/* QUESTION DISPLAY PANEL (3/4 Width) */}
        <main className="flex-1 p-6 flex flex-col justify-between overflow-y-auto">
          <Card className="bg-slate-900/15 border-slate-900/60 max-w-3xl w-full mx-auto my-auto shadow-xl overflow-auto">
            <CardHeader className="pb-4 border-b border-slate-900/80">
              <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center justify-between">
                <span>QUESTION {currentQuestionIndex + 1} OF {questions.length}</span>
                <span className="text-[10px] text-indigo-400 bg-indigo-500/5 px-2 py-0.5 rounded border border-indigo-500/10">
                  {activeQuestion.section?.name || 'Subject GS'}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="py-6 space-y-6">
              {/* Question Text */}
              <p className="text-sm md:text-base font-semibold leading-relaxed text-slate-200">
                {activeQuestion.question_text}
              </p>

              {/* MCQ Options List */}
              <div className="grid grid-cols-1 gap-2.5">
                {activeQuestion.options?.map((opt: any) => {
                  const letter = opt.option_letter;
                  const isSelected = activeAnswer.selectedOption === letter;
                  return (
                    <button
                      key={letter}
                      onClick={() => handleSelectOption(isSelected ? null : letter)}
                      className={`p-4 rounded-lg border text-left text-xs font-medium leading-relaxed transition-all flex items-center gap-3.5 ${
                        isSelected 
                          ? 'bg-indigo-600/10 border-indigo-600 text-white shadow-md shadow-indigo-600/5' 
                          : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800'
                      }`}
                    >
                      <span className={`h-6 w-6 rounded-md border text-xs font-bold flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-slate-900 border-slate-800 text-slate-500'
                      }`}>
                        {letter}
                      </span>
                      <span>{opt.option_text}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
            <CardFooter className="border-t border-slate-900/80 p-4 flex justify-between bg-slate-950/20">
              <Button
                onClick={() => setQuestionIndex(currentQuestionIndex - 1)}
                disabled={currentQuestionIndex === 0}
                variant="outline"
                className="border-slate-900 text-slate-400 hover:bg-slate-900 text-xs h-9"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back
              </Button>

              <div className="flex gap-2">
                <Button
                  onClick={handleToggleMarked}
                  variant="outline"
                  className={`border-slate-900 text-xs h-9 ${
                    activeAnswer.markedForReview ? 'bg-purple-600/10 border-purple-600 text-purple-400' : 'text-slate-400 hover:bg-slate-900'
                  }`}
                >
                  <Bookmark className="h-4 w-4 mr-1.5" />
                  {activeAnswer.markedForReview ? 'Marked' : 'Mark for Review'}
                </Button>
                
                {activeAnswer.selectedOption && (
                  <Button
                    onClick={() => handleSelectOption(null)}
                    variant="ghost"
                    className="text-xs h-9 text-slate-500 hover:text-slate-400"
                  >
                    Clear Choice
                  </Button>
                )}
              </div>

              <Button
                onClick={() => {
                  if (currentQuestionIndex < questions.length - 1) {
                    setQuestionIndex(currentQuestionIndex + 1);
                  } else {
                    handleSubmitTest();
                  }
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-9 font-semibold"
              >
                {currentQuestionIndex === questions.length - 1 ? 'Finish' : 'Next'}
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </CardFooter>
          </Card>
        </main>

        {/* QUESTION PALETTE PANEL (1/4 Width - Collapsible/hidden on phones) */}
        <aside className="hidden lg:flex w-72 border-l border-slate-900 bg-slate-950/40 flex-col p-6 overflow-y-auto justify-between shrink-0">
          <div className="space-y-6">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Question Palette</h2>
            
            {/* Grid numbers */}
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const ans = answers[q.id];
                const active = currentQuestionIndex === idx;
                
                // Color mapping: active/marked/answered/unvisited
                let colorClass = 'bg-slate-900 border-slate-800 text-slate-500';
                if (active) {
                  colorClass = 'bg-indigo-600 border-indigo-600 text-white font-bold ring-2 ring-indigo-600/40';
                } else if (ans?.markedForReview) {
                  colorClass = 'bg-purple-600/10 border-purple-500 text-purple-400 font-bold';
                } else if (ans?.selectedOption) {
                  colorClass = 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => setQuestionIndex(idx)}
                    className={`h-9 w-9 rounded-lg border text-xs flex items-center justify-center transition-all ${colorClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* PALETTE KEYS */}
          <div className="border-t border-slate-900 pt-6 space-y-2">
            <h3 className="text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-2">Palette Keys</h3>
            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 font-medium">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-emerald-500/10 border border-emerald-500" />
                Answered
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-purple-600/10 border border-purple-500" />
                Marked
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-indigo-600 border border-indigo-600" />
                Active
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-slate-900 border border-slate-800" />
                Not Visited
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
