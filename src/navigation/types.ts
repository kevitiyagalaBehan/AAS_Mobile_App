import { RouteProp } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { ReactNode } from "react";

export type AuthContextType = {
  userData: LoginResponse | null;
  setUserData: React.Dispatch<React.SetStateAction<LoginResponse | null>>;
  currentUserName: string | null;
  setCurrentUserName: React.Dispatch<React.SetStateAction<string | null>>;
  currentAccountName: string | null;
  setCurrentAccountName: React.Dispatch<React.SetStateAction<string | null>>;
  entityAccounts: AccountEntity[];
  setEntityAccounts: React.Dispatch<React.SetStateAction<AccountEntity[]>>;
  loggedInUser: LinkedUsers | null;
  setLoggedInUser: (user: LinkedUsers | null) => void;
  pendingNavigation: PendingNavigation;
  setPendingNavigation: (nav: PendingNavigation) => void;
  // The client account an adviser has opened, or null on the adviser dashboard
  viewingClient: ViewingClient | null;
  setViewingClient: React.Dispatch<React.SetStateAction<ViewingClient | null>>;

  resetAuthState: () => void;
};

export type AuthProviderProps = {
  children: ReactNode;
};

// Root Stack Navigation
export type RootStackParamList = {
  Login: undefined;
  PinLogin: undefined;
  // Offered after every password login to pick a quick-login method for this device.
  LoginMethodSetup: undefined;
  // "afterLogin" continues into the app when done; "settings" goes back to the drawer.
  PinSetup: { mode: "afterLogin" | "settings" };
  // Either a Documents server path (exchanged via getDocumentViewUrl) or a direct PDF url
  PdfViewer: { title: string } & ({ path: string } | { url: string });
  // memberName opens on that member's tab
  ContributionCapDetail: { memberName?: string } | undefined;
  MemberBalanceDetail: { memberName?: string } | undefined;
  PensionDetail: { memberName?: string } | undefined;
  Other: { screen?: string; params?: object };
  Family: { screen?: string; params?: object };
  Adviser: { screen?: string; params?: object } | undefined;
};

// Bottom Tab Navigation
export type BottomTabParamListAdviser = {
  AdviserHome: undefined;
  AdviserAccounts: undefined;
  AdviserJobs: undefined;
  AdviserQueries: undefined;
  AdviserInbox: undefined;
};

export type BottomTabParamListOther = {
  HomeOther: { authToken: string; accountId: string };
  Portfolio: undefined;
  Super: undefined;
  // In place of Super when an adviser has opened the account
  Jobs: undefined;
  Documents: undefined;
  ESigning: { authToken: string; accountId: string };
};

export type BottomTabParamListFamily = {
  HomeFamily: { authToken: string; accountId: string };
  Portfolio: undefined;
  // Only when an adviser has opened the account
  Jobs: undefined;
  ESigning: { authToken: string; accountId: string };
};

// Drawer Navigation
export type DrawerParamListOther = {
  MainTabs: { authToken: string; accountId: string };
  PersonalDetails: undefined;
  Details: undefined;
  Transactions: undefined;
  Inbox: undefined;
};

export type AdviserJobsStackParamList = {
  // accountId lists that account's jobs, on the Jobs tab of an opened client
  AdviserJobList: { accountId?: string } | undefined;
  AdviserJobDetail: { jobId: string };
};

export type DrawerParamListAdviser = {
  MainTabs: undefined;
};

export type DrawerMenuItem = {
  label: string;
  icon: string;
  screen: string;
  // Set when the item opens a bottom tab inside MainTabs rather than a drawer screen
  tab?: string;
};

export type DrawerParamListFamily = {
  MainTabs: { authToken: string; accountId: string };
  Inbox: undefined;
};

export type InboxStackParamList = {
  InboxList: { authToken: string; accountId: string };
  InboxDetail: { queryId: string; title: string };
  NewMessage: undefined;
};

export type InboxStackNavigationProp<T extends keyof InboxStackParamList> =
  StackNavigationProp<InboxStackParamList, T>;

export type InboxRouteProp<T extends keyof InboxStackParamList> = RouteProp<
  InboxStackParamList,
  T
