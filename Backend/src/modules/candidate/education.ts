export interface ParsedEducation {
  school: string;
  degree: string;
  period: string;
}

const SECTION_HEADINGS = new Set([
  "SUMMARY",
  "PROFESSIONAL SUMMARY",
  "TECHNICAL SKILLS",
  "SKILLS",
  "PROJECTS",
  "EXPERIENCE",
  "WORK EXPERIENCE",
  "ACHIEVEMENTS",
  "CERTIFICATIONS",
  "AWARDS",
  "LANGUAGES",
  "INTERESTS",
  "EDUCATION",
  "PUBLICATIONS",
  "VOLUNTEER",
  "VOLUNTEERING",
  "REFERENCES",
]);

const DEGREE_PATTERN =
  /\b(bachelor|master|doctor|ph\.?\s?d|b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b|m\.?\s?e\b|b\.?\s?sc|m\.?\s?sc|bca|mca|mba|bba|b\.?\s?com|m\.?\s?com|diploma|polytechnic|class\s*(?:ix|x|xi|xii|9|10|11|12)\b|(?:9|10|11|12)(?:th|st|nd|rd)\b|higher secondary|senior secondary|secondary school|intermediate|graduation|post\s?graduation|undergraduate|postgraduate)/i;

const SCHOOL_PATTERN =
  /\b(university|college|institute|institution|school|academy|polytechnic|iit|nit|iiit|bits|vit|srm)\b/i;

const PERIOD_PATTERN =
  /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*,?\s*)?\d{4}\s*(?:[-–—]|to)\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*,?\s*)?(?:\d{4}|present|current|ongoing)/i;

function cleanLine(line: string): string {
  return line.replace(/\s+/g, " ").trim();
}

function isHeading(line: string): boolean {
  const value = cleanLine(line)
    .replace(/[:\-–—]+$/, "")
    .trim()
    .toUpperCase();
  return SECTION_HEADINGS.has(value);
}

function isEducationHeading(line: string): boolean {
  return /^education\b/i.test(cleanLine(line).replace(/[:\-–—]+$/, "").trim());
}

function isFooter(line: string): boolean {
  const value = cleanLine(line);
  if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(value)) {
    return true;
  }
  return /^\+?\d[\d\s().-]{7,}$/.test(value);
}

function looksLikePeriod(line: string): boolean {
  const value = cleanLine(line);
  if (/\b(present|current|ongoing)\b/i.test(value) && /\d{4}/.test(value)) {
    return true;
  }
  if (PERIOD_PATTERN.test(value)) {
    return true;
  }
  return /^(?:19|20)\d{2}$/.test(value);
}

function blankEducation(): ParsedEducation {
  return { school: "", degree: "", period: "" };
}

/**
 * Best-effort fallback that reads the education block from plain resume text.
 *
 * The LLM parser is the primary source. This covers the case where the model
 * omits the section (or returns it with unusable fields), which previously left
 * `candidate.education` empty even though the DOCX clearly listed degrees.
 */
export function extractEducation(text: string): ParsedEducation[] {
  const lines = text
    .split(/\r?\n/)
    .map(cleanLine)
    .filter(Boolean);

  const start = lines.findIndex(isEducationHeading);
  if (start === -1) {
    return [];
  }

  let end = lines.length;
  for (let index = start + 1; index < lines.length; index += 1) {
    if (isHeading(lines[index]) || isFooter(lines[index])) {
      end = index;
      break;
    }
  }

  const entries: ParsedEducation[] = [];
  let current: ParsedEducation | null = null;

  const flush = () => {
    if (current && (current.school || current.degree || current.period)) {
      entries.push(current);
    }
    current = null;
  };

  for (const line of lines.slice(start + 1, end)) {
    const degree = DEGREE_PATTERN.test(line);
    const school = SCHOOL_PATTERN.test(line);
    const period = looksLikePeriod(line);

    if (degree && !school) {
      if (current && (current.school || current.degree)) {
        flush();
      }
      current = current ?? blankEducation();
      current.degree = line;
    } else if (school) {
      if (current?.school) {
        flush();
      }
      current = current ?? blankEducation();
      current.school = line;
    } else if (period) {
      current = current ?? blankEducation();
      current.period = line;
    } else if (current) {
      if (!current.school) {
        current.school = line;
      } else if (!current.degree) {
        current.degree = line;
      } else if (!current.period) {
        current.period = line;
      }
    }
  }

  flush();

  return entries.filter((entry) => entry.school || entry.degree);
}

export function normaliseEducation(
  value: unknown,
): ParsedEducation[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      const record = (item ?? {}) as Record<string, unknown>;
      return {
        school: typeof record.school === "string" ? record.school.trim() : "",
        degree: typeof record.degree === "string" ? record.degree.trim() : "",
        period: typeof record.period === "string" ? record.period.trim() : "",
      };
    })
    .filter((item) => item.school || item.degree || item.period);
}
