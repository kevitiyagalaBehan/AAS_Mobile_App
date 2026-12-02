import { AdviserJob, JobPriority } from "../navigation/types";

export const PRIORITIES: JobPriority[] = ["High", "Medium", "Low"];

export const PRIORITY_COLORS: Record<JobPriority, { bg: string; fg: string }> = {
  High: { bg: "#FDEBE1", fg: "#B4441C" },
  Medium: { bg: "#E6EBF3", fg: "#3B4A66" },
  Low: { bg: "#EEF0F3", fg: "#5A6478" },
};

export const OVERDUE_COLOR = "#C2410C";

// "2026-12-10" -> "10/12/2026", read from the string so the time zone can't shift the day
export const formatDay = (iso: string | null) => {
  if (!iso) return "-";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

// "7 Nov"
export const formatCommentTime = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short" });

// Newest task first, as in the design (TN011162 above TN011157)
export const sortJobs = (jobs: AdviserJob[]) =>
  [...jobs].sort((a, b) => b.taskNo.localeCompare(a.taskNo, undefined, { numeric: true }));
