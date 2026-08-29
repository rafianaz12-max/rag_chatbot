import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import {
  findFeeGroup,
  formatFeeAnswer,
} from "./fee-structure";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ROOT = process.cwd();

const CHUNKS_PATH = path.join(
  ROOT,
  "data",
  "prospectus-chunks.json"
);

const UOS_WEBSITE = "https://www.uos.edu.pk/";
const FAQ_URL =
  "https://www.uos.edu.pk/frequently-asked-questions";
const DIRECTORY_URL =
  "https://www.uos.edu.pk/directory";
const ADMISSIONS_URL =
  "https://admissions.su.edu.pk/programs";

const MAX_RESULTS = 14;
const WEBSITE_CACHE_TIME = 10 * 60 * 1000;

interface Chunk {
  id?: string;
  source?: string;
  pageStart?: number;
  pageEnd?: number;
  text?: string;
}

interface RankedChunk {
  score: number;
  lexicalScore: number;
  chunk: Chunk;
}

interface WebsiteSource {
  url: string;
  title: string;
  text: string;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;

  error?: {
    message?: string;
    code?: number;
    status?: string;
  };
}

let knowledgePromise: Promise<{
  chunks: Chunk[];
}> | null = null;

const websiteCache = new Map<
  string,
  {
    expiresAt: number;
    value: WebsiteSource | null;
  }
>();

/* =========================================================
   STOP WORDS
========================================================= */

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "are",
  "what",
  "is",
  "of",
  "at",
  "to",
  "in",
  "on",
  "a",
  "an",
  "do",
  "does",
  "how",
  "can",
  "i",
  "me",
  "my",
  "please",
  "tell",
  "about",
  "university",
  "sargodha",
  "uos",
  "give",
  "show",
  "information",
  "much",
  "many",
  "which",
  "where",
  "when",
  "who",
]);

/* =========================================================
   NORMALIZATION
========================================================= */

function normalize(text: string): string {
  return String(text || "")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^a-z0-9@.+&/-]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((word) => word.length >= 2)
    .filter((word) => !STOP_WORDS.has(word));
}

/* =========================================================
   QUERY CLASSIFICATION
========================================================= */

function classifyQuery(query: string) {
  const q = normalize(query);

  return {
    isFee:
      /\b(fee|fees|tuition|dues|cost|charges|semester fee|regular fee|self support|self finance|first semester fee|total fee)\b/.test(
        q
      ),

    isContact:
      /\b(contact|phone|telephone|helpline|uan|email|address|directory)\b/.test(
        q
      ),

    isProgram:
      /\b(program|programs|degree|degrees|discipline|course|courses|offered|department|departments)\b/.test(
        q
      ),

    isAdmission:
      /\b(admission|apply|application|eligib|merit|document|documents|requirement|requirements|transfer|migration|procedure|criteria)\b/.test(
        q
      ),

    isWebsite:
      /\b(website|web site|official site|official website)\b/.test(
        q
      ),
  };
}

/* =========================================================
   LOCAL SEARCH
========================================================= */

function lexicalScore(
  query: string,
  text: string
): number {
  const q = normalize(query);
  const t = normalize(text);

  const qTokens = tokens(query);

  if (!qTokens.length || !t) {
    return 0;
  }

  let matched = 0;

  for (const word of qTokens) {
    if (t.includes(word)) {
      matched++;
    }
  }

  let score =
    matched / qTokens.length;

  if (
    q.length >= 8 &&
    t.includes(q)
  ) {
    score += 0.45;
  }

  const importantPhrases = [
    "accounting and finance",
    "communication and media studies",
    "media and communication studies",
    "mechanical engineering",
    "computer science",
    "electrical engineering",
    "civil engineering",
    "fee structure",
    "semester fee",
    "regular fee",
    "self support",
    "self finance",
    "admission requirements",
    "documents required",
    "program transfer",
    "programme transfer",
    "contact information",
    "eligibility",
  ];

  for (const phrase of importantPhrases) {
    if (
      q.includes(phrase) &&
      t.includes(phrase)
    ) {
      score += 0.3;
    }
  }

  return Math.min(score, 1.8);
}

/* =========================================================
   PAGE BOOST
========================================================= */

