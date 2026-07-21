import "dotenv/config";
import fs from "fs/promises";
import prisma from "../lib/prisma";

const BACKUP_FILE = "./scripts/institutions-backup.json";

// A dictionary of well-known public abbreviations for Nigerian Universities, Polytechnics and Colleges.
// I (Gemini) have provided these from my knowledge base.
const KNOWN_ABBREVIATIONS: Record<string, string> = {
  "University of Lagos": "UNILAG",
  "Obafemi Awolowo University, Ile-Ife": "OAU",
  "Ahmadu Bello University, Zaria": "ABU",
  "University of Ibadan": "UI",
  "University of Ilorin": "UNILORIN",
  "University of Benin": "UNIBEN",
  "University of Nigeria, Nsukka": "UNN",
  "Lagos State University, Ojo": "LASU",
  "Federal University of Technology, Akure": "FUTA",
  "Federal University of Technology, Minna": "FUTMINNA",
  "Federal University of Technology, Owerri": "FUTO",
  "Nnamdi Azikiwe University, Awka": "UNIZIK",
  "Olabisi Onabanjo University, Ago Iwoye": "OOU",
  "Bayero University, Kano": "BUK",
  "University of Port Harcourt": "UNIPORT",
  "University of Abuja, Gwagwalada": "UNIABUJA",
  "University of Jos": "UNIJOS",
  "University of Uyo": "UNIUYO",
  "University of Calabar": "UNICAL",
  "Usmanu Danfodiyo University": "UDUSOK",
  "Covenant University Ota": "CU",
  "Babcock University,Ilishan-Remo": "BU",
  "Afe Babalola University, Ado-Ekiti - Ekiti State": "ABUAD",
  "Ladoke Akintola University of Technology, Ogbomoso": "LAUTECH",
  "Ekiti State University": "EKSU",
  "Rivers State University": "RSU",
  "Delta State University Abraka": "DELSU",
  "Ambrose Alli University, Ekpoma": "AAU",
  "Adekunle Ajasin University, Akungba": "AAUA",
  "Osun State University Osogbo": "UNIOSUN",
  "Federal University of Agriculture, Abeokuta": "FUNAAB",
  "Michael Okpara University of Agricultural Umudike": "MOUAU",
  "University of Agriculture, Makurdi": "FUAM",
  "Kwara State University, Ilorin": "KWASU",
  "Kaduna State University, Kaduna": "KASU",
  "Benue State University, Makurdi": "BSU",
  "Nasarawa State University, Keffi": "NSUK",
  "Ebonyi State University, Abakaliki": "EBSU",
  "Enugu State University of Science and Technology, Enugu": "ESUT",
  "Cross River State University of Technology, Calabar": "CRUTECH",
  "Abia State University, Uturu": "ABSU",
  "Imo State University, Owerri": "IMSU",
  "Ondo State University of Science and Technology Okitipupa": "OSUSTECH",
  "Kano University of Science and Technology, Wudil": "KUST",
  "Yaba College of Technology, Yaba": "YABATECH",
  "Kaduna Polytechnic, Kaduna": "KADPOLY",
  "Federal Polytechnic, Nekede": "FEDPOLYNEK",
  "Federal Polytechnic, Ilaro": "FPI",
  "Federal Polytechnic, Oko": "OKOPOLY",
  "Federal Polytechnic, Ado-Ekiti": "FEDPOLYADO",
  "Federal Polytechnic, Ede": "FEDPOLYEDE",
  "Federal Polytechnic, Bida": "FEDPOLYBIDA",
  "Federal Polytechnic, Offa": "FEDPOLYOFFA",
  "Kwara State Polytechnic, Ilorin": "KWARAPOLY",
  "Lagos State Polytechnic, Ikorodu": "LASPOTECH",
  "Auchi Polytechnic, Auchi": "AUCHIPOLY",
  "Institute of Management Technology, Enugu": "IMT",
  "Moshood Abiola Polytechnic, Abeokuta": "MAPOLY",
  "The Polytechnic, Ibadan": "POLYIBADAN",
  "Adeyemi College of Education, Ondo": "ACEONDO",
  "Federal College of Education (Technical), Akoka": "FCETAKOKA",
  "Alvan Ikoku College of Education, Owerri": "ALVAN",
  "Federal College of Education, Zaria": "FCEZARIA"
};

