import { AdviserJob, AdviserJobDetail } from "../navigation/types";

export const OVERDUE_COLOR = "#C2410C";

const STATUS_COLORS = {
  open: { bg: "#E6EBF3", fg: "#3B4A66" },
  completed: { bg: "#E3F4EA", fg: "#1F7A4D" },
};

export const statusColors = (job: Pick<AdviserJob, "completedDate">) =>
  job.completedDate ? STATUS_COLORS.completed : STATUS_COLORS.open;

// jobStatus.progress as a whole percentage from 0 to 100, or null without a status
export const progressPercent = (job: Pick<AdviserJob, "jobStatus">) => {
  const progress = job.jobStatus?.progress;
  if (progress == null || !isFinite(progress)) return null;
  return Math.min(100, Math.max(0, Math.round(progress)));
};

const pad = (n: number) => String(n).padStart(2, "0");

// "10/12/2026". A timestamp with a zone ("...Z" or "+11:00") is shown as the phone's
// local day; a plain date or local time is read from the string so the zone can't shift it.
export const formatDay = (iso: string | null) => {
  if (!iso) return "-";
  if (/T.*(Z|[+-]\d\d:?\d\d)$/i.test(iso)) {
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    }
  }
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

// "7 Nov"
export const formatQueryTime = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short" });

export const queryCountText = (n: number) => `${n} ${n === 1 ? "query" : "queries"}`;

// Newest job first
export const sortJobs = (jobs: AdviserJob[]) =>
  [...jobs].sort((a, b) =>
    (b.jobNo ?? "").localeCompare(a.jobNo ?? "", undefined, { numeric: true })
  );

// "JN001 · Annual return", or whichever of the two the job has
export const jobTitle = (job: Pick<AdviserJobDetail, "jobNo" | "jobName">) =>
  [job.jobNo, job.jobName].filter(Boolean).join(" · ");