function pageBoost(
  query: string,
  page: number
): number {
  const kind = classifyQuery(query);

  let boost = 0;

  if (
    kind.isFee &&
    page >= 231 &&
    page <= 238
  ) {
    boost += 0.8;
  }

  if (
    kind.isAdmission &&
    page >= 239 &&
    page <= 245
  ) {
    boost += 0.55;
  }

  if (
    kind.isContact &&
    page >= 266 &&
    page <= 270
  ) {
    boost += 0.35;
  }

  if (
    kind.isProgram &&
    page >= 29 &&
    page <= 219
  ) {
    boost += 0.04;
  }

  return boost;
}

/* =========================================================
   LOCAL KNOWLEDGE RANKING
========================================================= */

function rankLocalKnowledge(
  query: string,
  chunks: Chunk[]
): RankedChunk[] {
  const q = normalize(query);

  const ranked: RankedChunk[] = [];

  for (const chunk of chunks) {
    if (!chunk) {
      continue;
    }

    const text =
      String(chunk.text || "").trim();

    if (!text) {
      continue;
    }

    const lexical =
      lexicalScore(query, text);

    const page =
      Number(chunk.pageStart ?? 0);

    const lower =
      normalize(text);

    let score =
      lexical +
      pageBoost(query, page);

    const programBoosts = [
      "accounting and finance",
      "communication and media studies",
      "media and communication studies",
      "mechanical engineering",
      "computer science",
      "electrical engineering",
      "civil engineering",
      "software engineering",
    ];

    for (const phrase of programBoosts) {
      if (
        q.includes(phrase) &&
        lower.includes(phrase)
      ) {
        score += 1.2;
      }
    }

    ranked.push({
      score,
      lexicalScore: lexical,
      chunk,
    });
  }

  ranked.sort(
    (a, b) => b.score - a.score
  );

  const selected: RankedChunk[] = [];

  const seen = new Set<string>();

  for (const item of ranked) {
    const key = [
      item.chunk.pageStart,
      item.chunk.pageEnd,
      normalize(
        item.chunk.text || ""
      ).slice(0, 120),
    ].join("-");

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);

    selected.push(item);

    if (
      selected.length >= MAX_RESULTS
    ) {
      break;
    }
  }

  return selected;
}

/* =========================================================
   LOAD PROSPECTUS
========================================================= */

function loadKnowledge() {
  if (!knowledgePromise) {
    knowledgePromise =
      Promise.resolve().then(() => {
        if (!fs.existsSync(CHUNKS_PATH)) {
          throw new Error(
            "Missing data/prospectus-chunks.json"
          );
        }

        const parsed =
          JSON.parse(
            fs.readFileSync(
              CHUNKS_PATH,
              "utf8"
            )
          );

        const chunks =
          Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed?.chunks)
            ? parsed.chunks
            : [];

        return {
          chunks: chunks as Chunk[],
        };
      });
  }

  return knowledgePromise;
}

/* =========================================================
   HTML
========================================================= */

function decodeHtmlEntities(
  text: string
): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function htmlToText(
  html: string
): string {
  return decodeHtmlEntities(
    html
      .replace(
        /<script[\s\S]*?<\/script>/gi,
        " "
      )
      .replace(
        /<style[\s\S]*?<\/style>/gi,
        " "
      )
      .replace(
        /<noscript[\s\S]*?<\/noscript>/gi,
        " "
      )
      .replace(
        /<svg[\s\S]*?<\/svg>/gi,
        " "
      )
      .replace(
        /<br\s*\/?>/gi,
        "\n"
      )
      .replace(
        /<\/(p|div|section|article|li|tr|h[1-6]|table)>/gi,
        "\n"
      )
      .replace(
        /<[^>]+>/g,
        " "
      )
      .replace(
        /[ \t]+/g,
        " "
      )
      .replace(
        /\n\s+/g,
        "\n"
      )
      .replace(
        /\n{3,}/g,
        "\n\n"
      )
      .trim()
  );
}

/* =========================================================
   OFFICIAL WEBSITE FETCH
========================================================= */

