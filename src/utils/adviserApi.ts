// Adviser dashboard calls to the AdviserDashboard endpoints.
// Endpoints switched on in ADVISER_MOCKS (devFlags.ts) return dummy data instead.
import Constants from "expo-constants";
import {
  AdviserAccountsSummary,
  AdviserBadgeCounts,
  AdviserInvestmentOverview,
  AdviserJobComment,
  AdviserJobDetail,
  AdviserJobList,
  AdviserJobSummary,
  JobPhase,
} from "../navigation/types";
import { ADVISER_MOCKS } from "./devFlags";
import {
  mockAddJobComment,
  mockBadgeCounts,
  mockJobDetail,
  mockJobs,
} from "./adviserMocks";

const apiBaseUrl = Constants.expoConfig?.extra?.apiBaseUrl as string;

// Short delay so loading states show while using dummy data
const mock = <T>(data: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(data), 400));

const getJson = async <T>(path: string, authToken: string): Promise<T | null> => {
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!response.ok) {
      console.error(`GET ${path} failed: ${response.status}`);
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error(`GET ${path} failed:`, error);
    return null;
  }
};

const PHASES: Record<string, JobPhase> = {
  notstarted: "notStarted",
  inprogress: "inProgress",
  lodged: "lodged",
};

// The server types phase as a plain string, so accept "NotStarted", "not_started" etc.
// A stage with an unknown phase isn't counted in any tile.
const normaliseJobSummary = (data: AdviserJobSummary): AdviserJobSummary => ({
  ...data,
  stages: data.stages.map((stage) => {
    const phase = PHASES[String(stage.phase).toLowerCase().replace(/[^a-z]/g, "")];
    if (!phase) console.warn(`Unknown job stage phase "${stage.phase}" for ${stage.code}`);
    return { ...stage, phase };
  }),
});

// Leave financialYearId out to get the year the server treats as current
export const getAdviserJobSummary = async (
  authToken: string,
  financialYearId: number | null
): Promise<AdviserJobSummary | null> => {
  const data = await getJson<AdviserJobSummary>(
    financialYearId == null
      ? "/AdviserDashboard/JobSummary"
      : `/AdviserDashboard/JobSummary/${financialYearId}`,
    authToken
  );
  return data ? normaliseJobSummary(data) : null;
};

export const getAdviserInvestmentOverview = (
  authToken: string
): Promise<AdviserInvestmentOverview | null> =>
  getJson("/AdviserDashboard/InvestmentOverview", authToken);

// Every account in the practice, with filter counts and each account's lastViewedAt
export const getAdviserAccounts = (
  authToken: string
): Promise<AdviserAccountsSummary | null> =>
  getJson("/AdviserDashboard/AccountsSummary", authToken);

// Records that the adviser opened this account, for Recently viewed. The server answers
// true or false; a failure is only logged, since it mustn't stop the account opening.
export const markAccountViewed = async (authToken: string, accountId: string) => {
  const path = `/AdviserDashboard/ViewAccount/${encodeURIComponent(accountId)}`;
  // getJson already logs a failed request
  const recorded = await getJson<boolean>(path, authToken);
  if (recorded === false) console.warn(`GET ${path} returned false`);
};

// Every open job in the practice. The paths are from the draft spec; check them
// against the backend when it ships.
export const getAdviserJobs = (authToken: string): Promise<AdviserJobList | null> =>
  ADVISER_MOCKS.jobs ? mock(mockJobs()) : getJson("/AdviserJobs", authToken);

export const getAdviserJobDetail = (
  authToken: string,
  jobId: string
): Promise<AdviserJobDetail | null> =>
  ADVISER_MOCKS.jobs
    ? mock(mockJobDetail(jobId))
    : getJson(`/AdviserJobs/${encodeURIComponent(jobId)}`, authToken);

// Returns the saved comment, or null if it couldn't be saved
export const addAdviserJobComment = async (
  authToken: string,
  jobId: string,
  text: string
): Promise<AdviserJobComment | null> => {
  if (ADVISER_MOCKS.jobs) return mock(mockAddJobComment(jobId, text));
  const path = `/AdviserJobs/${encodeURIComponent(jobId)}/Comments`;
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) {
      console.error(`POST ${path} failed: ${response.status}`);
      return null;
    }
    return (await response.json()) as AdviserJobComment;
  } catch (error) {
    console.error(`POST ${path} failed:`, error);
    return null;
  }
};

export const getAdviserBadgeCounts = (
  authToken: string
): Promise<AdviserBadgeCounts | null> =>
  ADVISER_MOCKS.badgeCounts
    ? mock(mockBadgeCounts)
    : getJson("/AdviserDashboard/BadgeCounts", authToken);