>;

export type SubScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  "Other" | "Family"
>;

export type PendingNavigation = {
  userType: "Family" | "Other";
  screen: string;
  params: any;
} | null;

export type Props = {
  refreshing: boolean;
  refreshTrigger: number;
};

export type NavigationProps = {
  replace: (screen: string) => void;
};

export type InboxNotificationActionData = {
  Subject: string;
  MessageId: string;
};

export interface ClientAccountDetails {
  superFundName: string;
}

export interface LinkedUsers {
  fullName: string;
  isCurrent: boolean;
  //assignedAccount: string;
  assignedAccountType?: string;
  emailAddress?: string;
  role?: string;
  userId?: string;
}

// Which layout the user gets. "Adviser" covers all practice staff (Adviser, Paraplanner,
// Client Services). Everyone else is a client and is routed by accountType.
export type UserRole = "Client" | "Adviser";

export interface LoginResponse {
  authToken: string;
  // Advisers don't open a single account at login, so these can be empty for them
  accountId: string;
  accountType: string;
  // Role exactly as the server sent it, e.g. "Paraplanner", for later per-role rules
  role: string | null;
  userRole: UserRole;
  firstName: string | null;
}

// Sent with login, PIN login, PIN setup and device registration.
export interface DeviceInfo {
  deviceId: string;
  platform: string;
  osVersion: string;
  deviceModel: string;
  appVersion: string;
  buildNumber: string;
  pushToken: string | null;
}

// The logged-in user's practice, returned by both logins and cached for the login screens.
export interface PracticeInfo {
  practiceId: number;
  practiceBrand: string | null;
  practiceName: string | null;
  logoUrl: string | null;
  logoVersion: string | null;
}

export type LoginResult =
  | { success: true; login: LoginResponse; practice: PracticeInfo | null }
  | { success: false; message: string };

export type RegisterPinResult =
  | { success: true; deviceToken: string }
  | { success: false; message: string };

export type RevokePinResult =
  | { success: true }
  | { success: false; message: string };

export type RegisterBiometricResult =
  | { success: true; biometricToken: string }
  | { success: false; message: string };

export type RevokeBiometricResult = RevokePinResult;

// biometric_disabled_code values from the server. Kept as a string so a new code doesn't break parsing.
export type BiometricDisabledCode =
  | "invalid_token"
  | "device_mismatch"
  | "revoked"
  | "expired"
  | "user_inactive"
  | (string & {});

export type BiometricLoginResult =
  | { status: "success"; login: LoginResponse; practice: PracticeInfo | null }
  | { status: "disabled"; message: string; code: BiometricDisabledCode | null }
  | { status: "error"; message: string };

export interface ClientProfile {
  companyID: string;
  contactNameFirst: string;
  contactNameLast: string;
  // "mailling" is the API's spelling
  maillingAddress1: string;
  maillingAddress2: string;
  maillingAddress3: string;
  superFundCode: string;
  superFundID: string;
  superFundName: string;
  userEmailAddress: string;
  userEmailPwd: string;
  userLevelName: string;
}

// pin_disabled_code values from the server. Kept as a string so a new code doesn't break parsing.
export type PinDisabledCode =
  | "blocked"
  | "device_not_found"
  | "expired"
  | "locked"
  | "user_inactive"
  | "user"
  | (string & {});

export type PinLoginResult =
  | {
      status: "success";
      login: LoginResponse;
      newDeviceToken: string | null;
      practice: PracticeInfo | null;
    }
  | { status: "invalid"; message: string; remainingAttempts: number | null }
  | { status: "disabled"; message: string; code: PinDisabledCode | null }
  | { status: "error"; message: string };

export interface AssetAllocationSummary {
  assetCategory: string;
  assetClass: string;
  marketValue: number;
  marketPercentage: number;
  order: number;
}

export interface AssetClass {
  assetClass: string;
  marketValue: number;
  percentage: number;
}

export interface AssetCategory {
  assetCategory: string;
  marketValue: number;
  percentage: number;
  assetClasses?: AssetClass[];
}

