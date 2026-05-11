import {
  MessageCircle,
  FolderKanban,
  School,
} from "lucide-react";

export const landingValueProps = [
  {
    title: "Resource feeds",
    description: "Find notes, past questions, handouts, and files in a feed that feels familiar.",
    icon: FolderKanban,
    tone: "bg-[var(--student-accent-soft)] text-[var(--student-accent)]",
  },
  {
    title: "Campus conversations",
    description: "Open posts, comment, react, save, and follow the people uploading useful materials.",
    icon: MessageCircle,
    tone: "bg-cyan-500/10 text-cyan-700",
  },
  {
    title: "All Nigerian universities",
    description: "Set up your school, department, level, and semester, then explore resources beyond your campus.",
    icon: School,
    tone: "bg-emerald-500/10 text-emerald-700",
  },
] as const;

export const landingProductPoints = [
  "A social feed for academic resources",
  "Personalized materials from your school and department",
  "Profiles, uploads, saves, downloads, comments, and reactions",
] as const;

export const landingStats = [
  { label: "Focus", value: "Resources" },
  { label: "Reach", value: "Nigeria" },
  { label: "Flow", value: "Feed + profiles" },
] as const;
