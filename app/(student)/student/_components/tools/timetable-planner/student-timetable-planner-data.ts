import { Activity } from "./student-timetable-planner-types";

export const DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const DAYS_FULL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const HOURS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
];

export const HOURS_OPTIONS = ["6 Hours", "8 Hours", "10 Hours", "12 Hours"];

export const ACTIVITY_COLORS = [
  {
    label: "Indigo",
    value: "#1d9bf0",
    bg: "bg-[var(--student-accent-soft)]",
    text: "text-[var(--student-accent)]",
  },
  {
    label: "Emerald",
    value: "#10b981",
    bg: "bg-emerald-100",
    text: "text-emerald-700",
  },
  {
    label: "Blue",
    value: "#3b82f6",
    bg: "bg-blue-100",
    text: "text-blue-700",
  },
  {
    label: "Amber",
    value: "#f59e0b",
    bg: "bg-amber-100",
    text: "text-amber-700",
  },
  {
    label: "Rose",
    value: "#f43f5e",
    bg: "bg-rose-100",
    text: "text-rose-700",
  },
  {
    label: "Violet",
    value: "#8b5cf6",
    bg: "bg-violet-100",
    text: "text-violet-700",
  },
];

export const SAMPLE_ACTIVITIES: Activity[] = [
  {
    id: "1",
    name: "Data Structures (Lecture)",
    days: ["Mon", "Wed"],
    startTime: "08:00",
    endTime: "10:00",
    color: "#1d9bf0",
  },
  {
    id: "2",
    name: "Mathematics Study",
    days: ["Mon", "Wed", "Fri"],
    startTime: "14:00",
    endTime: "16:00",
    color: "#10b981",
  },
  {
    id: "3",
    name: "CSC 203 Practical",
    days: ["Tue"],
    startTime: "13:00",
    endTime: "15:00",
    color: "#3b82f6",
  },
  {
    id: "4",
    name: "GPA Calculator Practice",
    days: ["Fri"],
    startTime: "11:00",
    endTime: "12:00",
    color: "#f59e0b",
  },
  {
    id: "5",
    name: "Personal Time & Exercise",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    startTime: "18:00",
    endTime: "19:00",
    color: "#f43f5e",
  },
];
