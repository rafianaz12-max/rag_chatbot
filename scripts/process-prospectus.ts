import fs from "fs";
import path from "path";
import pdfParse from "pdf-parse";

interface PageData {
  page: number;
  text: string;
}

interface TextItem {
  str?: string;
  transform?: number[];
}

interface TextContent {
  items: TextItem[];
}

interface PdfPageData {
  pageIndex: number;
  getTextContent: () => Promise<TextContent>;
}

function reconstructPageText(items: TextItem[]): string {
  const positionedItems = items
    .filter((item) => item.str?.trim())
    .map((item) => ({
      text: item.str?.trim() ?? "",
      x: item.transform?.[4] ?? 0,
      y: item.transform?.[5] ?? 0,
    }));

  const lines: {
    y: number;
    items: {
      text: string;
      x: number;
    }[];
  }[] = [];

  const Y_TOLERANCE = 3;

  for (const item of positionedItems) {
    let line = lines.find(
      (existingLine) =>
        Math.abs(existingLine.y - item.y) <= Y_TOLERANCE
    );

    if (!line) {
      line = {
        y: item.y,
        items: [],
      };

      lines.push(line);
    }

    line.items.push({
      text: item.text,
      x: item.x,
    });
  }

  // PDF coordinates usually start from the bottom,
  // so higher Y values come first.
  lines.sort((a, b) => b.y - a.y);

  return lines
    .map((line) => {
      line.items.sort((a, b) => a.x - b.x);

      return line.items
        .map((item) => item.text)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    })
    .filter((line) => line.length > 0)
    .join("\n");
}

async function processProspectus(): Promise<void> {
  const pdfPath = path.join(
    process.cwd(),
    "public",
    "prospectus-2026.pdf"
  );

  const outputPath = path.join(
    process.cwd(),
    "data",
    "prospectus-pages.json"
  );

  console.log("📖 Loading UOS Prospectus...");

  if (!fs.existsSync(pdfPath)) {
    throw new Error(`PDF not found at: ${pdfPath}`);
  }

  const pdfBuffer = fs.readFileSync(pdfPath);

  console.log("🔍 Extracting PDF page-by-page...");

  const pageTexts: string[] = [];

  await pdfParse(pdfBuffer, {
    pagerender: async (
      pageData: PdfPageData
    ): Promise<string> => {
      const textContent =
        await pageData.getTextContent();

      const text = reconstructPageText(
        textContent.items
      );

      pageTexts[pageData.pageIndex] = text;

      return text;
    },
  });

  const pages: PageData[] = pageTexts.map(
    (text, index) => ({
      page: index + 1,
      text,
    })
  );

  fs.mkdirSync(path.dirname(outputPath), {
    recursive: true,
  });

  fs.writeFileSync(
    outputPath,
    JSON.stringify(pages, null, 2),
    "utf-8"
  );

  const nonEmptyPages = pages.filter(
    (page) => page.text.length > 0
  );

  console.log("✅ PDF processing complete!");
  console.log(`📄 Pages extracted: ${pages.length}`);
  console.log(`📝 Non-empty pages: ${nonEmptyPages.length}`);
  console.log(`💾 Saved to: ${outputPath}`);

  if (nonEmptyPages.length > 0) {
    console.log("\n🔎 First page preview:\n");
    console.log(
      nonEmptyPages[0].text.substring(0, 1000)
    );
  }
}

processProspectus().catch((error: unknown) => {
  console.error(
    "❌ Error processing prospectus:"
  );

  if (error instanceof Error) {
    console.error(error.message);
  } else {
    console.error(error);
  }

  process.exit(1);
});