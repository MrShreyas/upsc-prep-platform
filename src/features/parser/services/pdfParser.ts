// -----------------------------
// PDF.js polyfills for Vercel
// -----------------------------

if (typeof globalThis.DOMMatrix === "undefined") {
  class DOMMatrixMock {
    multiply() {
      return this;
    }

    translate() {
      return this;
    }

    scale() {
      return this;
    }

    rotate() {
      return this;
    }

    invertSelf() {
      return this;
    }
  }

  // @ts-ignore
  globalThis.DOMMatrix = DOMMatrixMock;
}

if (typeof globalThis.ImageData === "undefined") {
  // @ts-ignore
  globalThis.ImageData = class ImageData {};
}

if (typeof globalThis.Path2D === "undefined") {
  // @ts-ignore
  globalThis.Path2D = class Path2D {};
}

import type { ParsedMCQ } from "@/types";

type QuestionOption = "A" | "B" | "C" | "D";

interface RawCellItem {
  str: string;
  x: number;
  y: number;
}

// Map column bounding positions based on the document layout matrix
enum DocColumn {
  QN = "qn",
  SECTION = "section",
  QUESTION = "question",
  ANSWER = "answer",
  EXPLANATION = "explanation",
  MOTIVATION = "motivation",
  LEVEL = "level",
  NATURE = "nature",
  SOURCE = "source",
  UNKNOWN = "unknown"
}

export class PDFParserService {

  private static getColumnType(x: number): DocColumn {
    // Tolerances match standard grid coordinate alignments from text matrices
    if (x >= 55 && x < 85) return DocColumn.QN;
    if (x >= 85 && x < 135) return DocColumn.SECTION;
    if (x >= 135 && x < 240) return DocColumn.QUESTION;
    if (x >= 240 && x < 258) return DocColumn.ANSWER;
    if (x >= 258 && x < 490) return DocColumn.EXPLANATION;
    if (x >= 490 && x < 548) return DocColumn.MOTIVATION;
    if (x >= 548 && x < 568) return DocColumn.LEVEL;
    if (x >= 568 && x < 590) return DocColumn.NATURE;
    if (x >= 590) return DocColumn.SOURCE;
    return DocColumn.UNKNOWN;
  }

  static async parsePDF(
    pdfBuffer: ArrayBuffer,
    onProgress?: (percent: number) => void
  ): Promise<ParsedMCQ[]> {
    try {
      if (onProgress) onProgress(10);

      const pdfjsLib = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as any;
      const pdfjsWorker = (await import("pdfjs-dist/legacy/build/pdf.worker.mjs")) as any;
      (globalThis as any).pdfjsWorker = pdfjsWorker;

      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(pdfBuffer),
        disableFontFace: true,
        isEvalSupported: false,
        useSystemFonts: false,
        useWorkerFetch: false,
      });

      const pdf = await loadingTask.promise;
      const numPages = pdf.numPages;

      const rawRowsData: Array<Record<DocColumn, string[]>> = [];
      let currentRow: Record<DocColumn, string[]> | null = null;

