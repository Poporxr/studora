import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../app/generated/prisma/client";

type SupabaseWaitlistSignup = {
  id: string | null;
  email: string | null;
  university_name: string | null;
  matric_no: string | null;
  department: string | null;
  source: string | null;
  newsletter_opt_in: boolean | null;
  created_at: string | null;
  updated_at: string | null;
};

const connectionString = process.env.DATABASE_URL;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!connectionString) {
  throw new Error("DATABASE_URL is required.");
}

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.",
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

function normalizeDate(value: string | null) {
  if (!value) return new Date();

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? new Date() : date;
}

async function fetchSupabaseWaitlist() {
  const rows: SupabaseWaitlistSignup[] = [];
  const pageSize = 1000;

  for (let from = 0; ; from += pageSize) {
    const to = from + pageSize - 1;
    const url = new URL("/rest/v1/waitlist_signups", supabaseUrl);
    url.searchParams.set(
      "select",
      "id,email,university_name,matric_no,department,source,newsletter_opt_in,created_at,updated_at",
    );
    url.searchParams.set("order", "created_at.asc");

    const response = await fetch(url, {
      headers: {
        apikey: supabaseServiceRoleKey,
        Authorization: `Bearer ${supabaseServiceRoleKey}`,
        Range: `${from}-${to}`,
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Could not fetch Supabase waitlist rows: ${response.status} ${body}`,
      );
    }

    const batch = (await response.json()) as SupabaseWaitlistSignup[];
    rows.push(...batch);

    if (batch.length < pageSize) {
      return rows;
    }
  }
}

async function main() {
  const rows = await fetchSupabaseWaitlist();
  let created = 0;
  let skipped = 0;
  let updated = 0;

  for (const row of rows) {
    const email = row.email?.trim().toLowerCase();

    if (!email) {
      skipped += 1;
      continue;
    }

    const existing = await prisma.waitlistSignup.findUnique({
      where: { email },
      select: { id: true },
    });
    const data = {
      department: row.department?.trim() || "Unknown",
      email,
      matricNo: row.matric_no?.trim() || null,
      newsletterOptIn: row.newsletter_opt_in ?? true,
      source: row.source?.trim() || "waitlist_page",
      universityName: row.university_name?.trim() || "Unknown",
      createdAt: normalizeDate(row.created_at),
      updatedAt: normalizeDate(row.updated_at),
    };

    if (existing) {
      await prisma.waitlistSignup.update({
        data,
        where: { email },
      });
      updated += 1;
      continue;
    }

    await prisma.waitlistSignup.create({
      data: {
        ...data,
        ...(row.id ? { id: row.id } : {}),
      },
    });
    created += 1;
  }

  console.log(
    `Imported Supabase waitlist rows. fetched=${rows.length} created=${created} updated=${updated} skipped=${skipped}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