export interface PortfolioData {
  assetCategories: AssetCategory[];
  totalMarketValue: number;
  totalPercentage: number;
}

export interface ChartData {
  name: string;
  percentage: number;
  color: string;
  legendFontColor: string;
  legendFontSize: number;
}

export interface WindowSize {
  width: number;
  height: number;
}

export interface SuperFundDetails {
  dataDownDate: string;
  year: number;
  clientTotal: number;
}

export interface TopTenInvestmentDetails {
  code: string;
  description: string;
  quantity: number;
  value: number;
  percentage: number;
}

export interface TopTenInvestmentDetailsFamily {
  code: string;
  id: string;
  owner: string;
  marketValue: number;
  marketPercentage: number;
}

export type PortfolioItem = {
  year: number;
  value: number;
  dataDownDate: string;
};

// Selected item when clicking on a bar
export type SelectedData = {
  clientTotal: number;
  dataDownDate: string;
  year: number;
};

export interface FinancialYear {
  endDate: string;
  financialYear: string;
  id: string;
  isCurrent: boolean;
  startDate: string;
}

export interface ContributionCap {
  accountName: string;
  financialYear: FinancialYear;
  members: {
    age: number;
    birthDate: string;
    concessionalAvailable: number;
    concessionalMaximum: number;
    concessionalPaidToDate: number;
    name: string;
    nonConcessionalAvailable: number;
    nonConcessionalMaximum: number;
    nonConcessionalPaidToDate: number;
  }[];
}

export interface ContributionTransaction {
  amount: number;
  classification: string;
  date: string;
  id: string;
  type: string;
}

// One entry per member. getContributionCapDetailed normalises keys to camelCase,
// since the API docs show PascalCase but the server may send either.
export interface ContributionCapDetailed {
  age: number;
  ageAsAt: string;
  birthDate: string;
  ccAvailable: number;
  ccMaximum: number;
  ccPaidToDate: number;
  companyId: string;
  contactName: string;
  contributionTransactions: ContributionTransaction[];
  email: string;
  id: string;
  memberName: string;
  memberRecordId: number;
  nccAvailable: number;
  nccMaximum: number;
  nccPaidToDate: number;
  platform: string;
}

// One row of pension limit figures: a single pension account, or the member's
// gross / PAYG tax / net totals
export interface PensionLimitFigures {
  description: string;
  drawdownsToDate: number;
  max: number;
  minimum: number;
  plan: number;
  remainingUntilMax: number;
  requiredForMinimum: number;
  requiredForPlan: number;
  taxFree: number;
}

// One entry per member. getPensionLimitMembers normalises keys to camelCase,
// since the API docs show PascalCase ("PAYGTax" becomes "paygTax").
export interface PensionLimitMember {
  memberId: number;
  memberName: string;
  grossDrawdowns: PensionLimitFigures;
  netDrawdowns: PensionLimitFigures;
  paygTax: PensionLimitFigures;
  pensionAccountSummary: PensionLimitFigures[];
}

export interface PensionLimitDetails {
  accountName: string;
  financialYear: FinancialYear;
  members: {
    age: number;
    birthDate: string;
    drawdownsToDate: number;
    maximumPensionAmount: number;
    minimumPaidToDate: number;
    minimumPensionAmount: number;
    name: string;
    remainingToMaximum: number;
    requiredForMinimum: number;
  }[];
}

export interface EstimatedMemberDetails {
  accumulation: number;
  memberName: string;
  pension: number;
  taxFree: number;
  taxableTaxed: number;
  taxableUntaxed: number;
}

export interface InvestmentPerformanceDetails {
  cumulativePercent: number;
  date: string;
}

export interface ForgotPassword {
  message: string;
  success: boolean;
}

export interface Comment {
  id: string;
  text: string;
  date: string;
  author: string;
}

export interface Inbox {
  id: string;
  title: string;
  lastCommentDate: string;
  comments: Comment[];
}

export interface AccountEntity {
  accountName: string;
  accountType: string;
  activePortfolio: string;
  id: string;
  tfn?: string;
  abn?: string;
}

