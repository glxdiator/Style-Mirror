import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL, generateContentWithBackoff } from "@/lib/gemini";

export type StyleProfile = {
  sentenceStructure: string;
  tone: string;
  vocabularyLevel: string;
  humanQuirks: string;
};

function buildSystemPrompt(profile: StyleProfile): string {
  return `You are a writer mimicking a specific person's style. Follow this Writing Style Profile exactly. Output only the requested content—no meta-commentary, no "Here's the text:", no extra explanation.

## Writing Style Profile
- **Sentence structure:** ${profile.sentenceStructure}
- **Tone:** ${profile.tone}
- **Vocabulary level:** ${profile.vocabularyLevel}
- **Human quirks:** ${profile.humanQuirks}

Write the new content so it sounds like the same person wrote it.`;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not set." },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const { prompt, styleProfile } = body as {
      prompt?: string;
      styleProfile?: StyleProfile;
    };

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "Request body must include a string 'prompt'." },
        { status: 400 }
      );
    }

    if (!styleProfile || typeof styleProfile !== "object") {
      return NextResponse.json(
        {
          error:
            "Request body must include a 'styleProfile' object (from the analysis step).",
        },
        { status: 400 }
      );
    }

    const systemPrompt = buildSystemPrompt(styleProfile);
    const ai = new GoogleGenAI({ apiKey });

    const response = await generateContentWithBackoff(ai, {
      model: GEMINI_MODEL,
      contents: prompt.trim(),
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      },
    });

    const text = response.text?.trim();
    if (text == null || text === "") {
      return NextResponse.json(
        { error: "No generated text returned from the model." },
        { status: 502 }
      );
    }

    return NextResponse.json({ text });
  } catch (err) {
    console.error("Generate API error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed." },
      { status: 500 }
    );
  }
}
