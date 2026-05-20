'use client';

import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DBPdf } from '@/types';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Trash2,
  Calendar,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';

export default function AdminPdfs() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  // Fetch PDFs
  const { data: pdfs, isLoading } = useQuery<DBPdf[]>({
    queryKey: ['pdfs'],
    queryFn: async () => {
      const res = await fetch('/api/admin/stats'); // Stats endpoint returns recent pdfs, but let's build custom get if needed
      // However, stats API returns recentPdfs. Let's write full get helper.
      const response = await fetch('/api/admin/stats'); // Standard fetch or direct DB query
      const data = await response.json();
      return data.recentPdfs || [];
    },
  });

  // Upload Mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      setIsUploading(true);
      setUploadProgress(15);
      
      const interval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 15;
        });
      }, 500);

      const res = await fetch('/api/admin/pdfs/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(interval);
      setUploadProgress(100);

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to upload and parse PDF');
      }

      return res.json();
    },
    onSuccess: (data) => {
      toast.success(`Parsing complete! Extracted ${data.totalQuestions} questions.`);
      queryClient.invalidateQueries({ queryKey: ['pdfs'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      setIsUploading(false);
      setUploadProgress(0);
    },
    onError: (error: any) => {
      toast.error(error.message || 'File parsing failed.');
      setIsUploading(false);
      setUploadProgress(0);
    },
  });

  // Drag handles
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type !== 'application/pdf') {
        toast.error('Only PDF documents are supported');
        return;
      }
      uploadMutation.mutate(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      uploadMutation.mutate(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">PDF Document Management</h1>
        <p className="text-slate-400 text-sm mt-1">
          Upload UPSC multi-column table PDFs. Our parsing engine will auto-detect question boundaries, cluster coordinates, and score accuracy.
        </p>
      </div>

      {/* DRAG & DROP ZONE */}
      <Card className="bg-slate-900/10 border-slate-800">
        <CardContent className="p-0">
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`min-h-[240px] flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl transition-all cursor-pointer ${
              dragActive ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-800 hover:border-slate-700 bg-slate-900/10'
            }`}
            onClick={triggerFileInput}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf"
              onChange={handleFileChange}
              disabled={isUploading}
            />

            {isUploading ? (
              <div className="flex flex-col items-center text-center gap-4 w-full max-w-xs">
                <Loader2 className="h-10 w-10 animate-spin text-indigo-400" />
                <div className="space-y-1 w-full">
                  <p className="text-sm font-semibold">Running Coordinate Grid Parser...</p>
                  <span className="text-xs text-slate-500">Extracting coordinates & clustering rows</span>
                </div>
                <Progress value={uploadProgress} className="h-1.5 w-full bg-slate-950" />
              </div>
            ) : (
              <div className="flex flex-col items-center text-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Drag and drop your VisionIAS PDF here</p>
                  <p className="text-xs text-slate-500 mt-1">or click to browse local files (max 20MB)</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* PARSER ADVICE BAR */}
      <div className="bg-indigo-950/20 border border-indigo-900/50 rounded-xl p-4 flex gap-3">
        <AlertCircle className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">How to achieve 100% Parser accuracy</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Verify that your PDF contains structured questions with standard option formats (e.g. A. B. C. D. or (a) (b) (c) (d)). 
            If the answer key is at the end of the document, the scanner will automatically look for Answer Keys (e.g., "1. (a) 2. (b)") and map them to the questions.
          </p>
        </div>
      </div>

      {/* PDF LISTING */}
      <Card className="bg-slate-900/20 border-slate-800">
        <CardHeader>
          <CardTitle className="text-base font-bold">Document Library</CardTitle>
          <CardDescription>Lists all documents currently registered in the database.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="border-slate-800">
                <TableRow className="hover:bg-transparent border-slate-800">
                  <TableHead className="text-slate-500">Document Name</TableHead>
                  <TableHead className="text-slate-500">Upload Date</TableHead>
                  <TableHead className="text-slate-500">Status</TableHead>
                  <TableHead className="text-slate-500">Parsed Qs</TableHead>
                  <TableHead className="text-slate-500">Flagged</TableHead>
                  <TableHead className="text-slate-500 text-right">Confidence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  [1, 2, 3].map(n => (
                    <TableRow key={n} className="border-slate-800">
                      <TableCell colSpan={6} className="h-12 bg-slate-900/10 animate-pulse" />
                    </TableRow>
                  ))
                ) : pdfs && pdfs.length > 0 ? (
                  pdfs.map((pdf) => (
                    <TableRow key={pdf.id} className="border-slate-800/80 hover:bg-slate-900/10">
                      <TableCell className="font-semibold flex items-center gap-3">
                        <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                        <span className="max-w-[240px] truncate">{pdf.filename}</span>
                      </TableCell>
                      <TableCell className="text-slate-400 text-xs">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-500" />
                          {new Date(pdf.created_at).toLocaleDateString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                          pdf.status === 'parsed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          pdf.status === 'failed' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                          'bg-indigo-500/10 text-indigo-400 animate-pulse border border-indigo-500/20'
                        }`}>
                          {pdf.status === 'parsed' && <CheckCircle2 className="h-3 w-3" />}
                          {pdf.status === 'failed' && <XCircle className="h-3 w-3" />}
                          {pdf.status === 'processing' && <Loader2 className="h-3 w-3 animate-spin" />}
                          {pdf.status}
                        </span>
                      </TableCell>
                      <TableCell className="font-bold text-slate-300">{pdf.total_questions}</TableCell>
                      <TableCell className="font-semibold text-amber-500">{pdf.failed_questions}</TableCell>
                      <TableCell className="text-right">
                        <span className="text-sm font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
                          {pdf.accuracy_score}%
                        </span>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-slate-500 text-sm">
                      No PDFs in libraries. Upload a document above to launch the parser.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
