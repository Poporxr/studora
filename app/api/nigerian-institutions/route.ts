import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { checkApiRateLimit, getRateLimitIpKey } from "@/lib/api-rate-limit";

type InstitutionItem = Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getInstitutionItems(payload: unknown) {
  if (Array.isArray(payload)) {
    return payload.filter(isRecord);
  }

  if (!isRecord(payload)) {
    return [];
  }

  if (Array.isArray(payload.data)) {
    return payload.data.filter(isRecord);
  }

  if (Array.isArray(payload.institutions)) {
    return payload.institutions.filter(isRecord);
  }

  return [];
}

function getText(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function getInstitutionKey(institution: InstitutionItem) {
  return (
    getText(institution.code) ||
    getText(institution.shortName) ||
    getText(institution.short_name) ||
    getText(institution.acronym) ||
    getText(institution.name)
  );
}

function withMergedInstitutions(payload: unknown, institutions: InstitutionItem[]) {
  if (Array.isArray(payload)) {
    return institutions;
  }

  if (isRecord(payload) && Array.isArray(payload.data)) {
    return { ...payload, data: institutions };
  }

  if (isRecord(payload) && Array.isArray(payload.institutions)) {
    return { ...payload, institutions };
  }

  return { data: institutions };
}

export async function GET(request: Request) {
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:nigerian-institutions:${getRateLimitIpKey(request)}`,
    limit: 30,
    message: "Too many institution requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const [externalPayload, adminInstitutions] = await Promise.all([
    fetch(
      "https://nigerian-universities-mauve.vercel.app/api/v1/institutions?page=1&limit=100",
      {
        headers: {
          "X-API-Key": process.env.NEXT_PUBLIC_UNIVERSTIES_API_KEY!,
        },
      },
    )
      .then((response) => response.json())
      .catch(() => ({ data: [] })),
    prisma.institution.findMany({
      where: {
        deletedAt: null,
        isActive: true,
      },
      orderBy: { name: "asc" },
      select: {
        city: true,
        code: true,
        id: true,
        name: true,
        ownership: true,
        shortName: true,
        state: true,
        type: true,
        website: true,
      },
    }),
  ]);

  const mergedInstitutions = getInstitutionItems(externalPayload);
  const seen = new Set(mergedInstitutions.map(getInstitutionKey).filter(Boolean));

  for (const institution of adminInstitutions) {
    const item = {
      ...institution,
      source: "studora-admin",
    };
    const key = getInstitutionKey(item);

    if (key && !seen.has(key)) {
      mergedInstitutions.push(item);
      seen.add(key);
    }
  }

  return NextResponse.json(
    withMergedInstitutions(externalPayload, mergedInstitutions),
  );
}
