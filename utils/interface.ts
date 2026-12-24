import type { ComponentType, ReactNode, SVGProps } from "react";
import type { Session, User as BetterAuthUser } from "better-auth";
import type { SimpleIcon } from "simple-icons";
import type { useProgress as useNativeProgress } from "@gorth-com/primitive/cores/progress/next";
import type { database } from "@/database";
import type { adminServices } from "@/utils/constant";
import type { DisplayNameFormat, UserRole } from "@/utils/formatter";
import type {
  VerificationSource,
  VerificationType,
} from "@/lib/auth/client/flow";
import type { FileKind } from "@/features/dashboard/admin/file-manager/_components/data";
import type { CardiacRhythm } from "@/features/dashboard/admin/patient-monitoring/_components/data";
import type {
  EcgLead,
  TrendKind,
} from "@/features/dashboard/admin/patient-monitoring/_components/use-patient-vital-series";
import type { WaveformKind } from "@/features/dashboard/admin/patient-monitoring/_components/vital-waveform";
import type { User } from "@/schemas/user";

// Request, pagination and mutation

export interface FileManagerPageProps {
  searchParams: Promise<{ view?: string | string[] }>;
}

export interface Pagination {
  page: number;
  limit: number;
}

export interface PageRequest extends Pagination, Record<string, unknown> {
  search?: string;
}

export interface SortedPageRequest<SortBy extends string> extends PageRequest {
  sortBy?: SortBy;
  sortOrder?: "asc" | "desc";
}

export interface PageResult<Item> extends Pagination {
  items: Item[];
  total: number;
}

export interface UpdateRequest<Payload> {
  id: string;
  payload: Payload;
}

export interface SearchRequest {
  q: string;
}

// Identity, profiles and sessions

export interface AuthUser {
  id: string;
  name: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  image?: string | null;
  role: UserRole;
  emailVerified?: boolean;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
}

export interface NavigationUser extends Pick<
  AuthUser,
  "name" | "email" | "role"
> {
  avatar: string;
}

export interface AuthContextProps {
  account: AuthUser | null;
  sessionCreatedAt: Date | string | null;
  loading: boolean;
  error: Error | null;
  authenticated: boolean;
  refresh: () => Promise<void>;
  login: (returnTo?: string) => void;
  register: (returnTo?: string) => void;
  logout: (returnTo?: string) => Promise<void>;
}

export interface RouteSession {
  user?: {
    id?: string;
    role?: string;
  };
}

