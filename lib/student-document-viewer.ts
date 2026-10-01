"use client";

export function openStudentDocument(resourceId: string) {
  window.dispatchEvent(new CustomEvent("studora:open-document", { detail: resourceId }));
}
