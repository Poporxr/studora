import "dotenv/config";
import fs from "fs/promises";
import prisma from "../lib/prisma";

const API_KEY = process.env.NEXT_PUBLIC_UNIVERSTIES_API_KEY;
const API_URL = "https://nigerian-universities-mauve.vercel.app/api/v1/institutions";
const BACKUP_FILE = "./scripts/institutions-backup.json";

function generateSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function mapType(typeString: string) {
  const t = typeString.toLowerCase();
  if (t.includes("polytechnic")) return "POLYTECHNIC";
  if (t.includes("college") || t.includes("education")) return "COLLEGE_OF_EDUCATION";
  return "UNIVERSITY";
}

function mapOwnership(typeString: string) {
  const t = typeString.toLowerCase();
  if (t.includes("state")) return "STATE";
  if (t.includes("private")) return "PRIVATE";
  return "FEDERAL";
}

async function fetchPage(page: number) {
  const response = await fetch(`${API_URL}?page=${page}&limit=100`, {
    headers: { "X-API-Key": API_KEY! },
  });
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
  return response.json();
}

async function seed() {
  console.log("Fetching institutions...");
  let allInstitutions: any[] = [];
  
  try {
    const firstPage = await fetchPage(1);
    allInstitutions.push(...firstPage.data);
    
    const totalPages = firstPage.meta.pages;
    console.log(`Found ${totalPages} pages to fetch.`);

    for (let page = 2; page <= totalPages; page++) {
      console.log(`Fetching page ${page}/${totalPages}...`);
      const res = await fetchPage(page);
      allInstitutions.push(...res.data);
      // Small delay to prevent rate limiting
      await new Promise(r => setTimeout(r, 200));
    }
    
    // Backup locally
    await fs.writeFile(BACKUP_FILE, JSON.stringify(allInstitutions, null, 2));
    console.log(`Saved ${allInstitutions.length} records to backup.`);

  } catch (error) {
    console.error("Failed to fetch from API, attempting to load from backup:", error);
    try {
      const data = await fs.readFile(BACKUP_FILE, "utf-8");
      allInstitutions = JSON.parse(data);
      console.log(`Loaded ${allInstitutions.length} records from backup.`);
    } catch (fsError) {
      console.error("No backup found or failed to read backup. Aborting.");
      process.exit(1);
    }
  }

  const records = allInstitutions.map((inst) => {
    let slug = generateSlug(inst.name);
    return {
      name: inst.name,
      slug,
      type: mapType(inst.type || ""),
      ownership: mapOwnership(inst.type || ""),
      website: inst.website || null,
      country: "Nigeria",
      isActive: true,
      isVerified: true,
      source: "nigerian-universities-api",
      metadata: {
        vice_chancellor: inst.vice_chancellor,
        year_of_establishment: inst.year_of_establishment,
        original_id: inst.id
      }
    };
  });

  console.log("Upserting institutions to avoid foreign key errors...");
  const seenSlugs = new Set();
  
  let successCount = 0;
  for (const record of records) {
    let currentSlug = record.slug;
    let counter = 1;
    while (seenSlugs.has(currentSlug)) {
      currentSlug = `${record.slug}-${counter}`;
      counter++;
    }
    seenSlugs.add(currentSlug);
    record.slug = currentSlug;
    
    await prisma.institution.upsert({
      where: { slug: currentSlug },
      update: {
        name: record.name,
        type: record.type as any,
        ownership: record.ownership as any,
        website: record.website,
        metadata: record.metadata,
      },
      create: {
        ...record,
        type: record.type as any,
        ownership: record.ownership as any,
      }
    });
    successCount++;
  }

  console.log(`Successfully seeded ${successCount} institutions.`);
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // Depending on Prisma version, $disconnect might not be on the exported type if it's customized, but we can try.
    if ('$disconnect' in prisma) {
      await (prisma as any).$disconnect();
    }
  });
