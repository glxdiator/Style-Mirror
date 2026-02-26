# Style Mirror

Analyze your writing style from handwriting scans or pasted text, then generate new content in your exact voice.

## Tech stack

- **Frontend:** Next.js (App Router), Tailwind CSS, Lucide React
- **Backend:** Next.js API routes
- **OCR:** Tesseract.js (client-side)
- **AI:** Google Gemini API (style analysis + generation)

## Setup

1. Install dependencies:

   ```bash
   cd style-mirror && npm install
   ```

2. Add your Gemini API key:

   ```bash
   cp .env.local.example .env.local
   ```

   Edit `.env.local` and set your key from [Google AI Studio](https://aistudio.google.com/apikey):

   ```
   GEMINI_API_KEY=your-gemini-api-key-here
   ```

3. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Features

- **Input:** Two tabs — **Scan Handwriting** (image upload + OCR) and **Paste Text**
- **Analysis:** Builds a Writing Style Profile (sentence structure, tone, vocabulary, quirks) via Gemini
- **The Mirror:** Enter a prompt; the app generates text using your style profile as system context
- **Copy to Clipboard** for the generated text

## Project layout

- `src/app/page.tsx` — Main dashboard (split layout, tabs, generator)
- `src/app/api/analyze/route.ts` — Style profile analysis (Gemini)
- `src/app/api/generate/route.ts` — Text generation with profile (Gemini)
- `src/lib/ocr.ts` — Client-side Tesseract.js OCR helper