async function fetchOfficialPage(
  url: string,
  title: string
): Promise<WebsiteSource | null> {
  const cached =
    websiteCache.get(url);

  if (
    cached &&
    cached.expiresAt > Date.now()
  ) {
    return cached.value;
  }

  const controller =
    new AbortController();

  const timer =
    setTimeout(
      () => controller.abort(),
      6500
    );

  try {
    const response =
      await fetch(url, {
        method: "GET",
        headers: {
          Accept:
            "text/html,application/xhtml+xml",
          "User-Agent":
            "UOS-AI-Assistant/1.0",
        },
        signal:
          controller.signal,
        cache: "no-store",
      });

    if (!response.ok) {
      websiteCache.set(
        url,
        {
          expiresAt:
            Date.now() + 60_000,
          value: null,
        }
      );

      return null;
    }

    const text =
      htmlToText(
        await response.text()
      ).slice(0, 60_000);

    const value: WebsiteSource = {
      url,
      title,
      text,
    };

    websiteCache.set(
      url,
      {
        expiresAt:
          Date.now() +
          WEBSITE_CACHE_TIME,
        value,
      }
    );

    return value;
  } catch (error) {
    console.warn(
      "Official website fetch failed:",
      url,
      error
    );

    websiteCache.set(
      url,
      {
        expiresAt:
          Date.now() + 60_000,
        value: null,
      }
    );

    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* =========================================================
   WEBSITE URL SELECTION
========================================================= */

function selectWebsiteUrls(
  query: string
): Array<[string, string]> {
  const kind =
    classifyQuery(query);

  const urls:
    Array<[string, string]> = [];

  if (kind.isContact) {
    urls.push(
      [
        UOS_WEBSITE,
        "UOS official website",
      ],
      [
        DIRECTORY_URL,
        "UOS official directory",
      ]
    );
  }

  if (
    kind.isAdmission ||
    kind.isProgram
  ) {
    urls.push(
      [
        FAQ_URL,
        "UOS official FAQs",
      ],
      [
        ADMISSIONS_URL,
        "UOS official admissions programs",
      ]
    );
  }

  if (kind.isFee) {
    urls.push([
      FAQ_URL,
      "UOS official FAQs",
    ]);
  }

  if (
    kind.isWebsite ||
    urls.length === 0
  ) {
    urls.push(
      [
        UOS_WEBSITE,
        "UOS official website",
      ],
      [
        FAQ_URL,
        "UOS official FAQs",
      ]
    );
  }

  return Array.from(
    new Map(
      urls.map((item) => [
        item[0],
        item,
      ])
    ).values()
  ).slice(0, 3);
}

/* =========================================================
   WEBSITE RELEVANCE
========================================================= */

function extractRelevantWebsiteText(
  source: WebsiteSource,
  query: string
): string {
  const lines =
    source.text
      .split(/\n+/)
      .map((x) => x.trim())
      .filter(Boolean);

  const qTokens =
    tokens(query);

  if (!qTokens.length) {
    return lines
      .slice(0, 80)
      .join("\n");
  }

  const scored =
    lines
      .map((line, index) => {
        const lower =
          normalize(line);

        let score = 0;

        for (const token of qTokens) {
          if (
            lower.includes(token)
          ) {
            score++;
          }
        }

        if (
          lower.includes(
            normalize(query)
          )
        ) {
          score += 5;
        }

        return {
          line,
          index,
          score,
        };
      })
      .sort(
        (a, b) =>
          b.score - a.score
      );

  const indexes =
    new Set<number>();

  for (
    const item of scored.slice(0, 18)
  ) {
    if (item.score <= 0) {
      continue;
    }

    indexes.add(item.index);
    indexes.add(item.index - 1);
    indexes.add(item.index + 1);
  }

  return (
    Array.from(indexes)
      .filter(
        (i) =>
          i >= 0 &&
          i < lines.length
      )
      .sort((a, b) => a - b)
      .map((i) => lines[i])
      .join("\n") ||
    lines.slice(0, 80).join("\n")
  ).slice(0, 12_000);
}

/* =========================================================
   CONTEXT
========================================================= */

function buildContext(
  localResults: RankedChunk[],
  websiteResults: WebsiteSource[],
  query: string
): string {
  const localContext =
    localResults
      .map((item, index) =>
        [
          `PROSPECTUS RESULT ${index + 1}`,
          `Page: ${
            item.chunk.pageStart ??
            "unknown"
          }-${
            item.chunk.pageEnd ??
            "unknown"
          }`,
          String(
            item.chunk.text || ""
          )
            .trim()
            .slice(0, 9000),
        ].join("\n")
      )
      .join(
        "\n\n--------------------\n\n"
      );

  const websiteContext =
    websiteResults
      .map((source, index) =>
        [
          `OFFICIAL WEBSITE RESULT ${
            index + 1
          }`,
          `Title: ${source.title}`,
          `URL: ${source.url}`,
          extractRelevantWebsiteText(
            source,
            query
          ),
        ].join("\n")
      )
      .join(
        "\n\n--------------------\n\n"
      );

  return [
    "VERIFIED UOS INFORMATION",

    localContext ||
      "No matching prospectus information was retrieved.",

    websiteContext ||
      "No matching live official website information was retrieved.",
  ].join(
    "\n\n==============================\n\n"
  );
}

/* =========================================================
   ANSWER CLEANING
========================================================= */

function cleanAnswer(
  text: string
): string {
  let answer =
    String(text || "")
      .replace(/\r/g, "")
      .replace(
        /```(?:markdown|text)?/gi,
        ""
      )
      .replace(
        /```/g,
        ""
      );

  answer =
    answer.replace(
      /^\s*\*\s+/gm,
      "- "
    );

  answer =
    answer.replace(
      /^\s*•\s+/gm,
      "- "
    );

  answer =
    answer.replace(
      /^\s*(source|reference|page)\s*:\s*.*$/gim,
      ""
    );

  answer =
    answer.replace(
      /\n{3,}/g,
      "\n\n"
    );

  return answer.trim();
}

/* =========================================================
   LOCAL VERIFIED ANSWER
========================================================= */

function localVerifiedAnswer(
  query: string,
  results: RankedChunk[]
): string {
  const kind =
    classifyQuery(query);

  if (kind.isContact) {
    return [
      "## University of Sargodha Contact Information",
      "",
      "- **Address:** University Road, Sargodha, Punjab, Pakistan, 40100",
      "- **Phone:** 048 111 867 111",
      "- **General inquiries:** info@uos.edu.pk",
      "- **Admission inquiries:** admissions@uos.edu.pk",
      `- **Official website:** ${UOS_WEBSITE}`,
    ].join("\n");
  }

  if (!results.length) {
    return [
      "I could not find enough verified information in the UOS Prospectus 2026 or the supplied official UOS website information to answer this accurately.",
      "",
      "Please check the official UOS website or contact the relevant university office for the exact information.",
    ].join("\n");
  }

  const useful =
    results
      .filter((item) => {
        const text =
          normalize(
            String(
              item.chunk.text || ""
            )
          );

        const qTokens =
          tokens(query);

        if (!qTokens.length) {
          return true;
        }

        const matches =
          qTokens.filter(
            (token) =>
              text.includes(token)
          ).length;

        return (
          matches >=
          Math.max(
            1,
            Math.ceil(
              qTokens.length * 0.25
            )
          )
        );
      })
      .slice(
        0,
        kind.isAdmission ? 8 : 6
      );

  if (!useful.length) {
    return [
      "I could not find enough verified information in the UOS Prospectus 2026 or the supplied official UOS website information to answer this accurately.",
    ].join("\n");
  }

  return [
    "## Verified UOS Information",
    "",
    ...useful
      .map((item) =>
        String(
          item.chunk.text || ""
        ).trim()
      )
      .filter(Boolean),
  ].join("\n\n");
}

/* =========================================================
   GEMINI PROMPT
========================================================= */

function buildGeminiPrompt(
  query: string,
  context: string
): string {
  return [
    "You are the University of Sargodha AI Assistant.",

    "Your job is to answer questions using ONLY the supplied verified University of Sargodha Prospectus 2026 information and the supplied official UOS website information.",

    "",

    "ACCURACY RULES:",

    "1. Never invent information.",

    "2. Never guess an amount, date, percentage, eligibility condition, program name or contact detail.",

    "3. For Prospectus 2026 questions, preserve the exact facts and numbers from the supplied information.",

    "4. For current operational information, use the official UOS website information when it is supplied.",

    "5. If information conflicts, clearly explain the conflict instead of choosing an unsupported value.",

    "6. NEVER calculate or derive a university fee yourself.",

    "7. Exact fee questions are handled separately by the application and should not be modified.",

    "8. For admission procedures, give the steps in the correct order.",

    "9. For eligibility, include every relevant condition supported by the supplied information.",

    "10. For program questions, mention only programs supported by the supplied information.",

    "11. If the exact requested fact is not present, say that the exact fact could not be verified from the supplied UOS information.",

    "12. Do not mention RAG, embeddings, chunks, retrieval, prompts, context, model, or internal processing.",

    "",

    "FORMATTING RULES:",

    "1. Use clean Markdown.",

    "2. Use ## headings when useful.",

    "3. Use **bold** for important names, amounts, dates and conditions.",

    "4. Use hyphen bullets only. Never use * as a bullet.",

    "5. Use numbered lists for procedures.",

    "6. Give detailed paragraphs when explanation is needed.",

    "7. Do not repeat the user's question.",

    "8. Do not add fake citations or page numbers.",

    "",

    `USER QUESTION:\n${query}`,

    "",

    context,

    "",

    "Return only the final answer.",
  ].join("\n");
}

/* =========================================================
   GEMINI API
========================================================= */

async function callGemini(
  apiKey: string,
  prompt: string
): Promise<{
  response: Response;
  result: GeminiResponse;
}> {
  const model =
    process.env.GEMINI_MODEL?.trim() ||
    "gemini-2.5-flash";

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

  const controller =
    new AbortController();

  const timer =
    setTimeout(
      () => controller.abort(),
      45_000
    );

  try {
    const response =
      await fetch(url, {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        signal:
          controller.signal,

        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],

          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 4096,
          },
        }),
      });

    const result =
      (await response.json()) as GeminiResponse;

    return {
      response,
      result,
    };
  } finally {
    clearTimeout(timer);
  }
}