export interface AccountIndividual {
  accountName: string;
  accountCode: string;
  dob: string;
  email: string;
  id: string;
  relationship: string;
}

export interface AccountListResponse {
  entities: AccountEntity[];
  individuals: AccountIndividual[];
}

export interface AccountOption {
  key: string;
  value: string;
  accountType: string;
}

export interface ConsolidateData {
  clientCode: string;
  clientId: string;
  clientName: string;
  entityType: string;
  portfolioPercentage: number;
  portfolioValue: number;
}

export interface ClientAccountDetails {
  superFundCode: string;
  superFundName: string;
  legalType: string;
  portfolioType: string;
  fundABN: string;
  soaDate: string;
  fundTFN: string;
  fundStartDate: string;
  trusteeName: string;
  jobType: string;
  reportTagName: string;
  adviserName: string;
  adviserNameLast: string;
}

export interface Signatory {
  esigningDetailId: string | null;
  esigningStatus: "Signed" | "Viewed" | null;
  signatoryEmail: string;
  signatoryName: string;
}

export interface DocumentFile {
  documentName: string;
  documentPath: string;
}

export interface EsignDocument {
  accountId: string;
  accountName: string;
  companyId: string;
  companyName: string;
  documentPath: string;
  documents: DocumentFile[];
  dueDate: string;
  esigningCode: string;
  esigningId: string;
  sentBy: string;
  sentDate: string;
  signatories: Signatory[];
  subject: string;
  tags: string;
}

export interface CashTransactions {
  balance: number;
  classification: string;
  credit: number | null;
  debit: number | null;
  holdingCode: string;
  holdingDescription: string;
  id: string;
  isDefault: boolean;
  transactionAmount: number;
  transactionDate: string;
  transactionDescription: string;
}

export interface Messages {
  commentCount: number;
  description: string;
  fileCount: number;
  fromPIMS: boolean;
  id: string;
  uploadedBy: string;
  uploadedById: string;
  uploadedByLevel: string;
  uploadedDate: number;
}

export interface Comments {
  author: string;
  comment: string;
  date: number;
  id: string;
  isCurrentUser: boolean;
  isFirst: boolean;
  userId: string;
}

export interface Investment {
  assetCategory: string;
  assetClass: string;
  bookCost: number;
  code: string;
  description: string;
  income: number;
  isDefaultCash: boolean;
  marketPercentage: number;
  marketTypeValue: string;
  marketValue: number;
  order: number;
  price: number;
  quantity: number;
  yield: number;
}

export interface Settings {
  column_BookCost: boolean;
  column_EstIncome: boolean;
  column_EstYield: boolean;
  column_GainLosses: boolean;
}

export interface InvestmentsResponse {
  investments: Investment[];
  settings: Settings;
}

export interface Relationships {
  id: string;
  masterAccountId: string;
  relationId: string;
  relationship: string;
}

export interface RelationshipResponse {
  accountCode: string;
  accountId: string;
  accountName: string;
  accountSource: string;
  accountType: string | null;
  email: string;
  emailRecipientType: string | null;
  id: string;
  mobile: string | null;
  relationships: Relationships[];
}

export interface Folders {
  name: string;
  lastModifiedDate: string | null;
  type: string;
  fileType: string | null;
}

export interface Documents {
  id: string;
  name: string;
  folder: string;
  fullPath: string;
  lastModified: string;
  extension: string;
  sizeText: string;
}

export interface NotifyRecipient {
  emailAddress: string;
  id: string;
  name: string;
  ref: string;
}

export interface UserRecipient {
  id: string;
  name: string;
  emailAddress: string;
}

export interface Attachment {
  DisplayName: string;
  FilePath: string;
  Id: string;
}

export interface InboxMessage {
  Description: string;
  Message: string;
  Date: string;
  UserId: string;
  Attachments: Attachment[];
}

// ---- Adviser dashboard (response shapes from the AdviserDashboard endpoints) ----

export interface AdviserFinancialYear {
  id: number;
  label: string;
}

// Which dashboard group a stage counts towards
export type JobPhase = "notStarted" | "inProgress" | "lodged";

