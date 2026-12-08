import Link from "next/link";
import { notFound } from "next/navigation";
import db from "@/lib/db";
import CareerFaq from "@/components/career/CareerFaq";
import { ensureVacancyFaqsColumn, parseVacancyFaqs, type VacancyFaqItem } from "@/lib/vacancies-faqs";

export const dynamic = "force-dynamic";

interface BlockItem {
  bold_title: string;
  text: string;
}

interface ContentBlock {
  type: "paragraph" | "unordered-list" | "ordered-list";
  text?: string;
  items?: BlockItem[];
}

interface ContentSection {
  section_title: string;
  blocks: ContentBlock[];
}

interface ContentCard {
  card_title: string;
  sections: ContentSection[];
}

interface Vacancy {
  id: number;
  title: string;
  slug: string;
  department: string;
  position: string;
  location: string;
  type: string;
  card_description: string;
  status: string;
  content: ContentCard[];
  faqs: VacancyFaqItem[];
}

async function getVacancy(slug: string): Promise<Vacancy | null> {
  try {
    await ensureVacancyFaqsColumn();
    const isNumeric = /^\d+$/.test(slug);
    const [rows]: any = await db.query(
      `
      SELECT id, title, slug, department, position, location, type, card_description, status, content, faqs
      FROM vacancies
      WHERE (slug = ? ${isNumeric ? "OR id = ?" : ""}) AND is_deleted = 0 AND status = 'published'
      LIMIT 1
      `,
      isNumeric ? [slug, Number(slug)] : [slug]
    );

    if (!rows || rows.length === 0) {
      return null;
    }

    const vacancy = rows[0];
    if (vacancy.content && typeof vacancy.content === "string") {
      try {
        vacancy.content = JSON.parse(vacancy.content);
      } catch (e) {
        console.error("Failed to parse vacancy content JSON:", e);
        vacancy.content = [];
      }
    }

    vacancy.faqs = parseVacancyFaqs(vacancy.faqs);

    return vacancy as Vacancy;
  } catch (error) {
    console.error("Error fetching vacancy details:", error);
    return null;
  }
}

export default async function CareerDetailsPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const job = await getVacancy(slug);

  if (!job) {
    notFound();
  }

  return (
    <main className="w-full flex flex-col min-h-screen">
      {/* Hero Section */}
      <section
        className="w-full relative lg: flex items-center z-20 py-16 sm:py-24"
        style={{ minHeight: "max(500px, 42vw)" }}
      >
        {/* Background Image Overflowing Downward */}
        <img
          src="/car-2.png"
          alt="Hero Background"
          className="absolute top-0 left-0 w-full object-cover object-bottom z-0"
          style={{ height: "calc(100% + 10vw)", minHeight: "52vw" }}
        />

        {/* Relative Content Overlay */}
        <div className="relative z-10 flex items-center w-full py-10">
          <div className="max-w-[1440px] w-full mx-auto px-6 lg:px-12 flex flex-col md:flex-row items-center h-full">
            {/* Left Content */}
            <div className="flex-1 flex flex-col justify-center w-full max-w-[750px] md:pr-8">
              <Link
                href="/careers"
                className="text-white hover:opacity-80 transition-opacity mb-6 font-medium text-sm w-fit flex items-center gap-2"
              >
                &larr; Back to Listings
              </Link>

              {/* Pill */}
              <div className="border border-white text-white font-medium px-4 py-1.5 md:px-6 md:py-2 rounded-full w-fit mb-4 md:mb-6 text-[12px] md:text-sm lg:text-base">
                {job.position} Position
              </div>

              {/* Title */}
              <h1 className="text-white font-bold text-[36px] md:text-[60px] lg:text-[76px] leading-[1.1] mb-6 md:mb-8 tracking-tight relative z-10 pr-20 sm:pr-0">
                {job.title}
              </h1>

              {/* CTA */}
              <Link
                href={`/careers/${category}/${job.slug}/apply`}
                className="bg-[#EF3341] hover:bg-[#D92A36] transition-colors text-white text-[16px] md:text-[18px] font-bold px-8 py-3 md:px-10 md:py-3.5 rounded-full w-fit shadow-md text-center"
              >
                Apply Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Details Content Section */}
      <section className="w-full relative z-10 pb-16 sm:pb-24 pt-8 md:pt-[10vw]">
        <div className="max-w-5xl mx-auto px-6 lg:px-12 flex flex-col gap-6 mt-12 md:mt-[5vw]">
          {/* Render content cards from DB */}
          {Array.isArray(job.content) &&
            job.content.map((card, cardIdx) => (
              <div
                key={cardIdx}
                className="bg-white rounded-[1rem] border border-gray-200 p-8 shadow-sm flex flex-col gap-6"
              >
                {card.card_title && (
                  <h2 className="text-[22px] font-bold text-[#111111] border-b pb-2 mb-2">
                    {card.card_title}
                  </h2>
                )}
                {Array.isArray(card.sections) &&
                  card.sections.map((section, secIdx) => (
                    <div key={secIdx} className="flex flex-col gap-3">
                      {section.section_title && (
                        <h3 className="text-lg font-bold text-[#111111]">
                          {section.section_title}
                        </h3>
                      )}
                      {Array.isArray(section.blocks) &&
                        section.blocks.map((block, blockIdx) => {
                          if (block.type === "paragraph") {
                            return (
                              <p
                                key={blockIdx}
                                className="text-[#333333] text-[15px] leading-[1.6]"
                              >
                                {block.text}
                              </p>
                            );
                          }
                          if (
                            block.type === "unordered-list" &&
                            Array.isArray(block.items)
                          ) {
                            return (
                              <ul
                                key={blockIdx}
                                className="list-disc pl-5 space-y-2 text-[#333333] text-[15px] leading-[1.6]"
                              >
                                {block.items.map((item, itemIdx) => (
                                  <li key={itemIdx}>
                                    {item.bold_title && (
                                      <strong className="mr-1">
                                        {item.bold_title}
                                      </strong>
                                    )}
                                    {item.text}
                                  </li>
                                ))}
                              </ul>
                            );
                          }
                          if (
                            block.type === "ordered-list" &&
                            Array.isArray(block.items)
                          ) {
                            return (
                              <ol
                                key={blockIdx}
                                className="list-decimal pl-5 space-y-2 text-[#333333] text-[15px] leading-[1.6]"
                              >
                                {block.items.map((item, itemIdx) => (
                                  <li key={itemIdx}>
                                    {item.bold_title && (
                                      <strong className="mr-1">
                                        {item.bold_title}
                                      </strong>
                                    )}
                                    {item.text}
                                  </li>
                                ))}
                              </ol>
                            );
                          }
                          return null;
                        })}
                    </div>
                  ))}
              </div>
            ))}

          {/* Career FAQs */}
          {Array.isArray(job.faqs) && job.faqs.length > 0 && (
            <CareerFaq faqs={job.faqs} />
          )}
        </div>
      </section>
    </main>
  );
}
