'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { useTestStore } from '@/store/testStore';
import { 
  BookOpen, 
  HelpCircle, 
  Clock, 
  ShieldAlert, 
  ChevronRight, 
  Loader2,
  ListFilter
} from 'lucide-react';
import { Card, CardHeader, CardContent, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function ConfigureTest() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { startTest } = useTestStore();

  const [selectedSection, setSelectedSection] = useState<string>('');
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [durationMinutes, setDurationMinutes] = useState<number>(40);

  // Fetch sections
  const { data: sections, isLoading: sectionsLoading } = useQuery<any[]>({
    queryKey: ['sections'],
    queryFn: async () => {
      // In a real app we fetch sections, but let's query profiles/sections
      // Since it maps to supabase, query directly. Let's do static fallback + fetch
      try {
        const res = await fetch('/api/parser/review'); // Just fallback to get sections, or direct query
        // Let's create static sections if db is not populated
        return [
          { id: '', name: 'Mixed Syllabus (All Subjects)' },
          { id: 'polity', name: 'Indian Polity & Governance' },
          { id: 'history', name: 'History of India & National Movement' },
          { id: 'geography', name: 'Geography (Physical, Social, Economic)' },
          { id: 'economy', name: 'Economic & Social Development' },
          { id: 'environment', name: 'Environment, Ecology & Biodiversity' },
          { id: 'scitech', name: 'Science & Technology' }
        ];
      } catch {
        return [];
      }
    }
  });

  // Start test mutation
  const startTestMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('User session expired');
      const res = await fetch('/api/tests/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionId: selectedSection || undefined,
          questionCount,
          durationMinutes,
          userId: user.id,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to initialize mock test');
      }

      return res.json();
    },
    onSuccess: (data) => {
      toast.success('Mock Test generated successfully! Entering arena...');
      // Initialize the Zustand state store with the scrubbed questions
      startTest(data.attemptId, data.questions, durationMinutes);
      // Navigate to the test taking fullscreen runner
      router.push(`/tests/${data.attemptId}/run`);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to start test. Please verify approved questions.');
    },
  });

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500 py-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Timed Mock Arena</h1>
        <p className="text-slate-400 text-sm mt-1">
          Configure your mock test. You can choose specific UPSC categories, limit question volumes, and set exam room timers.
        </p>
      </div>

      <Card className="bg-slate-900/30 border-slate-800 backdrop-blur-xl">
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <ListFilter className="h-5 w-5 text-indigo-400" />
            Test Configurator
          </CardTitle>
          <CardDescription className="text-xs">Customize your test parameters below.</CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          {/* Section/Subject */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Syllabus Area</label>
            <div className="grid grid-cols-1 gap-2">
              {sections?.map((sec) => (
                <button
                  key={sec.id}
                  onClick={() => setSelectedSection(sec.id)}
                  className={`p-3 rounded-lg border text-left text-xs font-medium transition-all flex items-center justify-between ${
                    selectedSection === sec.id
                      ? 'bg-indigo-600/10 border-indigo-600 text-white shadow-md shadow-indigo-600/5'
                      : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-indigo-400 shrink-0" />
                    {sec.name}
                  </span>
                  {selectedSection === sec.id && <ChevronRight className="h-4 w-4 text-indigo-400" />}
                </button>
              ))}
            </div>
          </div>

          {/* Question Volume */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <HelpCircle className="h-4 w-4 text-slate-500" />
              Question Count
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[10, 20, 50, 100].map((num) => (
                <button
                  key={num}
                  onClick={() => setQuestionCount(num)}
                  className={`py-2 text-xs font-semibold rounded-lg border transition-all ${
                    questionCount === num
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {num} Qs
                </button>
              ))}
            </div>
          </div>

          {/* Time Limit */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-slate-500" />
              Duration Limit
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[15, 30, 60, 120].map((mins) => (
                <button
                  key={mins}
                  onClick={() => setDurationMinutes(mins)}
                  className={`py-2 text-xs font-semibold rounded-lg border transition-all ${
                    durationMinutes === mins
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {mins} mins
                </button>
              ))}
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t border-slate-800/80 p-4 bg-slate-900/50 rounded-b-xl">
          <Button
            onClick={() => startTestMutation.mutate()}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/30 flex items-center justify-center py-5 rounded-lg"
            disabled={startTestMutation.isPending}
          >
            {startTestMutation.isPending ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : (
              <ChevronRight className="h-5 w-5 mr-1" />
            )}
            Enter Exam Room
          </Button>
        </CardFooter>
      </Card>
      
      {/* EXAM HALL ADVISORY */}
      <div className="bg-slate-900/20 border border-slate-800/80 rounded-xl p-4 flex gap-3">
        <ShieldAlert className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Exam Hall Code of Conduct</h4>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Entering the exam room initiates a timed fullscreen mock session. 
            Closing the browser tab, refreshing, or abandoning the page will auto-submit the exam sheet with logged questions. 
            Correct answers yield +2.0 marks, incorrect options incur a penalty of -0.66 marks.
          </p>
        </div>
      </div>
    </div>
  );
}
