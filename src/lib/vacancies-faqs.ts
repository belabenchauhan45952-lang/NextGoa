import db from "@/lib/db";

export interface VacancyFaqItem {
  question: string;
  answer: string;
}

let faqsColumnEnsured = false;

/**
 * Ensures the `faqs` column exists on the `vacancies` table (safe to call across
 * local and production environments without requiring manual migrations).
 */
export async function ensureVacancyFaqsColumn(): Promise<void> {
  if (faqsColumnEnsured) return;

  try {
    await db.query("ALTER TABLE vacancies ADD COLUMN faqs LONGTEXT NULL");
  } catch (error: any) {
    // Ignore "Duplicate column name" (MySQL errno 1060)
    if (error?.errno !== 1060 && error?.code !== "ER_DUP_FIELDNAME") {
      throw error;
    }
  }

  faqsColumnEnsured = true;
}

/**
 * Parses and sanitizes FAQ items stored as JSON string or array.
 */
export function parseVacancyFaqs(raw: unknown): VacancyFaqItem[] {
  let list: unknown = raw;

  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(list)) return [];

  return list
    .map((item: any) => ({
      question: typeof item?.question === "string" ? item.question.trim() : "",
      answer: typeof item?.answer === "string" ? item.answer.trim() : "",
    }))
    .filter((item) => item.question.length > 0 && item.answer.length > 0);
}
