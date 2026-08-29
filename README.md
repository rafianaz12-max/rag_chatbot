# UOS AI Assistant

UOS AI Assistant is an AI powered chatbot built for the University of Sargodha (UOS). It helps students quickly find information about admissions, programs, eligibility, fees, documents, and other university related queries.

The assistant uses the UOS Prospectus 2026 as its main knowledge source and combines local retrieval with Google Gemini to provide clear, natural-language answers.

## Features

* UOS Prospectus 2026 knowledge base
* Local keyword and phrase-based search
* Exact fee information from a dedicated fee structure
* Gemini powered natural-language responses
* Local fallback when Gemini is unavailable
* Server-side access to relevant official UOS pages
* Vercel-friendly architecture

## Tech Stack

* Next.js
* React
* TypeScript
* Tailwind CSS
* Google Gemini API
* JSON-based local knowledge base
* Vercel

## How It Works

```text
User Question
      ↓
Local UOS Knowledge Search
      ↓
Relevant Information
      ↓
Gemini
      ↓
Final Answer
```

For fee-related questions, verified information from `fee-structure.ts` is used directly.

## Project Setup

Clone the project and install dependencies:

```bash
npm install
```

Create `.env.local`:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-2.5-flash
```

Run the development server:

```bash
npm run dev
```

Then open:

```text
http://localhost:3000
```

## Vercel Deployment

Add `GEMINI_API_KEY` to your Vercel project's **Environment Variables** and redeploy.

No Xenova Transformers, ONNX Runtime, or local embedding model is required.

## Knowledge Source

The main knowledge source is:

```text
data/prospectus-chunks.json
```

Exact fee information is maintained in:

```text
src/lib/fee-structure.ts
```

> **Built to make UOS information faster and easier for students to access.**
