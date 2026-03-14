export interface UWCourse {
  uuid: string;
  name: string;
  number: string;
  subjectCode: string;
  subject: string;
  credits: string;
  description?: string;
  requisites?: string;
  breadths: string[];
  level?: string;
  madgradesUrl: string;
}

// Actual shape of each hit returned by the UW enroll API
export interface UWApiHit {
  courseId: string;
  title: string;
  catalogNumber: string;
  subject: {
    subjectCode: string;
    shortDescription: string; // e.g. "COMP SCI"
    description: string;      // e.g. "COMPUTER SCIENCES"
  };
  minimumCredits?: number;
  maximumCredits?: number;
  creditRange?: string | number;
  description?: string;
  requisites?: string;
  advisoryPrerequisites?: string;
  enrollmentPrerequisites?: string;
  breadths?: Array<{ code: string; description: string }>;
  levels?: Array<{ code: string; description: string }>;
}

export interface UWApiResponse {
  hits: UWApiHit[] | null;
  found: number | null;
}

const DEFAULT_TERM = "1264"; // Spring 2026

export async function searchCourses(
  query: string,
  term: string = DEFAULT_TERM,
  pageSize: number = 20
): Promise<UWCourse[]> {
  try {
    const response = await fetch(
      "https://public.enroll.wisc.edu/api/search/v1",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedTerm: term,
          queryString: query,
          filters: [],
          page: 1,
          pageSize,
          sortOrder: "SCORE",
        }),
        next: { revalidate: 300 },
      }
    );

    if (!response.ok) throw new Error(`UW API error: ${response.status}`);

    const data: UWApiResponse = await response.json();
    return (data.hits ?? []).map((hit) => normalizeCourse(hit));
  } catch (error) {
    console.error("Error fetching from UW API:", error);
    return [];
  }
}

export function normalizeCourse(hit: UWApiHit): UWCourse {
  // Credits
  let credits = "";
  if (hit.creditRange != null && hit.creditRange !== "") {
    credits = String(hit.creditRange);
  } else if (hit.minimumCredits != null && hit.maximumCredits != null) {
    credits = hit.minimumCredits === hit.maximumCredits
      ? `${hit.minimumCredits}`
      : `${hit.minimumCredits}-${hit.maximumCredits}`;
  } else if (hit.minimumCredits != null) {
    credits = `${hit.minimumCredits}`;
  } else {
    credits = "Variable";
  }

  const breadths = hit.breadths?.map((b) => b.description) ?? [];
  const level = hit.levels?.[0]?.description ?? undefined;
  const subjectCode = hit.subject?.shortDescription ?? "";
  const subject = hit.subject?.description ?? "";

  return {
    uuid: hit.courseId,
    name: hit.title,
    number: hit.catalogNumber,
    subjectCode,
    subject,
    credits,
    description: hit.description || undefined,
    requisites: hit.enrollmentPrerequisites || hit.advisoryPrerequisites || hit.requisites || undefined,
    breadths,
    level,
    madgradesUrl: getMadgradesUrl(subjectCode, hit.catalogNumber),
  };
}

export function getMadgradesUrl(subjectCode: string, number: string): string {
  const code = subjectCode.toLowerCase().replace(/\s+/g, "-");
  return `https://madgrades.com/courses/${code}-${number}`;
}

export async function searchCourseBySlug(slug: string): Promise<UWCourse | null> {
  const parts = slug.split("-");
  if (parts.length < 2) return null;

  const number = parts[parts.length - 1];
  const subjectCode = parts.slice(0, -1).join(" ").toUpperCase();
  const query = `${subjectCode} ${number}`;

  const courses = await searchCourses(query, DEFAULT_TERM, 5);

  const match = courses.find(
    (c) =>
      c.number === number &&
      c.subjectCode.toLowerCase().replace(/\s+/g, "-") ===
        parts.slice(0, -1).join("-")
  );

  if (match) return match;
  if (courses.length > 0) return courses[0];

  // Fallback: check DB for demo/seeded courses (e.g. when API is unavailable)
  const dbCourse = await getCourseBySlugFromDb(slug);
  return dbCourse;
}

async function getCourseBySlugFromDb(slug: string): Promise<UWCourse | null> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const { slugToCourseIdentifier } = await import("@/lib/utils");

    const { subjectCode, number } = slugToCourseIdentifier(slug);
    if (!number) return null;

    // Match CS/COMP SCI and similar aliases
    const subjectVariants =
      subjectCode === "CS" ? ["CS", "COMP SCI"] :
      subjectCode === "COMP SCI" ? ["COMP SCI", "CS"] :
      [subjectCode];

    const course = await prisma.course.findFirst({
      where: {
        number,
        subjectCode: { in: subjectVariants },
      },
    });

    if (!course) return null;

    return {
      uuid: course.uuid,
      name: course.name,
      number: course.number,
      subjectCode: course.subjectCode,
      subject: course.subject,
      credits: course.credits,
      description: course.description ?? undefined,
      requisites: course.requisites ?? undefined,
      breadths: course.breadths,
      level: course.level ?? undefined,
      madgradesUrl: course.madgradesUrl ?? getMadgradesUrl(course.subjectCode, course.number),
    };
  } catch {
    return null;
  }
}
