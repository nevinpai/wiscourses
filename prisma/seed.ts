/**
 * Seed script: fetches UW Madison course catalog for major subjects,
 * upserts them into the DB, and adds demo ratings/comments for CS 577 & ENGL 150.
 *
 * Run: npm run db:seed
 */

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

// ─── UW API ─────────────────────────────────────────────────────────────────

const TERM = "1264"; // Spring 2025

interface RawHit {
  courseId: string;
  title: string;
  catalogNumber: string;
  subject: {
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

async function fetchCourses(query: string, pageSize = 30): Promise<RawHit[]> {
  try {
    const res = await fetch("https://public.enroll.wisc.edu/api/search/v1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selectedTerm: TERM, queryString: query, filters: [], page: 1, pageSize, sortOrder: "SCORE" }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.hits ?? [];
  } catch {
    return [];
  }
}

function buildCredits(hit: RawHit): string {
  if (hit.creditRange != null && hit.creditRange !== "") return String(hit.creditRange);
  if (hit.minimumCredits != null && hit.maximumCredits != null) {
    return hit.minimumCredits === hit.maximumCredits ? `${hit.minimumCredits}` : `${hit.minimumCredits}-${hit.maximumCredits}`;
  }
  if (hit.minimumCredits != null) return `${hit.minimumCredits}`;
  return "Variable";
}

function madgradesUrl(subjectCode: string, number: string): string {
  return `https://madgrades.com/courses/${subjectCode.toLowerCase().replace(/\s+/g, "-")}-${number}`;
}

// ─── Subjects to seed ────────────────────────────────────────────────────────

const SUBJECTS = [
  "CS", "MATH", "STAT", "ECON", "PSYCH",
  "CHEM", "BIOL", "ENGL", "HIST", "PHYS",
  "ECE", "ME", "COMP SCI", "COMM", "POLS",
  "SOC", "ANTHRO", "MUSIC", "ART", "PHIL",
];

// ─── Hardcoded demo courses (used when UW API doesn't return them) ─────────────

const DEMO_CS577 = {
  uuid: "DEMO-CS-577",
  name: "Introduction to Algorithms",
  number: "577",
  subjectCode: "COMP SCI",
  subject: "COMPUTER SCIENCES",
  credits: "3",
  description: "Design and analysis of algorithms. Dynamic programming, greedy algorithms, divide-and-conquer, graph algorithms, NP-completeness.",
  requisites: "COMP SCI 400 or graduate/professional standing",
  breadths: [] as string[],
  level: "Intermediate",
  madgradesUrl: "https://madgrades.com/courses/comp-sci-577",
};

const DEMO_ENGL150 = {
  uuid: "DEMO-ENGL-150",
  name: "Introduction to College Composition",
  number: "150",
  subjectCode: "ENGL",
  subject: "ENGLISH",
  credits: "3",
  description: "Introduction to academic writing. Focus on argumentation, research, and revision.",
  requisites: null as string | null,
  breadths: ["Communication"] as string[],
  level: "Elementary",
  madgradesUrl: "https://madgrades.com/courses/engl-150",
};

// ─── Demo data ───────────────────────────────────────────────────────────────

const DEMO_USERS = [
  { id: "demo-user-1", name: "Alex Chen", email: "achen42@wisc.edu", image: null },
  { id: "demo-user-2", name: "Maya Patel", email: "mpatel7@wisc.edu", image: null },
  { id: "demo-user-3", name: "Jordan Smith", email: "jsmith99@wisc.edu", image: null },
  { id: "demo-user-4", name: "Taylor Kim", email: "tkim22@wisc.edu", image: null },
  { id: "demo-user-5", name: "Sam Rivera", email: "srivera3@wisc.edu", image: null },
];

const CS577_COMMENTS = [
  {
    userId: "demo-user-1",
    rating: 4,
    text: "Genuinely one of the best CS courses at UW. The algorithm analysis is rigorous — expect to spend serious time on problem sets. Backtracking and dynamic programming sections are dense but incredibly rewarding. Muthukrishnan is demanding but fair. Go to office hours early and often.",
  },
  {
    userId: "demo-user-2",
    rating: 5,
    text: "Hardest course I've taken, but also the one I learned the most from. The problem sets are brutal (plan 10+ hours each), but by the end you actually understand why algorithms work, not just how to implement them. Essential if you're doing anything systems or ML-adjacent after graduation.",
  },
  {
    userId: "demo-user-3",
    rating: 4,
    text: "Do not take this lightly. The exams are notoriously difficult and the grading is strict. That said, if you put in the work it's incredibly valuable prep for technical interviews. I got through Microsoft and Google rounds much more comfortably having taken this. Start the problem sets the day they're released.",
  },
];

const ENGL150_COMMENTS = [
  {
    userId: "demo-user-4",
    rating: 5,
    text: "Honestly surprised by how much I got out of this class. The professor genuinely cares about helping you find your voice as a writer. Peer review sessions are well-structured and the feedback is actually useful. Workload is manageable — one longer essay per unit. Great gen-ed option if you want something that pushes you to think critically.",
  },
  {
    userId: "demo-user-5",
    rating: 4,
    text: "Quality varies a lot by instructor — I had Professor Williams who was excellent at breaking down argument structure. Readings are interesting, nothing too dense. The revision process they use taught me more about writing than four years of high school English. Definitely satisfies the Communication requirement without too much stress.",
  },
  {
    userId: "demo-user-1",
    rating: 4,
    text: "Solid writing course. The emphasis on revision and argumentation is genuinely useful beyond English class. I went in expecting a boring gen-ed and left with a much stronger sense of how to construct a persuasive essay. Workload is fair — you're not writing constantly but you ARE expected to revise seriously.",
  },
];

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log("🌱 Starting seed...\n");

  // 1. Seed demo users
  console.log("Creating demo users...");
  for (const user of DEMO_USERS) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name },
      create: user,
    });
  }
  console.log(`  ✓ ${DEMO_USERS.length} users created\n`);

  // 2. Fetch and upsert courses for all major subjects
  console.log("Fetching course catalog from UW API...");
  let totalCourses = 0;

  for (const subject of SUBJECTS) {
    process.stdout.write(`  Fetching ${subject}...`);
    const hits = await fetchCourses(subject, 30);

    for (const hit of hits) {
      if (!hit.courseId || !hit.title) continue;
      const subjectCode = hit.subject?.shortDescription ?? "";
      const subject = hit.subject?.description ?? "";
      const level = hit.levels?.[0]?.description ?? null;
      const breadths = hit.breadths?.map((b) => b.description) ?? [];
      const requisites = hit.enrollmentPrerequisites || hit.advisoryPrerequisites || hit.requisites || null;

      await prisma.course.upsert({
        where: { uuid: hit.courseId },
        update: {
          name: hit.title,
          number: hit.catalogNumber,
          subjectCode,
          subject,
          credits: buildCredits(hit),
          description: hit.description ?? null,
          requisites,
          breadths,
          level,
          madgradesUrl: madgradesUrl(subjectCode, hit.catalogNumber),
        },
        create: {
          uuid: hit.courseId,
          name: hit.title,
          number: hit.catalogNumber,
          subjectCode,
          subject,
          credits: buildCredits(hit),
          description: hit.description ?? null,
          requisites,
          breadths,
          level,
          madgradesUrl: madgradesUrl(subjectCode, hit.catalogNumber),
        },
      });
      totalCourses++;
    }

    // Pause briefly to be polite to the API
    await new Promise((r) => setTimeout(r, 300));
    console.log(` ${hits.length} courses`);
  }

  console.log(`\n  ✓ ${totalCourses} courses upserted\n`);

  // 3. Add demo ratings & comments for CS 577
  console.log("Seeding CS 577 demo data...");
  let cs577Final = await prisma.course.findFirst({
    where: { subjectCode: { in: ["CS", "COMP SCI"] }, number: "577" },
  });

  if (!cs577Final) {
    console.log("  ⚠ CS 577 not found in DB — fetching from UW API...");
    const hits = await fetchCourses("COMP SCI 577", 5);
    const hit = hits.find((h) => h.catalogNumber === "577");
    if (hit) {
      const subjectCode = hit.subject?.shortDescription ?? "";
      await prisma.course.upsert({
        where: { uuid: hit.courseId },
        update: {},
        create: {
          uuid: hit.courseId, name: hit.title, number: hit.catalogNumber,
          subjectCode, subject: hit.subject?.description ?? "",
          credits: buildCredits(hit), description: hit.description ?? null,
          requisites: hit.enrollmentPrerequisites || hit.advisoryPrerequisites || null,
          breadths: hit.breadths?.map((b) => b.description) ?? [],
          level: hit.levels?.[0]?.description ?? null,
          madgradesUrl: madgradesUrl(subjectCode, hit.catalogNumber),
        },
      });
    } else {
      console.log("  ⚠ UW API returned no CS 577 — using hardcoded demo course");
      await prisma.course.upsert({
        where: { uuid: DEMO_CS577.uuid },
        update: {},
        create: DEMO_CS577,
      });
    }
    cs577Final = await prisma.course.findFirst({
      where: { subjectCode: { in: ["CS", "COMP SCI"] }, number: "577" },
    });
  }

  if (cs577Final) {
    await seedDemoData(cs577Final.id, CS577_COMMENTS);
    console.log("  ✓ CS 577 seeded\n");
  } else {
    console.log("  ✗ CS 577 not found, skipping\n");
  }

  // 4. Add demo ratings & comments for ENGL 150
  console.log("Seeding ENGL 150 demo data...");
  let engl150 = await prisma.course.findFirst({
    where: { subjectCode: "ENGL", number: "150" },
  });

  if (!engl150) {
    console.log("  ⚠ ENGL 150 not found — fetching from UW API...");
    const hits = await fetchCourses("ENGL 150", 5);
    const hit = hits.find((h) => h.catalogNumber === "150" && h.subject?.shortDescription === "ENGL");
    if (hit) {
      const subjectCode = hit.subject?.shortDescription ?? "";
      await prisma.course.upsert({
        where: { uuid: hit.courseId },
        update: {},
        create: {
          uuid: hit.courseId, name: hit.title, number: hit.catalogNumber,
          subjectCode, subject: hit.subject?.description ?? "",
          credits: buildCredits(hit), description: hit.description ?? null,
          requisites: hit.enrollmentPrerequisites || hit.advisoryPrerequisites || hit.requisites || null,
          breadths: hit.breadths?.map((b) => b.description) ?? [],
          level: hit.levels?.[0]?.description ?? null,
          madgradesUrl: madgradesUrl(subjectCode, hit.catalogNumber),
        },
      });
    } else {
      console.log("  ⚠ UW API returned no ENGL 150 — using hardcoded demo course");
      await prisma.course.upsert({
        where: { uuid: DEMO_ENGL150.uuid },
        update: {},
        create: DEMO_ENGL150,
      });
    }
    engl150 = await prisma.course.findFirst({ where: { subjectCode: "ENGL", number: "150" } });
  }

  if (engl150) {
    await seedDemoData(engl150.id, ENGL150_COMMENTS);
    console.log("  ✓ ENGL 150 seeded\n");
  } else {
    console.log("  ✗ ENGL 150 not found, skipping\n");
  }

  console.log("✅ Seed complete!\n");
}

async function seedDemoData(
  courseId: string,
  comments: Array<{ userId: string; rating: number; text: string }>
) {
  for (const { userId, rating, text } of comments) {
    // Upsert rating
    await prisma.rating.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: { score: rating },
      create: { userId, courseId, score: rating },
    });

    // Upsert comment
    await prisma.comment.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: { text, rating },
      create: { userId, courseId, text, rating },
    });
  }

  // Recompute avgRating and ratingCount
  const ratings = await prisma.rating.findMany({ where: { courseId } });
  const avg = ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length;
  await prisma.course.update({
    where: { id: courseId },
    data: { avgRating: avg, ratingCount: ratings.length },
  });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