export interface SessionSummary {
  id: string;
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccountSession extends SessionSummary {
  token: string;
}

export interface AdminSession extends SessionSummary {
  userName: string;
  userEmail: string;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface BrowserAccount {
  sessionId: string;
  user: { id: string; name: string; email: string; image?: string | null };
  active: boolean;
}

export interface SignOutRouteRequest {
  cookie?: string | null;
  origin: string;
}

export interface PendingVerification {
  email: string;
  type: VerificationType;
  source: VerificationSource;
  redirect: string;
  oauthQuery: string;
  verifiedOtp: string | null;
}

export interface ProfileNameValues {
  firstName: string;
  lastName: string;
  username: string;
}

export interface AccountProfileDefaults extends ProfileNameValues {
  nameFormat: DisplayNameFormat;
  email: string;
  image: string;
}

export interface AdminUser extends User {
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  banned: boolean;
  banExpires: string | null;
  banReason: string | null;
}

export interface AdminUsersRequest extends SortedPageRequest<
  "name" | "email" | "role" | "state" | "createdAt" | "updatedAt"
> {
  state?: "verified" | "unverified" | "banned";
  role?: AdminUser["role"];
}

export interface AdminUserPayload {
  firstName: string;
  lastName: string;
  username: string;
  name: string;
  email: string;
  image?: string | null;
  role: AdminUser["role"];
  emailVerified: boolean;
  banned: boolean;
  banExpires?: string | null;
  banReason?: string | null;
  password: string;
}

export type AdminUserPatch = Partial<AdminUserPayload>;

export interface UserFormState extends Omit<
  AdminUserPayload,
  "image" | "banExpires" | "banReason"
> {
  image: string;
  banExpires: string;
  banReason: string;
}

export interface UploadedProfileImage {
  assetId: string;
  path: string;
  url: string;
}

// OAuth clients, resources and audit

export interface SsoApplication {
  commerceApplication?: string | null;
  /** Returned only once by client creation; never by list/get. */
  clientSecret?: string;
  id: string;
  clientId: string;
  centrallyManaged?: boolean;
  name: string;
  environment?: "local" | "production";
  description: string | null;
  homepageUrl: string | null;
  icon: string | null;
  redirectUris: string[];
  backchannelLogoutUri?: string | null;
  clientCredentialsScopes?: string[];
  postLogoutRedirectUris: string[];
  scopes: string[];
  grantTypes: string[];
  responseTypes: string[];
  public: boolean;
  requirePKCE: boolean;
  tokenEndpointAuthMethod: string;
  skipConsent: boolean;
  disabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SsoApplicationPayload extends Omit<
  SsoApplication,
  | "id"
  | "clientId"
  | "clientSecret"
  | "centrallyManaged"
  | "createdAt"
  | "updatedAt"
  | "description"
  | "homepageUrl"
  | "icon"
> {
  clientId?: string;
  description?: string | null;
  homepageUrl?: string | null;
  icon?: string | null;
}

export interface SsoApplicationsRequest extends SortedPageRequest<
  "name" | "clientId" | "homepageUrl" | "state" | "updatedAt"
> {
  status?: "enabled" | "disabled";
}

export interface SsoApplicationFormState extends Omit<
  SsoApplication,
  "clientSecret" | "centrallyManaged" | "createdAt" | "updatedAt"
> {
  environment: NonNullable<SsoApplication["environment"]>;
  description: string;
  homepageUrl: string;
  icon: string;
  backchannelLogoutUri: string;
  clientCredentialsScopes: string[];
}

export interface SsoApplicationContext {
  id: string;
  name: string;
  homepageUrl: string | null;
}

export interface OAuthClientEnvironment {
  requirePKCE?: boolean | null;
  clientCredentialsScopes?: string[];
  tokenEndpointAuthMethod?: string | null;
  environment?: "local" | "production";
  homepageUrl?: string | null;
  redirectUris: string[];
  postLogoutRedirectUris?: string[] | null;
  backchannelLogoutUri?: string | null;
}

export interface RegisteredClientPolicy {
  uri?: string | null;
  redirectUris: string[];
  postLogoutRedirectUris?: string[] | null;
  backchannelLogoutUri?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface DirectoryClient {
  clientId: string;
  uri: string | null;
  disabled: boolean | null;
  referenceId: string | null;
  scopes: string[] | null;
  grantTypes?: string[] | null;
  clientCredentialsScopes?: string[];
  metadata: unknown;
}

export interface DirectoryResource {
  identifier: string;
  disabled: boolean;
  allowedScopes?: string[] | null;
  dpopBoundAccessTokensRequired?: boolean | null;
  metadata: unknown;
}

export interface Credential {
  id: string;
  clientId: string;
  secret: string;
}

export interface OAuthTimeout {
  url: string;
  expiresAt: number;
}

export interface OAuthResource {
  id: string;
  identifier: string;
  name: string;
  accessTokenTtl: number | null;
  refreshTokenTtl: number | null;
  signingAlgorithm: string | null;
  signingKeyId: string | null;
  allowedScopes: string[] | null;
  dpopBoundAccessTokensRequired: boolean;
  disabled: boolean;
  createdAt: string;
  updatedAt: string;
  policyVersion: number;
  application: string | null;
  serviceKey?: string | null;
  environment: NonNullable<SsoApplication["environment"]> | null;
  description: string | null;
}

export interface PlatformApplication {
  id: string;
  clientId: string;
  application: string | null;
  enabled: boolean;
  machineEnabled: boolean;
  sortOrder: number;
}

export type PlatformApplicationChange =
  | { sync: true }
  | { before: string[]; after: string[] }
  | { id: string; enabled?: boolean; machineEnabled?: boolean };

export interface OAuthResourcePayload extends Omit<
  OAuthResource,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "policyVersion"
  | "application"
  | "serviceKey"
  | "environment"
  | "description"
  | "signingAlgorithm"
> {
  application?: string | null;
  serviceKey?: string | null;
  environment?: NonNullable<OAuthResource["environment"]>;
  description?: string | null;
  signingAlgorithm: "RS256" | "PS256" | "ES256" | "ES512" | "EdDSA" | null;
}

export interface OAuthResourceFormState extends Omit<
  OAuthResourcePayload,
  | "application"
  | "serviceKey"
  | "environment"
  | "description"
  | "accessTokenTtl"
  | "refreshTokenTtl"
  | "signingAlgorithm"
  | "signingKeyId"
  | "allowedScopes"
> {
  application: string;
  serviceKey: string;
  environment: NonNullable<OAuthResource["environment"]>;
  description: string;
  accessTokenTtl: string;
  refreshTokenTtl: string;
  signingAlgorithm: NonNullable<OAuthResourcePayload["signingAlgorithm"]> | "";
  signingKeyId: string;
  allowedScopes: string[];
  restrictScopes: boolean;
}

export interface OAuthResourcesRequest extends SortedPageRequest<
  "name" | "identifier" | "accessTokenTtl" | "state" | "updatedAt"
> {
  application?: string;
  status?: "enabled" | "disabled";
}

export interface OAuthResourceSeed {
  identifier: string;
  name: string;
  accessTokenTtl: number;
  allowedScopes: string[];
  metadata: {
    application: string;
    serviceKey?: string;
    environment?: OAuthClientEnvironment["environment"];
    managedBy: "database-seed";
  };
}

export interface OAuthConsent {
  id: string;
  clientId: string;
  clientName: string | null;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  referenceId: string | null;
  resources: string[] | null;
  scopes: string[];
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OAuthScopeRegistry {
  active: { revision: number; scopes: string[] };
  revisions: { revision: number; scopes: string[]; createdAt: string }[];
}

export interface AdminSecurityRequest extends PageRequest {
  userId?: string;
  clientId?: string;
  actorUserId?: string;
  outcome?: "success" | "failure";
  resourceType?: string;
  from?: string;
  to?: string;
}

export interface AdminAuditLog {
  id: string;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  action: string;
  outcome: "success" | "failure";
  resourceType: string | null;
  resourceId: string | null;
  requestId: string | null;
  phase: string | null;
  status: string | null;
  subjectUserId: string | null;
  clientId: string | null;
  createdAt: string;
}

export interface AuditActor {
  id: string;
  name?: string | null;
  email?: string | null;
}

export interface AdminAuditOperation {
  actor: AuditActor;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  requestId: string;
  subjectUserId?: string;
  clientId?: string;
}

export interface AuditContext {
  gorthAdminAudit?: AdminAuditOperation;
}

export interface Delegation {
  path: string;
  session: { session: Session; user: BetterAuthUser };
}

// Database adapters and storage

export interface DatabaseHandle {
  database: typeof database;
}

export interface ResourcePortRow extends Record<string, unknown> {
  identifier: string;
  metadata: { application?: string } | null;
}

export interface ResourcePortConnection {
  query<Row extends Record<string, unknown> = Record<string, unknown>>(
    statement: string,
    parameters?: unknown[],
  ): Promise<{ rows: Row[]; rowCount: number | null }>;
}

export interface ResourcePortLink extends Record<string, unknown> {
  resource_id: string;
}

// Layouts and presentation

export interface AuthLayoutProps {
  children: ReactNode;
  className?: string;
  description?: ReactNode;
  footer?: ReactNode;
  title: ReactNode;
}

export interface DashboardShellProps {
  children: ReactNode;
  section: "admin" | "user" | "vice" | "settings";
}

export interface LegalSection {
  title: string;
  content: ReactNode;
}

export interface LegalPageProps {
  description: string;
  lastUpdated: string;
  sections: LegalSection[];
  title: string;
}

export interface PreferenceNavItem {
  title: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export interface ContentSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

export interface IconDefaultProps extends SVGProps<SVGSVGElement> {
  title?: string;
}

export interface BrandIconColorIds {
  royal: string;
  goldMetal: string;
  darkMetal: string;
  silverMetal: string;
}

export interface RenderAuthStateMeta {
  label: string;
  className: string;
}

export interface CurrencyOptions {
  currency?: string;
  locale?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  noDecimals?: boolean;
}

export type StartArgs = Parameters<
  ReturnType<typeof useNativeProgress>["start"]
>;

export type StopArgs = Parameters<ReturnType<typeof useNativeProgress>["stop"]>;

export interface ProgressOptions {
  keepUntilNavigation?: boolean;
  errorMessage?: string;
  errorTitle?: string;
  errorId?: string;
  onError?: (error: unknown) => void;
}

export interface ProgressValue {
  start: (...args: StartArgs) => boolean;
  stop: (...args: StopArgs) => void;
  pending: boolean;
  run: <T>(
    operation: () => T | Promise<T>,
    options?: ProgressOptions,
  ) => Promise<T | undefined>;
  finish: () => void;
  fail: (message: string) => void;
}

export interface ProgressController {
  pending: boolean;
  start: (owner: symbol, args: StartArgs) => boolean;
  stop: (owner: symbol, args: StopArgs) => boolean;
  fail: (owner: symbol, options: ProgressOptions) => boolean;
}

export interface ServiceOverviewProps {
  slug: (typeof adminServices)[number]["slug"];
}

export interface Role {
  role: string;
  group: string;
  accessLevel: string;
  users: number;
  permissionSets: string[];
  lastReview: string;
  owner: string;
  status: "Active" | "Needs review";
}

// Dashboard data and props

export interface InfrastructureEnvironment {
  domain: string;
  platform: {
    name: string;
    icon: SimpleIcon;
  };
  environment: "Expired" | "Production" | "Staging";
  status: "Online" | "Unhealthy";
  latency: string;
  uptime: string;
  server: string;
  countryCode: string;
  plan: string;
  resources: {
    cpu: number;
    ram: number;
    disk: number;
  };
}

export interface InfrastructureGroup {
  name: string;
  organization: string;
  rows: InfrastructureEnvironment[];
}

export interface FileManagerFolder {
  id: string;
  name: string;
  fileCount: number;
  size: string;
  updatedAt: string;
}

export interface FileManagerFile {
  id: string;
  name: string;
  kind: FileKind;
  size: string;
  owner: string;
  ownerInitials: string;
  modifiedAt: string;
  shared: boolean;
  starred: boolean;
}

export interface FileActionsProps {
  file: FileManagerFile;
  onToggleStar: () => void;
}

export interface PersonReference {
  name: string;
  role: string;
  initials: string;
}

export interface ProfileDocument {
  id: string;
  name: string;
  category: string;
  updatedAt: string;
  status: "Signed" | "Current";
  isRestricted: boolean;
}

export interface ProfileRecord {
  name: string;
  emailVerified: boolean;
  preferredName: string;
  legalName: string;
  pronouns: string;
  initials: string;
  avatar: string;
  engagementStatus: "Active";
  jobTitle: string;
  jobLevel: string;
  department: string;
  team: string;
  currentProject: string;
  workEmail: string;
  personalEmail: string;
  workPhone: string;
  workplace: string;
  timeZone: string;
  contractorId: string;
  startDate: string;
  engagementLength: string;
  employmentType: string;
  weeklyHours: string;
  schedule: string;
  contractingEntity: string;
  noticePeriod: string;
  dateOfBirth: string;
  address: string;
  emergencyContact: string;
  emergencyPhone: string;
  manager: PersonReference;
  bio: string;
  leavePolicy: string;
  annualLeaveAllowance: string;
  remainingLeave: string;
  carriedOverLeave: string;
  usedLeave: string;
  scheduledLeave: string;
  pendingLeaveRequests: string;
  leaveYear: string;
  nextLeave: string;
  lastWorkingDay: string;
  updatedBy: string;
  updatedAt: string;
  documents: ProfileDocument[];
}

export interface ProfileComponentProps {
  profile: ProfileRecord;
}

// Patient monitoring

export type PatientStatus = "alarm" | "stable";

export interface PatientEvent {
  label: string;
  time: string;
}

export interface SignalProfile {
  amplitude: number;
  phase: number;
  rhythm: CardiacRhythm;
}

export interface PatientRecord {
  age: number;
  alarm?: string;
  alarmDuration?: string;
  arterialMap: number;
  arterialPressure: string;
  bed: string;
  diagnosis: string;
  heartRate: number;
  id: string;
  map: number;
  name: string;
  nibp: string;
  recentEvents: PatientEvent[];
  respirationRate: number;
  sex: "F" | "M";
  signalProfile: SignalProfile;
  spo2: number;
  status: PatientStatus;
  temperature: string;
}

export interface VitalPoint {
  value: number;
}

export interface VitalWaveformProps {
  ariaLabel: string;
  compact?: boolean;
  data: VitalPoint[];
  domain: [number, number];
  kind: WaveformKind;
  showGrid: boolean;
}

export interface VitalTrendChartProps {
  ariaLabel: string;
  data: VitalPoint[];
  domain: [number, number];
  kind: TrendKind;
  ticks: number[];
}

export interface TrendDefinition {
  baseline: "arterialMap" | "heartRate" | "spo2";
  domain: [number, number];
  getVariation: (patient: PatientRecord) => number;
  phaseOffset: number;
  ticks: number[];
}

export interface PatientTrendSeriesOptions {
  kind: TrendKind;
  patient: PatientRecord;
}

export interface PatientWaveformSeriesOptions {
  compact?: boolean;
  kind: WaveformKind;
  lead?: EcgLead;
  patient: PatientRecord;
}

export interface PatientTrendsProps {
  patient: PatientRecord;
}

export interface PatientDetailProps {
  hasActiveAlarm: boolean;
  patient: PatientRecord;
}

export interface TraceRowProps {
  calibration?: string;
  kind: WaveformKind;
  label: string;
  lead?: EcgLead;
  patient: PatientRecord;
}

export interface PatientMonitoringProps {
  patients: PatientRecord[];
}

export interface PatientCardProps {
  active: boolean;
  acknowledged: boolean;
  onSelect: (id: string) => void;
  patient: PatientRecord;
}

export interface WaveformTemplate {
  beats: number;
  samples: readonly number[];
}

// Test fixtures

export interface LocalDataTableTestItem {
  id: string;
  name: string;
  status: string;
}
