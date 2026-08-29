/**
 * UOS Prospectus 2026 — exact fee totals
 *
 * Source: University of Sargodha Prospectus 2026, Fee Structure pages 231–238.
 *
 * IMPORTANT:
 * - "semester1" = Total (Semester-I)
 * - "later" = Total (Semester-II & onwards)
 * - Regular and Self Support are separate columns.
 * - Self Finance is NOT the same as Self Support. The prospectus says
 *   Self Finance students pay Rs. 100,000 per year in addition to the
 *   normal semester fee.
 *
 * This file intentionally returns TOTALS only for fee questions.
 */

export type FeeCategory = "regular" | "selfSupport";

export interface FeeGroup {
  id: string;
  name: string;
  aliases: string[];
  regular: {
    semester1: number;
    later: number;
  };
  selfSupport: {
    semester1: number;
    later: number;
  };
  page: number;
}

export const SELF_FINANCE_ADDITIONAL_PER_YEAR = 100000;

export const feeGroups: FeeGroup[] = [
  // Page 231
  {
    id: "college-agriculture",
    name: "College of Agriculture — All BS/BSc (Hons.)",
    aliases: [
      "agriculture",
      "bs agriculture",
      "bsc agriculture",
      "college of agriculture",
      "agricultural sciences",
      "all bs agriculture",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 231,
  },
  {
    id: "food-science",
    name: "Institute of Food Science and Nutrition — All BS/BSc (Hons.)",
    aliases: [
      "food science",
      "food sciences",
      "nutrition",
      "food science and nutrition",
      "institute of food science and nutrition",
      "bs food science",
      "bs human nutrition",
      "bs nutrition",
    ],
    regular: { semester1: 48500, later: 38500 },
    selfSupport: { semester1: 56200, later: 46200 },
    page: 231,
  },
  {
    id: "law",
    name: "Bachelor of Laws (LL.B)",
    aliases: ["llb", "ll.b", "law", "bachelor of laws", "college of law"],
    regular: { semester1: 88100, later: 78100 },
    selfSupport: { semester1: 88100, later: 78100 },
    page: 231,
  },
  {
    id: "art-design",
    name: "Institute of Art and Design — All BS",
    aliases: [
      "art and design",
      "institute of art and design",
      "fine arts",
      "interior design",
      "graphic design",
      "textile design",
      "bs fine arts",
      "bs interior design",
      "bs graphic design",
      "bs textile design",
    ],
    regular: { semester1: 49600, later: 39600 },
    selfSupport: { semester1: 61700, later: 51700 },
    page: 231,
  },
  {
    id: "arabic",
    name: "Arabic Language and Literature — All BS",
    aliases: [
      "arabic",
      "arabic language",
      "arabic language and literature",
      "bs arabic",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 231,
  },

  // Page 232
  {
    id: "communication-media",
    name: "Communication and Media Studies — All BS",
    aliases: [
      "communication and media studies",
      "communication media studies",
      "media and communication",
      "communication and media",
      "media studies",
      "communication studies",
      "bs communication and media studies",
      "bs media studies",
    ],
    regular: { semester1: 44000, later: 34000 },
    selfSupport: { semester1: 49500, later: 39500 },
    page: 232,
  },
  {
    id: "english",
    name: "English Language & Literature / English Language & Linguistics — BS",
    aliases: [
      "english",
      "english language",
      "english literature",
      "english language and literature",
      "english language and linguistics",
      "bs english",
      "bs english literature",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 232,
  },
  {
    id: "information-management",
    name: "Information Management — BS",
    aliases: [
      "information management",
      "bs information management",
      "information management studies",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 232,
  },
  {
    id: "islamic-studies",
    name: "Islamic Studies — BS",
    aliases: [
      "islamic studies",
      "bs islamic studies",
      "islamiyat",
      "islamiyat studies",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 232,
  },
  {
    id: "persian",
    name: "Persian Language and Literature — BS",
    aliases: [
      "persian",
      "persian language",
      "persian language and literature",
      "bs persian",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 232,
  },

  // Page 233
  {
    id: "punjabi",
    name: "Punjabi Language, Literature & Culture — BS",
    aliases: [
      "punjabi",
      "punjabi language",
      "punjabi literature",
      "punjabi language literature culture",
      "bs punjabi",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 233,
  },
  {
    id: "sports-sciences",
    name: "Sports Sciences — All BS",
    aliases: [
      "sports sciences",
      "sports science",
      "bs sports sciences",
      "physical education",
      "bs physical education",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 50700, later: 40700 },
    page: 233,
  },
  {
    id: "urdu",
    name: "Urdu Language and Literature — All BS",
    aliases: [
      "urdu",
      "urdu language",
      "urdu literature",
      "urdu language and literature",
      "bs urdu",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 233,
  },
  {
    id: "computing",
    name: "Computer Science / Information Technology / Software Engineering — All BS",
    aliases: [
      "computer science",
      "bs computer science",
      "cs",
      "information technology",
      "bs information technology",
      "it",
      "software engineering",
      "bs software engineering",
      "computer science information technology software engineering",
    ],
    regular: { semester1: 57300, later: 47300 },
    selfSupport: { semester1: 73800, later: 63800 },
    page: 233,
  },

  // Page 234
  {
    id: "bsc-engineering",
    name: "BSc Engineering — All BSc Engineering",
    aliases: [
      "bsc engineering",
      "bsc mechanical engineering",
      "bs mechanical engineering",
      "mechanical engineering",
      "bsc electrical engineering",
      "bs electrical engineering",
      "electrical engineering",
      "bsc civil engineering",
      "bs civil engineering",
      "civil engineering",
      "college of engineering and technology",
    ],
    regular: { semester1: 82400, later: 70400 },
    selfSupport: { semester1: 71400, later: 59400 },
    page: 234,
  },
  {
    id: "be-tech-civil",
    name: "B.E. Tech (Civil)",
    aliases: [
      "be tech civil",
      "b.e. tech civil",
      "bachelor engineering technology civil",
      "engineering technology civil",
    ],
    regular: { semester1: 113200, later: 101200 },
    selfSupport: { semester1: 69200, later: 57200 },
    page: 234,
  },
  {
    id: "be-tech-electrical-mechanical",
    name: "B.E. Tech (Electrical) and B.E. Tech (Mechanical)",
    aliases: [
      "be tech electrical",
      "b.e. tech electrical",
      "electrical engineering technology",
      "be tech mechanical",
      "b.e. tech mechanical",
      "mechanical engineering technology",
      "bachelor engineering technology mechanical",
      "bachelor engineering technology electrical",
    ],
    regular: { semester1: 111000, later: 99000 },
    selfSupport: { semester1: 119430, later: 101430 },
    page: 234,
  },
  {
    id: "pharmd",
    name: "College of Pharmacy — PharmD",
    aliases: ["pharmd", "pharm d", "doctor of pharmacy", "pharmacy"],
    regular: { semester1: 74900, later: 64900 },
    selfSupport: { semester1: 103500, later: 93500 },
    page: 234,
  },
  {
    id: "chemistry",
    name: "Institute of Chemistry — BS",
    aliases: ["chemistry", "bs chemistry", "institute of chemistry"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 234,
  },
  {
    id: "biotechnology",
    name: "Biotechnology — All BS",
    aliases: ["biotechnology", "biotech", "bs biotechnology"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 234,
  },
  {
    id: "botany",
    name: "Botany — BS",
    aliases: ["botany", "bs botany"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 234,
  },

  // Page 235
  {
    id: "earth-science",
    name: "Earth Science — All BS",
    aliases: ["earth science", "bs earth science", "earth sciences"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 235,
  },
  {
    id: "mathematics",
    name: "Mathematics — BS",
    aliases: ["mathematics", "math", "bs mathematics", "bs math"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 235,
  },
  {
    id: "physics",
    name: "Physics — All BS",
    aliases: ["physics", "bs physics"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 235,
  },
  {
    id: "statistics",
    name: "Statistics — All BS",
    aliases: ["statistics", "stats", "bs statistics"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 235,
  },
  {
    id: "zoology",
    name: "Zoology — All BS",
    aliases: ["zoology", "bs zoology"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 54000, later: 44000 },
    page: 235,
  },

  // Page 236
  {
    id: "education",
    name: "Institute of Education — All BS/B.Ed",
    aliases: [
      "education",
      "bs education",
      "b.ed",
      "bed",
      "institute of education",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 236,
  },
  {
    id: "economics",
    name: "Economics — All BS",
    aliases: ["economics", "bs economics"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 236,
  },
  {
    id: "history-pakistan-studies",
    name: "History and Pakistan Studies — BS",
    aliases: [
      "history",
      "bs history",
      "pakistan studies",
      "bs pakistan studies",
      "history and pakistan studies",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 236,
  },
  {
    id: "business-school",
    name: "Malik Firoz Khan Noon Business School — All BBA & BS",
    aliases: [
      "business school",
      "malik firoz khan noon business school",
      "bba",
      "bs accounting and finance",
      "accounting and finance",
      "bs finance",
      "bs islamic banking and finance",
      "islamic banking and finance",
      "bs entrepreneurship",
      "entrepreneurship",
      "all bba and bs",
      "all bba & bs",
    ],
    regular: { semester1: 44100, later: 34100 },
    selfSupport: { semester1: 50700, later: 40700 },
    page: 236,
  },

  // Page 237
  {
    id: "international-relations",
    name: "International Relations — All BS",
    aliases: [
      "international relations",
      "bs international relations",
      "ir",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 237,
  },
  {
    id: "political-science",
    name: "Political Science — All BS",
    aliases: ["political science", "bs political science", "politics"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 48500, later: 38500 },
    page: 237,
  },
  {
    id: "psychology",
    name: "Psychology — All BS",
    aliases: ["psychology", "bs psychology"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 49600, later: 39600 },
    page: 237,
  },
  {
    id: "social-work",
    name: "Social Work — All BS",
    aliases: ["social work", "bs social work"],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 50150, later: 40150 },
    page: 237,
  },
  {
    id: "sociology-criminology",
    name: "Sociology and Criminology — BS",
    aliases: [
      "sociology",
      "bs sociology",
      "criminology",
      "bs criminology",
      "sociology and criminology",
    ],
    regular: { semester1: 43000, later: 33000 },
    selfSupport: { semester1: 49600, later: 39600 },
    page: 237,
  },

  // Page 238 — Faculty of Medical and Health Sciences
  {
    id: "bs-nursing",
    name: "University Nursing College — BS Nursing",
    aliases: ["bs nursing", "nursing", "bs nursing regular"],
    regular: { semester1: 79000, later: 66000 },
    selfSupport: { semester1: 95500, later: 82500 },
    page: 238,
  },
  {
    id: "dpt",
    name: "Allied Health Sciences — DPT",
    aliases: [
      "dpt",
      "doctor of physical therapy",
      "physical therapy",
      "physiotherapy",
    ],
    regular: { semester1: 90710, later: 78710 },
    selfSupport: { semester1: 120710, later: 108710 },
    page: 238,
  },
  {
    id: "bs-mlt",
    name: "Allied Health Sciences — BS MLT",
    aliases: [
      "bs mlt",
      "mlt",
      "medical laboratory technology",
      "bs medical laboratory technology",
    ],
    regular: { semester1: 90710, later: 78710 },
    selfSupport: { semester1: 120710, later: 108710 },
    page: 238,
  },
  {
    id: "bs-rit",
    name: "Allied Health Sciences — BS RIT",
    aliases: [
      "bs rit",
      "rit",
      "radiology imaging technology",
      "radiology and imaging technology",
      "bs radiology",
    ],
    regular: { semester1: 90710, later: 78710 },
    selfSupport: { semester1: 120710, later: 108710 },
    page: 238,
  },
];

function normalizeFeeQuery(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isFeeQuestion(query: string): boolean {
  const q = normalizeFeeQuery(query);
  return /\b(fee|fees|tuition|dues|charges|cost|semester fee|admission fee)\b/.test(q);
}

function hasSelfSupport(query: string): boolean {
  const q = normalizeFeeQuery(query);
  return /\b(self support|self-support|ss|self supported)\b/.test(q);
}

function hasSelfFinance(query: string): boolean {
  const q = normalizeFeeQuery(query);
  return /\b(self finance|self-finance)\b/.test(q);
}

function hasRegular(query: string): boolean {
  const q = normalizeFeeQuery(query);
  return /\b(regular|reg)\b/.test(q);
}

/**
 * Exact group lookup.
 *
 * Longest alias wins, which prevents generic terms such as "accounting"
 * from stealing a more specific program query.
 */
export function findFeeGroup(query: string): FeeGroup | null {
  const q = normalizeFeeQuery(query);

  let best: { group: FeeGroup; length: number } | null = null;

  for (const group of feeGroups) {
    for (const alias of group.aliases) {
      const a = normalizeFeeQuery(alias);
      if (!a) continue;

      const matched =
        q === a ||
        q.includes(` ${a} `) ||
        q.startsWith(`${a} `) ||
        q.endsWith(` ${a}`);

      if (matched && (!best || a.length > best.length)) {
        best = { group, length: a.length };
      }
    }
  }

  return best?.group ?? null;
}

function money(value: number): string {
  return `Rs. ${value.toLocaleString("en-PK")}`;
}

/**
 * Returns ONLY the exact total(s) from the Prospectus fee table.
 * No component-wise calculation is performed.
 */
export function formatFeeAnswer(query: string): string | null {
  if (!isFeeQuestion(query)) return null;

  const group = findFeeGroup(query);
  if (!group) return null;

  const selfSupport = hasSelfSupport(query);
  const regular = hasRegular(query);
  const selfFinance = hasSelfFinance(query);

  const title = group.name;

  if (selfFinance) {
    const normalCategory: FeeCategory = selfSupport ? "selfSupport" : "regular";
    const normal = group[normalCategory];

    return [
      `## ${title}`,
      "",
      `**Regular/normal fee:** ${money(normal.semester1)} for Semester I; ${money(normal.later)} from Semester II onwards.`,
      "",
      `**Self Finance:** The Prospectus states an additional **Rs. 100,000 per year** on top of the normal semester fee. It is separate from Self Support.`,
    ].join("\n");
  }

  if (selfSupport && !regular) {
    return [
      `## ${title}`,
      "",
      `**Self Support — Semester I:** ${money(group.selfSupport.semester1)}`,
      `**Self Support — Semester II & onwards:** ${money(group.selfSupport.later)}`,
    ].join("\n");
  }

  if (regular && !selfSupport) {
    return [
      `## ${title}`,
      "",
      `**Regular — Semester I:** ${money(group.regular.semester1)}`,
      `**Regular — Semester II & onwards:** ${money(group.regular.later)}`,
    ].join("\n");
  }

  return [
    `## ${title}`,
    "",
    `**Regular — Semester I:** ${money(group.regular.semester1)}`,
    `**Regular — Semester II & onwards:** ${money(group.regular.later)}`,
    "",
    `**Self Support — Semester I:** ${money(group.selfSupport.semester1)}`,
    `**Self Support — Semester II & onwards:** ${money(group.selfSupport.later)}`,
  ].join("\n");
}

export function getFeeAnswer(query: string): {
  group: FeeGroup;
  answer: string;
} | null {
  const group = findFeeGroup(query);
  const answer = formatFeeAnswer(query);

  if (!group || !answer) return null;

  return { group, answer };
}

export default feeGroups;