/* =========================================================
   RESPONSE
========================================================= */

function responsePayload(
  answer: string,
  websiteResults: WebsiteSource[],
  results: RankedChunk[],
  extra: Record<string, unknown> = {}
) {
  return {
    answer: cleanAnswer(answer),

    website: UOS_WEBSITE,

    showWebsite:
      websiteResults.length > 0,

    websiteUrl:
      websiteResults[0]?.url ||
      UOS_WEBSITE,

    sources:
      results.slice(0, 7).map(
        (item) => ({
          score:
            Number(
              item.score.toFixed(4)
            ),

          source:
            item.chunk.source ||
            "UOS Prospectus 2026",

          pageStart:
            item.chunk.pageStart,

          pageEnd:
            item.chunk.pageEnd,
        })
      ),

    ...extra,
  };
}

/* =========================================================
   POST
========================================================= */

export async function POST(
  req: Request
) {
  try {
    const body =
      await req.json();

    const query =
      typeof body?.query === "string"
        ? body.query.trim()
        : "";

    if (!query) {
      return NextResponse.json(
        {
          error:
            "Query is required.",
        },
        {
          status: 400,
        }
      );
    }

    if (query.length > 800) {
      return NextResponse.json(
        {
          error:
            "Please keep the question under 800 characters.",
        },
        {
          status: 400,
        }
      );
    }

    console.log(
      "===================================="
    );

    console.log(
      "UOS QUESTION:",
      query
    );

    /* -------------------------------------------------------
       LOAD PROSPECTUS
    ------------------------------------------------------- */

    const { chunks } =
      await loadKnowledge();

    console.log(
      "Knowledge chunks:",
      chunks.length
    );

    /* -------------------------------------------------------
       LOCAL RETRIEVAL
    ------------------------------------------------------- */

    const results =
      rankLocalKnowledge(
        query,
        chunks
      );

    console.log(
      "Top pages:",
      results
        .slice(0, 7)
        .map(
          (x) =>
            `${x.chunk.pageStart}-${x.chunk.pageEnd}`
        )
        .join(", ")
    );

    /* -------------------------------------------------------
       OFFICIAL WEBSITE
    ------------------------------------------------------- */

    const websiteUrls =
      selectWebsiteUrls(query);

    const websiteResults =
      (
        await Promise.all(
          websiteUrls.map(
            ([url, title]) =>
              fetchOfficialPage(
                url,
                title
              )
          )
        )
      ).filter(
        (
          item
        ): item is WebsiteSource =>
          Boolean(item)
      );

    const kind =
      classifyQuery(query);

    /* =======================================================
       EXACT FEE ANSWER

       IMPORTANT:
       - fee-structure.ts is the single source of truth.
       - Gemini is NEVER called for an exact fee match.
       - No fee amount is calculated here.
    ======================================================= */

    if (kind.isFee) {
      const exactFee =
        formatFeeAnswer(query);

      if (exactFee) {
        const fee =
          findFeeGroup(query);

        console.log(
          "Exact verified fee:",
          fee?.id
        );

        return NextResponse.json(
          responsePayload(
            exactFee,
            websiteResults,
            results,
            {
              answerSource:
                "prospectus-fee-table",

              feeVerified:
                true,

              feeGroup:
                fee?.id ?? null,

              feePage:
                fee?.page ?? null,

              aiUsed:
                false,
            }
          )
        );
      }
    }

    /* -------------------------------------------------------
       BUILD VERIFIED CONTEXT
    ------------------------------------------------------- */

    const context =
      buildContext(
        results,
        websiteResults,
        query
      );

    console.log(
      "Verified context prepared."
    );

    /* -------------------------------------------------------
       GEMINI API KEY
    ------------------------------------------------------- */

    const apiKey =
      process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      console.warn(
        "GEMINI_API_KEY missing. Using local verified answer."
      );

      return NextResponse.json(
        responsePayload(
          localVerifiedAnswer(
            query,
            results
          ),
          websiteResults,
          results,
          {
            answerSource:
              "local-verified-rag",

            aiUsed:
              false,
          }
        )
      );
    }

    /* -------------------------------------------------------
       GEMINI
    ------------------------------------------------------- */

    const prompt =
      buildGeminiPrompt(
        query,
        context
      );

    console.log(
      "Sending request to Gemini..."
    );

    let gemini;

    try {
      gemini =
        await callGemini(
          apiKey,
          prompt
        );
    } catch (error) {
      console.error(
        "Gemini network/timeout error:",
        error
      );

      return NextResponse.json(
        responsePayload(
          localVerifiedAnswer(
            query,
            results
          ),
          websiteResults,
          results,
          {
            answerSource:
              "local-verified-rag",

            aiUsed:
              false,

            aiUnavailable:
              true,
          }
        )
      );
    }

    /* -------------------------------------------------------
       GEMINI HTTP ERROR
    ------------------------------------------------------- */

    if (!gemini.response.ok) {
      const status =
        gemini.response.status;

      const message =
        gemini.result?.error?.message ||
        `Gemini returned HTTP ${status}`;

      console.error(
        `Gemini HTTP ${status}: ${message}`
      );

      return NextResponse.json(
        responsePayload(
          localVerifiedAnswer(
            query,
            results
          ),
          websiteResults,
          results,
          {
            answerSource:
              "local-verified-rag",

            aiUsed:
              false,

            aiUnavailable:
              true,

            aiStatus:
              status,
          }
        )
      );
    }

    /* -------------------------------------------------------
       GEMINI ANSWER
    ------------------------------------------------------- */

    const rawAnswer =
      gemini.result
        ?.candidates?.[0]
        ?.content?.parts
        ?.map(
          (part) =>
            part?.text || ""
        )
        .join("")
        .trim();

    if (!rawAnswer) {
      return NextResponse.json(
        responsePayload(
          localVerifiedAnswer(
            query,
            results
          ),
          websiteResults,
          results,
          {
            answerSource:
              "local-verified-rag",

            aiUsed:
              false,
          }
        )
      );
    }

    return NextResponse.json(
      responsePayload(
        rawAnswer,
        websiteResults,
        results,
        {
          answerSource:
            "gemini-rag",

          aiUsed:
            true,
        }
      )
    );
  } catch (error) {
    console.error(
      "Query API error:",
      error
    );

    return NextResponse.json(
      {
        error:
          "The question could not be processed.",

        details:
          process.env.NODE_ENV ===
            "development" &&
          error instanceof Error
            ? error.message
            : undefined,
      },
      {
        status: 500,
      }
    );
  }
}
