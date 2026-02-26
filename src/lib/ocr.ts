/**
 * Client-side OCR using Tesseract.js.
 * Run only in the browser (use dynamic import in components).
 */

export type OCRResult = {
  text: string;
  confidence: number;
};

/**
 * Extract text from an image file using Tesseract.js OCR.
 * @param file - Image file (e.g. from input type="file")
 * @returns Extracted text and confidence score
 */
export async function extractTextFromImage(file: File): Promise<OCRResult> {
  if (typeof window === "undefined") {
    throw new Error("OCR runs only in the browser.");
  }

  // Dynamic import to avoid SSR issues
  const Tesseract = await import("tesseract.js");
  const {
    data: { text, confidence },
  } = await Tesseract.recognize(file, "eng", {
    logger: (m) => {
      if (m.status === "recognizing text") {
        console.debug("OCR progress:", Math.round(m.progress * 100), "%");
      }
    },
  });

  return {
    text: text.trim(),
    confidence: confidence / 100,
  };
}

/**
 * Extract text from an image given as a data URL (e.g. from canvas or paste).
 */
export async function extractTextFromDataUrl(dataUrl: string): Promise<OCRResult> {
  if (typeof window === "undefined") {
    throw new Error("OCR runs only in the browser.");
  }

  // Dynamic import to avoid SSR issues
  const Tesseract = await import("tesseract.js");
  const {
    data: { text, confidence },
  } = await Tesseract.recognize(dataUrl, "eng");

  return {
    text: text.trim(),
    confidence: confidence / 100,
  };
}
