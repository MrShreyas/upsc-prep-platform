import { NextRequest, NextResponse } from 'next/server';
import { PDFParserService } from '@/features/parser/services/pdfParser';
import { PDFRepository } from '@/repositories/pdfRepository';
import { QuestionRepository } from '@/repositories/questionRepository';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const filename = file.name;
    const storagePath = `pdfs/${Date.now()}_${filename}`;

    // 1. Create database row for PDF in 'pending' state
    const pdfRow = await PDFRepository.createPDF(filename, storagePath, null);
    const pdfId = pdfRow.id;

    // 2. Start parser pipeline
    await PDFRepository.logParserEvent(pdfId, 'info', 'loader', `Started uploading and parsing file: ${filename}`);
    await PDFRepository.updateStatus(pdfId, 'processing');

    let parsedQuestions = [];
    try {
      await PDFRepository.logParserEvent(pdfId, 'info', 'extractor', 'Extracting coordinate matrix & reconstructing rows');
      parsedQuestions = await PDFParserService.parsePDF(arrayBuffer, async (percent) => {
        // We log progress updates at key points
        if (percent === 40) {
          await PDFRepository.logParserEvent(pdfId, 'info', 'column-detector', 'Segmented columns based on X coordinate grid');
        } else if (percent === 60) {
          await PDFRepository.logParserEvent(pdfId, 'info', 'answer-extractor', 'Scanning final pages for answer key mappings');
        }
      });
    } catch (parseError: any) {
      await PDFRepository.logParserEvent(pdfId, 'error', 'parser-failure', `Parser engine failed: ${parseError.message}`, { stack: parseError.stack });
      await PDFRepository.updateStatus(pdfId, 'failed', parseError.message);
      return NextResponse.json({ error: `Parsing failed: ${parseError.message}` }, { status: 500 });
    }

    // 3. Batch write parsed questions to the database
    let totalInserted = 0;
    let failedCount = 0;

    await PDFRepository.logParserEvent(pdfId, 'info', 'db-mapper', `Writing ${parsedQuestions.length} parsed questions to database`);

    for (const pq of parsedQuestions) {
      try {
        await QuestionRepository.insertParsedQuestion(pdfId, pq);
        totalInserted++;
        if (pq.needsManualReview) {
          failedCount++; // Count flagged questions as 'failed' accuracy metrics
        }
      } catch (dbError: any) {
        failedCount++;
        await PDFRepository.logParserEvent(
          pdfId, 
          'warn', 
          'db-mapper', 
          `Failed writing question Q${pq.questionNumber}: ${dbError.message}`,
          { question: pq }
        );
      }
    }

    // Calculate accuracy score (ratio of clean questions to total parsed)
    const successRatio = parsedQuestions.length > 0 ? (totalInserted - failedCount) / parsedQuestions.length : 0;
    const accuracyScore = parseFloat((successRatio * 100).toFixed(2));

    // 4. Complete parsing session
    await PDFRepository.updateStats(pdfId, totalInserted, failedCount, accuracyScore);
    await PDFRepository.updateStatus(pdfId, 'parsed');
    await PDFRepository.logParserEvent(
      pdfId, 
      'info', 
      'completion', 
      `Successfully completed PDF parsing! Extracted ${totalInserted} questions. Accuracy: ${accuracyScore}%`,
      { totalInserted, failedCount, accuracyScore }
    );

    return NextResponse.json({
      success: true,
      pdfId,
      totalQuestions: totalInserted,
      failedQuestions: failedCount,
      accuracyScore,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
