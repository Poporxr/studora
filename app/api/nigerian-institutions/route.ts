// app/api/test-institutions/route.ts

import { NextResponse } from "next/server";

export async function GET() {
  const res = await fetch(
    "https://nigerian-universities-mauve.vercel.app/api/v1/institutions?page=1&limit=100",
    {
      headers: {
        "X-API-Key": process.env.NEXT_PUBLIC_UNIVERSTIES_API_KEY!,
      },
    }
  );

  const data = await res.json();

  return NextResponse.json(data);
}