import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

type StudentMetadataPayload = {
  matno?: string;
};

function normalize(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let payload: StudentMetadataPayload;

  try {
    payload = (await request.json()) as StudentMetadataPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const matno = normalize(payload.matno);

  if (!matno) {
    return NextResponse.json(
      { error: "Matric number is required." },
      { status: 400 },
    );
  }

  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);

    await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        ...user.publicMetadata,
        role: "student",
        onboardingComplete: false,
      },
      unsafeMetadata: {
        ...user.unsafeMetadata,
        matricNumber: matno,
        onboardingComplete: false,
      },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Could not update student profile metadata." },
      { status: 500 },
    );
  }
}
