export type Activity = {
  id: string;
  name: string;
  days: string[];
  startTime: string;
  endTime: string;
  color: string;
};

export type ViewMode = "weekly" | "daily";
