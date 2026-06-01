"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function StudentProfileEditClient() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/student/settings/edit/personal");
  }, [router]);

  return null;
}
