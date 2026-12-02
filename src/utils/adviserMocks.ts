// Dummy adviser data for endpoints the backend hasn't built yet (see ADVISER_MOCKS in devFlags.ts).
import {
  AdviserBadgeCounts,
  AdviserJobComment,
  AdviserJobDetail,
  AdviserJobList,
} from "../navigation/types";
import badgeCounts from "../../docs/adviser-mocks/BadgeCounts.json";
import jobs from "../../docs/adviser-mocks/Jobs.json";
import jobDetails from "../../docs/adviser-mocks/JobDetails.json";

export const mockBadgeCounts: AdviserBadgeCounts = badgeCounts;

// Kept in memory so comments added while testing show up until the app restarts
const details = jobDetails as unknown as Record<string, AdviserJobDetail>;

export const mockJobs = (): AdviserJobList => {
  const list = jobs as AdviserJobList;
  return {
    ...list,
    items: list.items.map((job) => ({
      ...job,
      commentCount: details[job.jobId]?.comments?.length ?? job.commentCount,
    })),
  };
};

export const mockJobDetail = (jobId: string): AdviserJobDetail | null => details[jobId] ?? null;

export const mockAddJobComment = (jobId: string, text: string): AdviserJobComment | null => {
  const job = details[jobId];
  if (!job) return null;
  const comment: AdviserJobComment = {
    commentId: `c-${jobId}-${(job.comments?.length ?? 0) + 1}`,
    author: { userId: "me", name: "You", organisation: null },
    createdAt: new Date().toISOString(),
    text,
    isMine: true,
  };
  details[jobId] = { ...job, comments: [...(job.comments ?? []), comment] };
  return comment;
};
