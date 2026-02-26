import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL, generateContentWithBackoff } from "@/lib/gemini";

const STYLE_PROFILE_SYSTEM = `You are an expert writing analyst. Given a sample of text, produce a concise "Writing Style Profile" that another AI can use to mimic this author's voice exactly.

Respond with valid JSON only (no markdown, no code fence), in this exact shape:
{
  "sentenceStructure": "1-2 sentences on sentence length, rhythm, punctuation habits.",
  "tone": "casual | formal | mixed — and one sentence describing it.",
  "vocabularyLevel": "simple | moderate | advanced — and one sentence on word choice.",
  "humanQuirks": "Bullet or short list of distinctive habits: favorite phrases, repetition, humor, abbreviations, etc."
}

Keep each field concise. The goal is to capture the writer's fingerprint so generated text sounds like them.`;

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not set." },
      { status: 500 }
    );
  }

  try {
    const { text } = await request.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Request body must include a string 'text'." },
        { status: 400 }
      );
    }

    const trimmed = text.trim();
    if (trimmed.length < 20) {
      return NextResponse.json(
        { error: "Please provide at least ~20 characters of text for analysis." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await generateContentWithBackoff(ai, {
      model: GEMINI_MODEL,
      contents: `Analyze this writing sample and return the Writing Style Profile as JSON:\n\n${trimmed}`,
      config: {
        systemInstruction: STYLE_PROFILE_SYSTEM,
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    });

    const content = response.text?.trim();
    if (!content) {
      return NextResponse.json(
        { error: "No style profile returned from the model." },
        { status: 502 }
      );
    }

    const profile = JSON.parse(content) as {
      sentenceStructure: string;
      tone: string;
      vocabularyLevel: string;
      humanQuirks: string;
    };

    return NextResponse.json({ profile });
  } catch (err) {
    console.error("Analyze API error:", err);
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in style profile response." },
        { status: 502 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analysis failed." },
      { status: 500 }
    );
  }
}
