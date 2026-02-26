"use client";

import { useState, useRef } from "react";
import {
  FileImage,
  Type,
  Loader2,
  Sparkles,
  Copy,
  Check,
  ScanLine,
} from "lucide-react";
import { extractTextFromImage } from "@/lib/ocr";

type StyleProfile = {
  sentenceStructure: string;
  tone: string;
  vocabularyLevel: string;
  humanQuirks: string;
};

export default function StyleMirrorPage() {
  const [activeTab, setActiveTab] = useState<"scan" | "paste">("paste");
  const [inputText, setInputText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [styleProfile, setStyleProfile] = useState<StyleProfile | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [generatePrompt, setGeneratePrompt] = useState("");
  const [generatedText, setGeneratedText] = useState("");
  const [generateLoading, setGenerateLoading] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function runOcr() {
    if (!imageFile) return;
    setOcrProgress(0);
    try {
      const { text } = await extractTextFromImage(imageFile);
      setInputText(text);
      setActiveTab("paste");
    } catch (e) {
      setAnalysisError(e instanceof Error ? e.message : "OCR failed.");
    } finally {
      setOcrProgress(100);
    }
  }

  async function analyzeStyle() {
    let text = inputText.trim();
    if (activeTab === "scan" && imageFile) {
      setIsExtracting(true);
      setOcrProgress(0);
      try {
        const result = await extractTextFromImage(imageFile);
        text = result.text;
        setInputText(text);
      } catch (e) {
        setAnalysisError(e instanceof Error ? e.message : "OCR failed.");
        setIsExtracting(false);
        return;
      } finally {
        setOcrProgress(100);
        setIsExtracting(false);
      }
    }
    if (!text || text.length < 20) {
      setAnalysisError("Provide at least ~20 characters (or scan an image).");
      return;
    }
    setAnalysisError(null);
    setAnalysisLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");
      setStyleProfile(data.profile);
    } catch (e) {
      setAnalysisError(e instanceof Error ? e.message : "Analysis failed.");
    } finally {
      setAnalysisLoading(false);
    }
  }

  async function generate() {
    if (!styleProfile) {
      setGenerateError("Run style analysis first.");
      return;
    }
    if (!generatePrompt.trim()) {
      setGenerateError("Enter a prompt for the new content.");
      return;
    }
    setGenerateError(null);
    setGenerateLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: generatePrompt.trim(),
          styleProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed.");
      setGeneratedText(data.text);
    } catch (e) {
      setGenerateError(e instanceof Error ? e.message : "Generation failed.");
    } finally {
      setGenerateLoading(false);
    }
  }

  async function copyToClipboard() {
    if (!generatedText) return;
    await navigator.clipboard.writeText(generatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface-muted">
      <header className="border-b border-accent-muted/30 bg-surface/80 backdrop-blur px-6 py-4">
        <h1 className="font-mono text-xl font-semibold text-ink flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-accent" />
          Style Mirror
        </h1>
        <p className="text-ink-dim text-sm mt-0.5">
          Analyze your writing style, then generate new text in your voice.
        </p>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-0 min-h-0">
        {/* Left: Input & Analysis */}
        <section className="flex flex-col border-r border-accent-muted/30 bg-surface p-6 overflow-hidden">
          <h2 className="font-mono text-sm font-medium text-accent-muted uppercase tracking-wider mb-4">
            Input & Analysis
          </h2>

          <div className="flex border-b border-accent-muted/30 mb-4">
            <button
              type="button"
              onClick={() => setActiveTab("scan")}
              className={`flex items-center gap-2 px-4 py-2.5 font-mono text-sm border-b-2 transition-colors ${
                activeTab === "scan"
                  ? "border-accent text-accent"
                  : "border-transparent text-ink-dim hover:text-ink"
              }`}
            >
              <ScanLine className="h-4 w-4" />
              Scan Handwriting
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("paste")}
              className={`flex items-center gap-2 px-4 py-2.5 font-mono text-sm border-b-2 transition-colors ${
                activeTab === "paste"
                  ? "border-accent text-accent"
                  : "border-transparent text-ink-dim hover:text-ink"
              }`}
            >
              <Type className="h-4 w-4" />
              Paste Text
            </button>
          </div>

          {activeTab === "scan" ? (
            <div className="space-y-3 flex-shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setImageFile(f ?? null);
                  setAnalysisError(null);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 py-8 border-2 border-dashed border-accent-muted/50 rounded-lg text-ink-dim hover:border-accent/50 hover:text-ink transition-colors font-mono text-sm"
              >
                <FileImage className="h-5 w-5" />
                {imageFile ? imageFile.name : "Choose image"}
              </button>
              {imageFile && (
                <button
                  type="button"
                  onClick={runOcr}
                  disabled={ocrProgress > 0 && ocrProgress < 100}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-accent-muted/30 text-ink font-mono text-sm hover:bg-accent-muted/50 disabled:opacity-50"
                >
                  {ocrProgress > 0 && ocrProgress < 100 ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Extracting text…
                    </>
                  ) : (
                    "Extract text (OCR)"
                  )}
                </button>
              )}
            </div>
          ) : (
            <textarea
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                setAnalysisError(null);
              }}
              placeholder="Paste a sample of your writing here (at least a few sentences)…"
              className="w-full min-h-[140px] px-4 py-3 rounded-lg bg-surface-muted border border-accent-muted/30 text-ink placeholder-ink-dim font-mono text-sm resize-y focus:border-accent/50"
              rows={6}
            />
          )}

          <button
            type="button"
            onClick={analyzeStyle}
            disabled={
              analysisLoading ||
              isExtracting ||
              (activeTab === "paste" && inputText.trim().length < 20) ||
              (activeTab === "scan" && !imageFile)
            }
            className="mt-4 flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-accent text-surface font-mono font-medium text-sm hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting text…
              </>
            ) : analysisLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing…
              </>
            ) : (
              "Create Writing Style Profile"
            )}
          </button>

          {analysisError && (
            <p className="mt-3 text-sm text-red-400 font-mono">{analysisError}</p>
          )}

          {styleProfile && (
            <div className="mt-6 flex-1 min-h-0 overflow-auto rounded-lg bg-surface-elevated border border-accent-muted/20 p-4">
              <h3 className="font-mono text-xs font-medium text-accent uppercase tracking-wider mb-3">
                Your style profile
              </h3>
              <dl className="space-y-2 text-sm font-mono">
                <div>
                  <dt className="text-ink-dim text-xs uppercase">Structure</dt>
                  <dd className="text-ink mt-0.5">{styleProfile.sentenceStructure}</dd>
                </div>
                <div>
                  <dt className="text-ink-dim text-xs uppercase">Tone</dt>
                  <dd className="text-ink mt-0.5">{styleProfile.tone}</dd>
                </div>
                <div>
                  <dt className="text-ink-dim text-xs uppercase">Vocabulary</dt>
                  <dd className="text-ink mt-0.5">{styleProfile.vocabularyLevel}</dd>
                </div>
                <div>
                  <dt className="text-ink-dim text-xs uppercase">Quirks</dt>
                  <dd className="text-ink mt-0.5 whitespace-pre-wrap">
                    {styleProfile.humanQuirks}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>

        {/* Right: Generator */}
        <section className="flex flex-col bg-surface p-6 overflow-hidden">
          <h2 className="font-mono text-sm font-medium text-accent-muted uppercase tracking-wider mb-4">
            The Mirror
          </h2>
          <p className="text-ink-dim text-sm mb-4">
            Enter what you want to say. We&apos;ll generate it in your style.
          </p>
          <textarea
            value={generatePrompt}
            onChange={(e) => {
              setGeneratePrompt(e.target.value);
              setGenerateError(null);
            }}
            placeholder="e.g. A short email declining a meeting, or two paragraphs about your weekend…"
            className="w-full min-h-[100px] px-4 py-3 rounded-lg bg-surface-muted border border-accent-muted/30 text-ink placeholder-ink-dim font-mono text-sm resize-y focus:border-accent/50"
            rows={4}
          />
          <button
            type="button"
            onClick={generate}
            disabled={generateLoading || !styleProfile}
            className="mt-4 flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-accent text-surface font-mono font-medium text-sm hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generateLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              "Generate in my style"
            )}
          </button>
          {generateError && (
            <p className="mt-3 text-sm text-red-400 font-mono">{generateError}</p>
          )}
          {generatedText && (
            <div className="mt-6 flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-accent-muted uppercase tracking-wider">
                  Generated text
                </span>
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface-elevated border border-accent-muted/20 text-ink-muted hover:text-ink hover:border-accent/30 font-mono text-xs transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-green-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy to clipboard
                    </>
                  )}
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-auto rounded-lg bg-surface-elevated border border-accent-muted/20 p-4">
                <p className="text-ink font-mono text-sm whitespace-pre-wrap leading-relaxed">
                  {generatedText}
                </p>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
