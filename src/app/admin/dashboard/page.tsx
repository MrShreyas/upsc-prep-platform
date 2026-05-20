'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AdminStats } from '@/types';
import { 
  FileText, 
  HelpCircle, 
  Users, 
  ClipboardCheck, 
  AlertTriangle, 
  Percent, 
  RefreshCw, 
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart,
  Area 
} from 'recharts';

export default function AdminDashboard() {
  const { data: stats, isLoading, refetch, isRefetching } = useQuery<AdminStats>({
    queryKey: ['adminStats'],
    queryFn: async () => {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Failed to fetch admin stats');
      return res.json();
    },
  });

  const chartData = stats?.recentPdfs?.map(pdf => ({
    name: pdf.filename.length > 15 ? pdf.filename.substring(0, 12) + '...' : pdf.filename,
    questions: pdf.total_questions,
    accuracy: pdf.accuracy_score,
  })).reverse() || [];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Dashboard Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Admin Command Center</h1>
          <p className="text-slate-400 text-sm mt-1">
            Monitor PDF parsing metrics, resolve review backlogs, and view system logs.
          </p>
        </div>
        <Button
          onClick={() => refetch()}
          variant="outline"
          disabled={isLoading || isRefetching}
          className="border-slate-800 text-slate-300 hover:bg-slate-900 self-start"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isRefetching ? 'animate-spin' : ''}`} />
          Reload Data
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="h-32 bg-slate-900/40 border border-slate-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* STATS HIGHLIGHTS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-slate-900/30 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Documents</CardTitle>
                <FileText className="h-4 w-4 text-indigo-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">{stats?.totalPdfs}</div>
                <p className="text-[10px] text-slate-500 mt-1">UPSC PDFs parsed successfully</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/30 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Questions</CardTitle>
                <HelpCircle className="h-4 w-4 text-cyan-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">{stats?.totalQuestions}</div>
                <p className="text-[10px] text-slate-500 mt-1">Stored in question bank pool</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/30 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Students</CardTitle>
                <Users className="h-4 w-4 text-emerald-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">{stats?.totalUsers}</div>
                <p className="text-[10px] text-slate-500 mt-1">Signed up profiles using platform</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/30 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Mock Tests Taken</CardTitle>
                <ClipboardCheck className="h-4 w-4 text-amber-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">{stats?.totalAttempts}</div>
                <p className="text-[10px] text-slate-500 mt-1">Total timed test sessions graded</p>
              </CardContent>
            </Card>
          </div>

          {/* CRITICAL ACTIONS ALERTS */}
          {stats && stats.pendingReviews > 0 && (
            <div className="bg-amber-950/20 border border-amber-900/50 rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-200">Pending Review Pipeline Backlog</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    There are {stats.pendingReviews} questions flagged for low confidence parsing. Please inspect and approve them.
                  </p>
                </div>
              </div>
              <Link href="/admin/review">
                <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white font-medium shrink-0">
                  Open Review Queue
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          )}

          {/* CHARTS SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="bg-slate-900/20 border-slate-800 lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base font-bold">Parser Integrity Trend</CardTitle>
                <CardDescription>Questions extracted and parser confidence accuracy across recent uploads.</CardDescription>
              </CardHeader>
              <CardContent className="h-80">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorQs" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }} />
                      <Area type="monotone" dataKey="questions" name="Questions Extracted" stroke="#6366f1" fillOpacity={1} fill="url(#colorQs)" strokeWidth={2} />
                      <Area type="monotone" dataKey="accuracy" name="Accuracy Score (%)" stroke="#06b6d4" fill="none" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-500 text-sm">No PDF data available to render charts.</div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-slate-900/20 border-slate-800">
              <CardHeader>
                <CardTitle className="text-base font-bold">Extraction Metrics</CardTitle>
                <CardDescription>Core details of the parser engine accuracy.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 flex flex-col justify-center h-72">
                <div className="flex items-center gap-4 justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                      <Percent className="h-5 w-5 text-indigo-400" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400">Mean Parser Accuracy</p>
                      <span className="text-lg font-bold">{stats?.parserAccuracy}%</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                      <Layers className="h-5 w-5 text-cyan-400" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400">Questions per PDF Avg</p>
                      <span className="text-lg font-bold">
                        {stats && stats.totalPdfs > 0 ? Math.round(stats.totalQuestions / stats.totalPdfs) : 0} Qs
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400">Review Queue Health</p>
                      <span className="text-lg font-bold">
                        {stats && stats.totalQuestions > 0 ? parseFloat((100 - (stats.pendingReviews / stats.totalQuestions) * 100).toFixed(1)) : 100}% Clean
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* RECENT UPLOADS TABLE */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card className="bg-slate-900/20 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold">Recently Uploaded PDFs</CardTitle>
                  <CardDescription>Historical checklist of processed files.</CardDescription>
                </div>
                <Link href="/admin/pdfs">
                  <Button variant="ghost" size="sm" className="text-indigo-400 hover:text-indigo-300">
                    Console
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="border-slate-800">
                      <TableRow className="hover:bg-transparent border-slate-800">
                        <TableHead className="text-slate-500">Filename</TableHead>
                        <TableHead className="text-slate-500">Status</TableHead>
                        <TableHead className="text-slate-500">Total Qs</TableHead>
                        <TableHead className="text-slate-500 text-right">Accuracy</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats?.recentPdfs && stats.recentPdfs.length > 0 ? (
                        stats.recentPdfs.map((pdf) => (
                          <TableRow key={pdf.created_at} className="border-slate-800/80 hover:bg-slate-900/20">
                            <TableCell className="font-medium max-w-[200px] truncate">{pdf.filename}</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider ${
                                pdf.status === 'parsed' ? 'bg-emerald-500/10 text-emerald-400' :
                                pdf.status === 'failed' ? 'bg-red-500/10 text-red-400' :
                                'bg-indigo-500/10 text-indigo-400 animate-pulse'
                              }`}>
                                {pdf.status}
                              </span>
                            </TableCell>
                            <TableCell className="font-semibold">{pdf.total_questions}</TableCell>
                            <TableCell className="text-right font-semibold text-cyan-400">{pdf.accuracy_score}%</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="h-24 text-center text-slate-500 text-xs">No PDFs processed yet.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* PARSER PIPELINE LOGS */}
            <Card className="bg-slate-900/20 border-slate-800">
              <CardHeader>
                <CardTitle className="text-base font-bold">Parser Execution Logs</CardTitle>
                <CardDescription>Live output logs from PDF processing stages.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 font-mono text-[11px] leading-relaxed max-h-[280px] overflow-y-auto space-y-2">
                  {stats?.recentLogs && stats.recentLogs.length > 0 ? (
                    stats.recentLogs.map((log) => (
                      <div key={log.id} className="flex gap-2 items-start text-slate-400">
                        <span className="text-slate-600 select-none">[{new Date(log.created_at).toLocaleTimeString()}]</span>
                        <span className={`uppercase font-bold shrink-0 ${
                          log.level === 'error' ? 'text-red-400' :
                          log.level === 'warn' ? 'text-amber-400' :
                          'text-indigo-400'
                        }`}>
                          {log.level}
                        </span>
                        <span className="text-slate-500 shrink-0">[{log.stage}]:</span>
                        <span className="text-slate-300 break-all">{log.message}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-slate-600 py-8">Parser console empty. No execution logs registered yet.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
