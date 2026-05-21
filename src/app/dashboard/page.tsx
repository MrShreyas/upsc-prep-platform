'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { UserPerformanceStats } from '@/types';
import { 
  Trophy, 
  Target, 
  Clock, 
  LineChart as LineIcon, 
  AlertCircle, 
  ArrowUpRight,
  BookOpen, 
  HelpCircle,
  TrendingUp,
  Activity,
  History as HistoryIcon
} from 'lucide-react';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

export default function UserDashboard() {
  const { user } = useAuthStore();
  const userId = user?.id;

  const { data: stats, isLoading } = useQuery<UserPerformanceStats>({
    queryKey: ['userAnalytics', userId],
    queryFn: async () => {
      if (!userId) throw new Error('No user profile initialized');
      const res = await fetch(`/api/tests/analytics?userId=${userId}`);
      if (!res.ok) throw new Error('Failed to load user analytics');
      return res.json();
    },
    enabled: !!userId,
  });

  const radarData = stats?.sectionBreakdown?.map(sec => ({
    subject: sec.sectionName,
    accuracy: sec.accuracy,
    fullMark: 100,
  })) || [];

  const trendData = stats?.improvementTrend || [];

  // Identify weak areas (accuracy < 60%)
  const weakSections = stats?.sectionBreakdown?.filter(sec => sec.accuracy < 60) || [];
  
  // Format total practice time
  const formatTime = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Candidate Arena</h1>
          <p className="text-slate-400 text-sm mt-1">
            Welcome back, <span className="text-indigo-400 font-bold">{user?.full_name}</span>. Monitor subjects, take mock exams, and view insights.
          </p>
        </div>
        <Link href="/tests">
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/20">
            Launch Mock Test
            <ArrowUpRight className="h-4 w-4 ml-1.5" />
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="h-28 bg-slate-900/40 border border-slate-800 rounded-xl" />
          ))}
        </div>
      ) : !stats || stats.totalAttempts === 0 ? (
        /* Empty State */
        <Card className="bg-slate-900/20 border-slate-800 p-8 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
            <Trophy className="h-7 w-7" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold">No Mock Attempts Recorded</CardTitle>
            <CardDescription className="max-w-md mx-auto text-xs mt-1 text-slate-400">
              Welcome to the UPSC prep engine! Launch your first practice exam to gather diagnostic analytics on weak topics, timing constraints, and scores.
            </CardDescription>
          </div>
          <Link href="/tests">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs">
              Take Diagnostic Test
            </Button>
          </Link>
        </Card>
      ) : (
        <>
          {/* USER STATISTICS OVERVIEW */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-slate-900/30 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Practice Score</CardTitle>
                <Trophy className="h-4 w-4 text-amber-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">{stats.averageScore} <span className="text-sm font-semibold text-slate-500">avg</span></div>
                <p className="text-[10px] text-slate-500 mt-1">Personal best: {stats.highestScore} marks</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/30 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overall Accuracy</CardTitle>
                <Target className="h-4 w-4 text-emerald-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">{stats.overallAccuracy}%</div>
                <p className="text-[10px] text-slate-500 mt-1">Correct-to-answered ratio</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/30 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Test Sessions</CardTitle>
                <Activity className="h-4 w-4 text-indigo-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">{stats.totalAttempts}</div>
                <p className="text-[10px] text-slate-500 mt-1">UPSC timed tests submitted</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/30 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Time Spent</CardTitle>
                <Clock className="h-4 w-4 text-cyan-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">{formatTime(stats.timeSpentSeconds)}</div>
                <p className="text-[10px] text-slate-500 mt-1">Cumulative time answering questions</p>
              </CardContent>
            </Card>
          </div>

          {/* WEAK SECTION ALERTS */}
          {weakSections.length > 0 && (
            <div className="bg-red-950/20 border border-red-900/50 rounded-xl p-4 flex gap-3">
              <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Priority Revision Suggested</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Your accuracy rates in the following subjects are below 60%: {' '}
                  <span className="text-red-400 font-semibold">
                    {weakSections.map(s => `${s.sectionName} (${s.accuracy}%)`).join(', ')}
                  </span>. 
                  We recommend focusing on these topics during your upcoming mock test configuration setups.
                </p>
              </div>
            </div>
          )}

          {/* CHARTS CONTAINER */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* RADAR CHART (1/3 Cols) */}
            <Card className="bg-slate-900/20 border-slate-800">
              <CardHeader>
                <CardTitle className="text-base font-bold">Subject Diagnostics</CardTitle>
                <CardDescription>Accuracy rates across different UPSC syllabus subjects.</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {radarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis dataKey="subject" stroke="#94a3b8" fontSize={9} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" fontSize={8} />
                      <Radar name="Accuracy" dataKey="accuracy" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-500 text-xs">No subject-wise accuracy metrics yet.</div>
                )}
              </CardContent>
            </Card>

            {/* LINE CHART (2/3 Cols) */}
            <Card className="bg-slate-900/20 border-slate-800 lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base font-bold">Preparation Trend Graph</CardTitle>
                <CardDescription>Accuracy and test score trajectories chronologically.</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {trendData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }} />
                      <Line type="monotone" dataKey="score" name="Score (Marks)" stroke="#6366f1" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="accuracy" name="Accuracy (%)" stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-500 text-sm">Not enough data to calculate trends.</div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* HISTORICAL ATTEMPTS */}
          <Card className="bg-slate-900/20 border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <HistoryIcon className="h-5 w-5 text-indigo-400" />
                  Mock Test History
                </CardTitle>
                <CardDescription>Review scores and section-wise results from past exams.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="border-slate-800">
                    <TableRow className="hover:bg-transparent border-slate-800">
                      <TableHead className="text-slate-500">Mock Exam Name</TableHead>
                      <TableHead className="text-slate-500">Date Attempted</TableHead>
                      <TableHead className="text-slate-500">Final Score</TableHead>
                      <TableHead className="text-slate-500">Accuracy</TableHead>
                      <TableHead className="text-slate-500 text-right">Review Answers</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentAttempts.map((attempt) => (
                      <TableRow key={attempt.id} className="border-slate-800/80 hover:bg-slate-900/20">
                        <TableCell className="font-semibold">{attempt.testTitle}</TableCell>
                        <TableCell className="text-slate-400 text-xs">
                          {new Date(attempt.startedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="font-bold text-indigo-400">{attempt.score} pts</TableCell>
                        <TableCell className="font-semibold text-emerald-400">{attempt.accuracy}%</TableCell>
                        <TableCell className="text-right">
                          <Link href={`/tests/results/${attempt.id}`}>
                            <Button size="sm" variant="ghost" className="text-xs text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10">
                              Details
                              <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