const STOP_WORDS = new Set(["of", "and", "the", "in", "for", "at", "state", "federal", "a"]);

// Smart auto-generation logic for missing abbreviations
function autoGenerateAbbreviation(name: string): string {
  // Check exact matches
  if (KNOWN_ABBREVIATIONS[name]) return KNOWN_ABBREVIATIONS[name];

  // Try to find a partial match in KNOWN_ABBREVIATIONS
  for (const [key, abbr] of Object.entries(KNOWN_ABBREVIATIONS)) {
    if (name.includes(key) || key.includes(name)) {
      return abbr;
    }
  }

  // Remove location info like ", Lagos" or "- Ekiti State"
  let cleanName = name.split(",")[0].split("-")[0].trim();
  
  // Replace common patterns
  let isUniConverted = false;
  const uniMatch = cleanName.match(/University of ([A-Za-z]+)/i);
  if (uniMatch && uniMatch[1]) {
    cleanName = "UNI" + uniMatch[1].toUpperCase();
    isUniConverted = true;
  }
  
  if (!isUniConverted) {
    cleanName = cleanName.replace(/Federal University of Technology/i, "FUT");
    cleanName = cleanName.replace(/State University/i, "SU");
  }

  // Extract capital letters or first letters of significant words
  const words = cleanName.split(/[\s\-]+/);
  let abbr = "";
  
  // If it was already converted to UNI..., we might just keep it if it's a single word
  if (words.length === 1 && words[0].startsWith("UNI")) {
    return words[0].toUpperCase();
  }

  for (const word of words) {
    const lowerWord = word.toLowerCase();
    // Skip stop words
    if (STOP_WORDS.has(lowerWord)) continue;
    
    // Valid word
    if (word.length > 0) {
      abbr += word[0].toUpperCase();
    }
  }

  // Fallback if abbreviation is empty or too short
  if (abbr.length < 2) {
    abbr = cleanName.substring(0, 3).toUpperCase();
  }

  return abbr;
}

async function run() {
  console.log("Loading institutions backup...");
  let institutions = [];
  try {
    const data = await fs.readFile(BACKUP_FILE, "utf-8");
    institutions = JSON.parse(data);
  } catch (e) {
    console.error("Failed to read backup file.", e);
    process.exit(1);
  }

  console.log(`Processing ${institutions.length} institutions...`);

  // Fetch all db institutions at once to minimize connection time
  const dbInstitutions = await prisma.institution.findMany({
    select: { id: true, name: true }
  });
  
  const dbInstMap = new Map();
  for (const inst of dbInstitutions) {
    dbInstMap.set(inst.name, inst.id);
  }

  const updates = [];
  for (const inst of institutions) {
    const abbr = autoGenerateAbbreviation(inst.name);
    const dbId = dbInstMap.get(inst.name);
    
    if (dbId) {
      updates.push(
        prisma.institution.update({
          where: { id: dbId },
          data: { shortName: abbr },
        })
      );
    }
  }

  console.log(`Found ${updates.length} matches in DB. Running updates in chunks...`);
  
  // Run in chunks of 50
  const chunkSize = 50;
  let updatedCount = 0;
  for (let i = 0; i < updates.length; i += chunkSize) {
    const chunk = updates.slice(i, i + chunkSize);
    await Promise.all(chunk);
    updatedCount += chunk.length;
    console.log(`Updated ${updatedCount}/${updates.length}...`);
  }

  console.log(`Successfully updated ${updatedCount} abbreviations in the database!`);
}

run()
  .catch(console.error)
  .finally(async () => {
    if ('$disconnect' in prisma) {
      await (prisma as any).$disconnect();
    }
  });
