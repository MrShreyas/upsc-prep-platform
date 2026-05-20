import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import * as pdfjsWorker from "pdfjs-dist/legacy/build/pdf.worker.mjs";
import type { ParsedMCQ } from "@/types";

// Inject worker directly into the main thread — no Worker spawn needed
(globalThis as any).pdfjsWorker = pdfjsWorker;


export class PDFParserService {
  /**
   * Main PDF parsing function
   */
  static async parsePDF(
    pdfBuffer: ArrayBuffer,
    onProgress?: (percent: number) => void
  ): Promise<ParsedMCQ[]> {
    if (onProgress) onProgress(10);

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(pdfBuffer),
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;
    const numPages = pdf.numPages;
    let fullText = "";

    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item: any) => ("str" in item ? item.str : ""))
        .join(" ");
      fullText += pageText + "\n";
    }

    if (onProgress) onProgress(40);

    const globalAnswerKey = this.extractGlobalAnswerKey(fullText);
    if (onProgress) onProgress(60);

    const questions = this.extractQuestions(fullText, globalAnswerKey);
    if (onProgress) onProgress(100);

    return questions;
  }

  /**
   * Extract questions from raw text
   */
  private static extractQuestions(
    text: string,
    globalAnswerKey: Map<number, "A" | "B" | "C" | "D">
  ): ParsedMCQ[] {
    const clean = text
      .replace(/\r/g, "")
      .replace(/\n{2,}/g, "\n");

    // Split by question numbers
    const chunks = clean
      .split(/\n(?=(?:[1-9]\d?|100)\s)/)
      .filter(Boolean);

    const questions: ParsedMCQ[] = [];

    for (const chunk of chunks) {
      const qNoMatch = chunk.match(/^(\d+)\s/);

      if (!qNoMatch) continue;

      const questionNumber = Number(qNoMatch[1]);

      if (
        !Number.isInteger(questionNumber) ||
        questionNumber < 1 ||
        questionNumber > 100
      ) {
        continue;
      }

      // Extract options
      const optionMatches = [
        ...chunk.matchAll(/\(([a-dA-D])\)\s([^()]+)/g),
      ];

      if (optionMatches.length < 2) continue;

      const options = {
        A: "",
        B: "",
        C: "",
        D: "",
      };

      for (const match of optionMatches) {
        const key = match[1].toUpperCase() as "A" | "B" | "C" | "D";
        options[key] = match[2].trim();
      }

      // Question text
      const questionText = chunk
        .split(/\(a\)/i)[0]
        .replace(/^\d+\s/, "")
        .trim();

      // Correct answer
      let correctAnswer: "A" | "B" | "C" | "D" | null =
        globalAnswerKey.get(questionNumber) || null;

      const inlineAnswerMatch = chunk.match(
        /(?:Answer|Ans|Correct Option)\s*[:.-]?\s*\(?([a-dA-D])\)?/i
      );

      if (inlineAnswerMatch) {
        correctAnswer = inlineAnswerMatch[1].toUpperCase() as
          | "A"
          | "B"
          | "C"
          | "D";
      }

      // Explanation
      let explanation = "No explanation extracted.";

      const explanationMatch = chunk.match(
        /(?:Explanation|Exp)\s*[:.-]?\s*([\s\S]*)/i
      );

      if (explanationMatch) {
        explanation = explanationMatch[1].trim();
      }

      // Detect section
      const detectedSection = this.detectSection(questionText);

      const parsedQuestion: ParsedMCQ = {
        questionNumber,
        sectionName: detectedSection,
        questionText,
        options,
        correctAnswer,
        explanation,
        difficulty: "medium",
        nature: questionText.toLowerCase().includes("consider")
          ? "conceptual"
          : "factual",
        tags: [detectedSection.toLowerCase()],
        parseConfidence: 0.9,
        needsManualReview: false,
      };

      questions.push(parsedQuestion);
    }

    return questions;
  }

  /**
   * Extract answer key from PDF text
   */
  private static extractGlobalAnswerKey(
    text: string
  ): Map<number, "A" | "B" | "C" | "D"> {
    const keyMap = new Map<number, "A" | "B" | "C" | "D">();

    const regexes = [
      /(\d+)\s*[\.\-\s]\s*\(([a-dA-D])\)/g,
      /(\d+)\s*[\.\-\s]\s*([a-dA-D])(?:\s|$)/g,
    ];

    for (const regex of regexes) {
      let match;

      while ((match = regex.exec(text)) !== null) {
        const qNum = parseInt(match[1], 10);

        if (qNum >= 1 && qNum <= 100) {
          keyMap.set(
            qNum,
            match[2].toUpperCase() as "A" | "B" | "C" | "D"
          );
        }
      }
    }

    return keyMap;
  }

  /**
   * Detect subject section
   */
  private static detectSection(questionText: string): string {
    const txtLower = questionText.toLowerCase();

    if (
      txtLower.includes("constitution") ||
      txtLower.includes("article") ||
      txtLower.includes("parliament")
    ) {
      return "Polity";
    }

    if (
      txtLower.includes("gdp") ||
      txtLower.includes("inflation") ||
      txtLower.includes("rbi")
    ) {
      return "Economy";
    }

    if (
      txtLower.includes("river") ||
      txtLower.includes("monsoon") ||
      txtLower.includes("ocean")
    ) {
      return "Geography";
    }

    if (
      txtLower.includes("species") ||
      txtLower.includes("ecology") ||
      txtLower.includes("biodiversity")
    ) {
      return "Environment";
    }

    return "General Studies";
  }
}
