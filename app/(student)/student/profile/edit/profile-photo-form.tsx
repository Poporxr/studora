"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Cropper, { type Area } from "react-easy-crop";
import { updatePersonalProfile } from "./actions";
import { validateProfileImageFile } from "../../settings/edit/schema";
import { StudentAvatar } from "../../_components/student-avatar";
import { createCroppedImageFile } from "./crop-profile-image";

export function ProfilePhotoForm({
  imageUrl,
  name,
  initials,
}: {
  imageUrl: string;
  name: string;
  initials: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const objectUrl = useRef<string | null>(null);
  const [selection, setSelection] = useState<{
    file: File;
    url: string;
  } | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [savedPreview, setSavedPreview] = useState<string | null>(null);
  const savedUrl = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
    },
    [],
  );

  function clearSelection() {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setSelection(null);
    setArea(null);
    if (input.current) input.current.value = "";
  }
  function select(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = file.size === 0
      ? "This file is empty. Choose another photo."
      : validateProfileImageFile(file);
    setMessage("");
    if (validationError) {
      setError(validationError);
      event.target.value = "";
      return;
    }
    clearSelection();
    objectUrl.current = URL.createObjectURL(file);
    setSelection({ file, url: objectUrl.current });
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    setError("");
  }
  async function save() {
    if (!selection || !area || pending) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const file = await createCroppedImageFile({
        fileName: selection.file.name,
        imageSrc: selection.url,
        mimeType: selection.file.type,
        pixelCrop: area,
      });
      const validationError = validateProfileImageFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }
      const form = new FormData();
      form.set("payload", "{}");
      form.set("profileImage", file);
      const result = await updatePersonalProfile(
        { status: "idle", message: "" },
        form,
      );
      if (result.status !== "success") {
        setError(result.fieldErrors?.profileImage ?? result.message);
        return;
      }
      if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
      savedUrl.current = URL.createObjectURL(file);
      setSavedPreview(savedUrl.current);
      clearSelection();
      setMessage("Profile photo saved.");
      router.refresh();
    } catch {
      setError(
        "Your photo could not be saved. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section
      aria-labelledby="photo-title"
      aria-busy={pending}
      className="rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] p-4 sm:p-5"
    >
      <h2 id="photo-title" className="font-bold">
        Profile photo
      </h2>
      <p
        id="photo-hint"
        className="mt-1 text-sm text-[var(--student-text-muted)]"
      >
        Choose a JPG, PNG, or WebP up to 5 MB. Photos are reviewed before
        appearing on your profile.
      </p>
      <div className="mt-4 flex items-center gap-4">
        {savedPreview ? (
          <Image
            src={savedPreview}
            alt="Saved profile photo"
            width={64}
            height={64}
            unoptimized
            className="h-16 w-16 rounded-full object-cover"
          />
        ) : (
          <StudentAvatar
            name={name}
            initials={initials}
            imageUrl={imageUrl}
            size={64}
          />
        )}
        <div className="min-w-0">
          <label htmlFor="profile-photo" className="text-sm font-semibold">
            Choose photo
          </label>
          <input
            ref={input}
            id="profile-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={pending}
            onChange={select}
            aria-describedby="photo-hint photo-status"
            aria-invalid={!!error}
            className="mt-2 block w-full text-xs file:mr-2 file:rounded-full file:border-0 file:px-3 file:py-2"
          />
        </div>
      </div>
      {selection && (
        <div className="mt-5 space-y-3">
          <p className="text-sm text-[var(--student-text-muted)]">
            Drag to position your photo, then adjust the zoom.
          </p>
          <div
            className={`relative h-64 overflow-hidden rounded-xl bg-black ${pending ? "pointer-events-none" : ""}`}
          >
            <Cropper
              image={selection.url}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
              mediaProps={{
                onError: () => {
                  setArea(null);
                  setError("This image could not be opened. Choose another photo.");
                },
              }}
            />
          </div>
          <label className="flex items-center gap-3 text-sm">
            Zoom
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              disabled={pending}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="min-w-0 flex-1"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                clearSelection();
                setError("");
              }}
              className="rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={pending || !area}
              className="min-h-10 rounded-full bg-[var(--student-text)] px-4 py-2 text-sm font-semibold text-[var(--student-surface)] disabled:opacity-40"
            >
              {pending ? "Saving photo…" : "Save photo"}
            </button>
          </div>
        </div>
      )}
      <p
        id="photo-status"
        role={error ? "alert" : "status"}
        className={`mt-3 text-sm ${error ? "text-red-600 dark:text-red-400" : "text-[var(--student-text-muted)]"}`}
      >
        {pending ? "Saving and reviewing your photo…" : error || message}
      </p>
    </section>
  );
}