export interface JobStage {
  code: string;
  name: string;
  phase: JobPhase;
  sortOrder: number;
}

export interface JobTypeSummary {
  jobTypeName: string;
  // Keyed by JobStage.code
  stageCounts: Record<string, number>;
  total: number;
}

export interface AdviserJobSummary {
  financialYear: AdviserFinancialYear;
  availableFinancialYears: AdviserFinancialYear[];
  stages: JobStage[];
  jobTypes: JobTypeSummary[];
}

export interface EntityTypeSummary {
  entityType: string;
  clientCount: number;
  totalBalance: number;
  averageBalance: number;
}

export interface PortfolioCheck {
  checkKey: string;
  label: string;
  clientCount: number;
}

export interface AdviserTopInvestment {
  investmentCode: string;
  investmentName: string | null;
  marketValue: number;
  clientCount: number;
  averageValue: number;
}

export interface AdviserInvestmentOverview {
  asAtDate: string;
  fundsUnderManagement: number;
  portfolioClients: number;
  averageBalance: number;
  entityTypes: EntityTypeSummary[];
  portfolioChecks: PortfolioCheck[];
  topTenInvestments: AdviserTopInvestment[];
}

export interface AdviserBadgeCounts {
  unreadNotifications: number;
  unansweredQueries: number;
  unreadInbox: number;
}

// ---- Adviser accounts (response shape from GET /AdviserDashboard/AccountsSummary) ----

export type AccountFlagSeverity = "info" | "warning" | "danger";

// Badges under the balance. The server doesn't send these yet.
export interface AdviserAccountFlag {
  type: string;
  label: string;
  severity: AccountFlagSeverity;
}

export interface AdviserAccount {
  accountId: string;
  accountCode: string | null;
  accountName: string;
  accountType: string;
  clientNames: string | null;
  balance: number | null;
  cashBalance: number | null;
  // When this adviser last opened the account; fills Recently viewed
  lastViewedAt: string | null;
  practiceId: string | null;
  practiceName: string | null;
  flags?: AdviserAccountFlag[];
}

export interface AdviserAccountFilter {
  key: string;
  label: string;
  count: number | null;
}

// Every account in the practice in one response; the app searches and filters locally
export interface AdviserAccountsSummary {
  totalAccounts: number;
  fundsUnderManagement: number;
  filters: AdviserAccountFilter[];
  items: AdviserAccount[];
}

// An account the adviser has opened in the client layout
export type ViewingClient = Pick<
  AdviserAccount,
  "accountId" | "accountName" | "accountType" | "clientNames"
>;

// ---- Adviser jobs (response shapes from the /Jobs endpoints) ----

export interface JobStatus {
  label: string;
  progress: number;
}

export interface AdviserJob {
  jobId: string;
  jobNo: string;
  jobName: string;
  jobDescription: string | null;
  accountId: string;
  accountName: string;
  accountNo: string | null;
  // Picks the client layout for "View portfolio"
  accountType: string | null;
  assignedTo: string | null;
  practiceName: string | null;
  financialYear: AdviserFinancialYear | null;
  jobStatus: JobStatus | null;
  startDate: string | null;
  dueDate: string | null;
  completedDate: string | null;
  // From the server, so the app doesn't depend on the device clock
  isOverdue: boolean;
  openQueryCount: number;
  closedQueryCount: number;
}

// GET /Jobs/JobList/All, /FY/{FY}, /Account/{accountId} and /Account/{accountId}/FY/{FY}.
// financialYear is the year asked for; it may be empty for the All lists.
export interface AdviserJobList {
  count: number;
  financialYear: AdviserFinancialYear | null;
  practiceName: string | null;
  items: AdviserJob[];
}

export interface AdviserJobQuery {
  queryId: string;
  subject: string | null;
  query: string | null;
  author: string | null;
  createdAt: string;
  status: string | null;
  isMine: boolean;
}

// GET /Jobs/JobData/{jobId}
export interface AdviserJobDetail
  extends Omit<AdviserJob, "openQueryCount" | "closedQueryCount"> {
  // Optional in the response; missing means none
  queries?: AdviserJobQuery[];
}
