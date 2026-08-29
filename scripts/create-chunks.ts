import fs from "fs";
import path from "path";

interface PageData {
  page: number;
  text: string;
}

interface Chunk {
  id: string;
  source: string;
  pageStart: number;
  pageEnd: number;
  text: string;
}

const INPUT_PATH = path.join(
  process.cwd(),
  "data",
  "prospectus-pages.json"
);

const OUTPUT_PATH = path.join(
  process.cwd(),
  "data",
  "prospectus-chunks.json"
);

// Normal content
const TARGET_WORDS = 350;

// Smaller overlap
const OVERLAP_WORDS = 50;

// Pages near the end contain Fee Structure.
// Keep these pages more focused.
const FEE_PAGE_START = 225;

function cleanText(text: string): string {
  return text
    .replace(/\u00ad/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitWords(text: string): string[] {
  return text
    .split(/\s+/)
    .map((word) => word.trim())
    .filter(Boolean);
}

function makeChunk(
  words: string[],
  pageStart: number,
  pageEnd: number,
  index: number
): Chunk {
  return {
    id: `prospectus-p${pageStart}-c${String(index).padStart(
      3,
      "0"
    )}`,

    source: "UOS Prospectus 2026",

    pageStart,

    pageEnd,

    text: words.join(" "),
  };
}

/**
 * Split one page into focused chunks.
 */
function splitPage(
  page: PageData,
  chunkIndex: number
): {
  chunks: Chunk[];
  nextIndex: number;
} {
  const cleaned = cleanText(page.text);

  if (!cleaned) {
    return {
      chunks: [],
      nextIndex: chunkIndex,
    };
  }

  const words = splitWords(cleaned);

  // Fee pages get smaller chunks.
  const targetWords =
    page.page >= FEE_PAGE_START
      ? 220
      : TARGET_WORDS;

  const overlap =
    page.page >= FEE_PAGE_START
      ? 30
      : OVERLAP_WORDS;

  const chunks: Chunk[] = [];

  let start = 0;

  while (start < words.length) {
    const end = Math.min(
      start + targetWords,
      words.length
    );

    const chunkWords = words.slice(start, end);

    chunks.push(
      makeChunk(
        chunkWords,
        page.page,
        page.page,
        chunkIndex
      )
    );

    chunkIndex++;

    if (end >= words.length) {
      break;
    }

    // Move forward while preserving small overlap.
    start = Math.max(
      end - overlap,
      start + 1
    );
  }

  return {
    chunks,
    nextIndex: chunkIndex,
  };
}

function createChunks(
  pages: PageData[]
): Chunk[] {
  const chunks: Chunk[] = [];

  let chunkIndex = 1;

  for (const page of pages) {
    const result = splitPage(
      page,
      chunkIndex
    );

    chunks.push(...result.chunks);

    chunkIndex = result.nextIndex;
  }

  return chunks;
}

function main(): void {
  console.log(
    "📚 Loading extracted Prospectus pages..."
  );

  if (!fs.existsSync(INPUT_PATH)) {
    throw new Error(
      `Input file not found: ${INPUT_PATH}`
    );
  }

  const pages: PageData[] = JSON.parse(
    fs.readFileSync(
      INPUT_PATH,
      "utf-8"
    )
  );

  console.log(
    `📄 Pages loaded: ${pages.length}`
  );

  const chunks = createChunks(pages);

  fs.writeFileSync(
    OUTPUT_PATH,
    JSON.stringify(
      chunks,
      null,
      2
    ),
    "utf-8"
  );

  console.log(
    "\n✅ Page-aware chunking complete!"
  );

  console.log(
    `📦 Total chunks: ${chunks.length}`
  );

  console.log(
    `💾 Saved to: ${OUTPUT_PATH}`
  );

  console.log(
    "\n📚 Fee pages are being chunked separately."
  );

  const feeChunks = chunks.filter(
    (chunk) =>
      chunk.pageStart >= FEE_PAGE_START
  );

  console.log(
    `💰 Fee-related chunks: ${feeChunks.length}`
  );

  console.log(
    "\n🔎 Sample fee chunks:\n"
  );

  feeChunks
    .slice(0, 5)
    .forEach((chunk) => {
      console.log(
        `Page ${chunk.pageStart}:`
      );

      console.log(
        chunk.text.substring(0, 500)
      );

      console.log(
        "--------------------------------"
      );
    });

  console.log(
    "\n🔎 Last chunk preview:\n"
  );

  console.log(
    chunks[chunks.length - 1]?.text.substring(
      0,
      800
    )
  );
}

main();