      for (let pageNum = 1; pageNum <= numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();

        // 1. Convert text to explicit objects with coordinates
        const items: RawCellItem[] = content.items
          .filter((item: any) => "str" in item)
          .map((item: any) => ({
            str: item.str,
            x: item.transform[4],
            y: item.transform[5],
          }));

        // 2. Sort structural elements Top -> Bottom (Y descending), Left -> Right (X ascending)
        items.sort((a, b) => b.y - a.y || a.x - b.x);

        // Group text fragments by physical multi-column layout cells instead of joining across rows globally
        let lastY = -1;
        let lineMap = new Map<number, RawCellItem[]>();

        for (const item of items) {
          // Skip header labels or layout artifacts
          if (
            item.str.includes("www.visionias.in") || 
            item.str.includes("©Vision IAS") || 
            /Page\s+\d+/i.test(item.str) ||
            /Q\.N\./i.test(item.str) || 
            /Explanation/i.test(item.str)
          ) {
            continue;
          }

          const roundedY = Math.round(item.y * 2) / 2; // Keep fraction buffer if tightly squeezed
          if (!lineMap.has(roundedY)) {
            lineMap.set(roundedY, []);
          }
          lineMap.get(roundedY)!.push(item);
        }

        const sortedYKeys = [...lineMap.keys()].sort((a, b) => b - a);

        for (const yKey of sortedYKeys) {
          const horizontalItems = lineMap.get(yKey)!;

          // Process fragments looking at their layout columns
          for (const item of horizontalItems) {
            const txt = item.str.trim();
            if (!txt) continue;

            const colType = this.getColumnType(item.x);
            if (colType === DocColumn.UNKNOWN) continue;

            // Trigger structural boundary split when a new integer appears inside the QN column
            if (colType === DocColumn.QN && /^\d+$/.test(txt)) {
              if (currentRow) {
                rawRowsData.push(currentRow);
              }
              // Instantiate a brand new table record container
              currentRow = {
                [DocColumn.QN]: [txt],
                [DocColumn.SECTION]: [],
                [DocColumn.QUESTION]: [],
                [DocColumn.ANSWER]: [],
                [DocColumn.EXPLANATION]: [],
                [DocColumn.MOTIVATION]: [],
                [DocColumn.LEVEL]: [],
                [DocColumn.NATURE]: [],
                [DocColumn.SOURCE]: [],
                [DocColumn.UNKNOWN]: []
              };
              continue;
            }

            // Append floating fragments sequentially inside active column array structures
            if (currentRow) {
              currentRow[colType].push(txt);
            } else if (rawRowsData.length > 0) {
              // If page wraps mid-sentence before an explicit key triggers, attach fragments to the overflow row tail
              rawRowsData[rawRowsData.length - 1][colType].push(txt);
            }
          }
        }

        if (onProgress) {
          onProgress(Math.round((pageNum / numPages) * 60));
        }
      }

      // Add the final remaining active row block to processing queue
      if (currentRow) rawRowsData.push(currentRow);

      // 3. Compile raw column string buffers cleanly to final interface structures
      const parsedQuestions: ParsedMCQ[] = rawRowsData.map(row => {
        const questionNo = parseInt(row[DocColumn.QN].join(""), 10) || 0;
        const fullQuestionText = row[DocColumn.QUESTION].join(" ");
        const fullExplanationText = row[DocColumn.EXPLANATION].join(" ");
        const extractedAns = row[DocColumn.ANSWER].join("").trim().toUpperCase();

        // Safe evaluation of options blocks
        const options: Record<QuestionOption, string> = { A: "", B: "", C: "", D: "" };
        const optMatches = [...fullQuestionText.matchAll(/\(([a-dA-D])\)\s*([\s\S]*?)(?=\([a-dA-D]\)|$)/g)];
        
        for (const m of optMatches) {
          const key = m[1].toUpperCase() as QuestionOption;
          options[key] = m[2].trim();
        }

        // Clean up text by stripping embedded options layout pollution
        let bodyText = fullQuestionText;
        const optionIndex = bodyText.search(/\([aA]\)/);
        if (optionIndex !== -1) {
          bodyText = bodyText.slice(0, optionIndex).trim();
        }

        const cleanAnswer = (extractedAns.match(/[A-D]/) ? extractedAns.match(/[A-D]/)![0] : "A") as QuestionOption;
        const natureStr = row[DocColumn.NATURE].join(" ").toLowerCase();
        const levelStr = row[DocColumn.LEVEL].join(" ").toLowerCase();
        const parsedNature: ParsedMCQ['nature'] = natureStr.includes("conceptual")
          ? "conceptual"
          : natureStr.includes("analytical")
          ? "analytical"
          : "factual";
        return {
          questionNumber: questionNo,
          sectionName: row[DocColumn.SECTION].join(" ").trim() || "General Studies",
          questionText: bodyText,
          options,
          correctAnswer: cleanAnswer,
          explanation: fullExplanationText.trim() || "No explanation extracted.",
          difficulty: levelStr.includes("h") || levelStr.includes("difficult") ? "hard" : levelStr.includes("e") ? "easy" : "medium",
          nature: parsedNature,
          tags: this.generateTags(bodyText),
          parseConfidence: bodyText.length > 30 && extractedAns ? 1.0 : 0.6,
          needsManualReview: bodyText.length < 30 || !extractedAns
        };
      });

      if (onProgress) onProgress(100);
      return parsedQuestions;

    } catch (error) {
      console.error("PDF parsing execution failed:", error);
      throw error;
    }
  }

  private static generateTags(questionText: string): string[] {
    const tags: string[] = [];
    const lower = questionText.toLowerCase();
    if (lower.includes("consider the following")) tags.push("statement-based");
    if (lower.includes("correct")) tags.push("conceptual");
    if (lower.includes("match")) tags.push("matching");
    return tags;
  }
}
