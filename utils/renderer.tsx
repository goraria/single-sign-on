import {type LucideIcon,Paperclip,MessageSquare,ListTodo,Flame,Tags,CalendarDays,Package,Hash,Boxes,DollarSign,ShoppingBag,ChevronUp,Minus,CircleDashed,CircleDot,CircleEllipsis} from "@gorth-com/primitive/cores/lucide";
import type {ColumnId,TaskTeam,TaskInsightLabel,TaskPriority} from "@/features/admin/kanban/components/types";
import type {ProductStatus} from "@/features/admin/products/data/data";
import { commerceBindingFormSchema } from "@/schemas/oauth-binding-form";
import { oauthSigningAlgorithms } from "@/utils/oauth";
import { cn } from "@gorth-com/primitive/cores/cn";
import { type ChartConfig } from "@gorth-com/primitive/base/chart";
import {
  CircleCheckIcon,
  AppWindow,
  ClipboardCheck,
  ClipboardList,
  Database,
  Eye,
  Globe,
  KeyRound,
  MonitorSmartphone,
  Pencil,
  Users,
  LoaderIcon,
  CircleAlertIcon,
  Clock3Icon,
  FileArchive,
  FileImage,
  FileText,
  File,
  FileChartColumn,
  Plane,
  Banknote,
  Droplet,
  History,
  Lightbulb,
  MoreHorizontal,
  QrCode,
  SendHorizontal,
  Smartphone,
  PackageCheck,
  PackageX,
  TriangleAlert,
  Truck,
  Ship,
} from "@gorth-com/primitive/cores/lucide";
import { type FileKind } from "@/features/admin/file-manager/data/data";
import { type Shipment } from "../features/admin/logistics/data/shipment-data";
import { type TrendKind } from "../features/admin/patient-monitoring/components/use-patient-vital-series";
import { type WaveformKind } from "@/features/admin/patient-monitoring/components/vital-waveform";

import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Ban,
  CheckCircle,
  Circle,
  CircleCheck,
  CircleOff,
  HelpCircle,
  Shield,
  ShieldCheck,
  Timer,
  User,
} from "@gorth-com/primitive/cores/lucide";
import { Badge } from "@gorth-com/primitive/base/badge";
import type { User as SsoUser } from "@/schemas/user";
import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_arrIncludes,
  filterFn_equalsString,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
} from "@gorth-com/primitive/cores/tanstack/table";
import type { AdminAuditLog, AdminSession, AdminStatistics, RenderAuthStateMeta } from "@/utils/interface";
import { formatDateTime } from "@/utils/formatter";
import { format } from "date-fns";
import type { AuditDateRange } from "@/schemas/audit-dates-form";
import type { FetcherError } from "@gorth-com/primitive/utils/fetcher";

// ======
// Renderer
// ======

export const userRoles = [
  {
    value: "user",
    label: "User",
    icon: User,
    className: "text-professional-first",
  },
  {
    value: "vice",
    label: "Vice",
    icon: ShieldCheck,
    className: "text-professional-second",
  },
  {
    value: "admin",
    label: "Admin",
    icon: Shield,
    className: "text-professional-third",
  },
  {
    value: "master",
    label: "Master",
    icon: Shield,
    className: "text-professional-fourth",
  },
] as const;
export const userStates = [
  { value: "verified", label: "Verified", icon: CheckCircle },
  { value: "unverified", label: "Unverified", icon: User },
  { value: "banned", label: "Banned", icon: Ban },
] as const;
export const applicationStates = [
  { value: "enabled", label: "Enabled", icon: CheckCircle },
  { value: "disabled", label: "Disabled", icon: Ban },
] as const;
export function getPlatformApplicationReadError(error: FetcherError) {
  if (error.code === "platform_application_unsupported" || error.status === 404) {
    return "Application management is unavailable for this resource";
  }
  if (error.status === 401 || error.status === 403) {
    return "Unable to read applications. Check service permissions.";
  }
  if (error.status === 422) {
    return "Application management is not configured for this resource";
  }
  return "Service unavailable";
}
export const taskStatuses = [
  { value: "backlog", label: "Backlog", icon: HelpCircle },
  { value: "todo", label: "Todo", icon: Circle },
  { value: "in progress", label: "In Progress", icon: Timer },
  { value: "done", label: "Done", icon: CircleCheck },
  { value: "canceled", label: "Canceled", icon: CircleOff },
] as const;
export const taskPriorities = [
  { value: "low", label: "Low", icon: ArrowDown },
  { value: "medium", label: "Medium", icon: ArrowRight },
  { value: "high", label: "High", icon: ArrowUp },
] as const;
export const taskLabels = ["bug", "feature", "documentation"] as const;
export function getUserStatusIntent(user: SsoUser) {
  if (user.banExpires) return "danger" as const;
  return user.emailVerified ? ("success" as const) : ("warning" as const);
}
export function renderUserRole(role: SsoUser["role"]) {
  const item = userRoles.find((candidate) => candidate.value === role);

  if (!item) return null;

  const Icon = item.icon;

  return (
    <span className="flex items-center gap-2 text-sm font-normal">
      <Icon className={`size-4 ${item.className}`} />
      <span>{item.label}</span>
    </span>
  );
}
export function renderUserStatus(user: SsoUser) {
  return (
    <Badge variant="label" intent={getUserStatusIntent(user)}>
      {user.banExpires
        ? "Banned"
        : user.emailVerified
          ? "Verified"
          : "Unverified"}
    </Badge>
  );
}
export function renderApplicationStatus(disabled: boolean) {
  return (
    <Badge variant="label" intent={disabled ? "danger" : "success"}>
      {disabled ? "Disabled" : "Enabled"}
    </Badge>
  );
}
export function renderTaskStatus(
  value: (typeof taskStatuses)[number]["value"],
) {
  const item = taskStatuses.find((status) => status.value === value);

  if (!item) return null;

  const Icon = item.icon;

  return (
    <span className="flex items-center gap-2">
      <Icon className="size-4 text-muted-foreground" />
      {item.label}
    </span>
  );
}
export function renderTaskPriority(
  value: (typeof taskPriorities)[number]["value"],
) {
  const item = taskPriorities.find((priority) => priority.value === value);

  if (!item) return null;

  const Icon = item.icon;

  return (
    <span className="flex items-center gap-2">
      <Icon className="size-4 text-muted-foreground" />
      {item.label}
    </span>
  );
}
export function renderAuthStateMeta(
  value: string | null | undefined,
): RenderAuthStateMeta {
  switch (value) {
    case "authenticated":
      return {
        label: "Authenticated",
        className: "bg-emerald-50 text-emerald-700",
      };
    case "unauthenticated":
      return {
        label: "Unauthenticated",
        className: "bg-slate-100 text-slate-700",
      };
    case "invalid_redirect":
    case "invalid_token":
      return { label: "Invalid", className: "bg-red-50 text-red-700" };
    default:
      return {
        label: value ? value.replace(/[-_]/g, " ") : "Unknown",
        className: "bg-slate-100 text-slate-700",
      };
  }
}
export function renderAuthProviderLabel(value: string | null | undefined) {
  switch (value) {
    case "google":
      return "Google";
    case "facebook":
      return "Facebook";
    case "microsoft":
      return "Microsoft";
    case "apple":
      return "Apple";
    case "email":
      return "Email";
    case "phone":
      return "Phone";
    default:
      return value ? value.replace(/[-_]/g, " ") : "Unknown";
  }
}

// ======
// Data Table
// ======
export const dataTableFeatures = tableFeatures({
  columnFacetingFeature,
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: {
    arrIncludes: filterFn_arrIncludes,
    equalsString: filterFn_equalsString,
    includesString: filterFn_includesString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});
export type DataTableFeatures = typeof dataTableFeatures;

export const commerceAccessOptions = [
  { value: commerceBindingFormSchema.shape.access.enum.off, label: "Off" },
  { value: commerceBindingFormSchema.shape.access.enum.on, label: "On" },
];

export const tokenEndpointAuthMethodOptions = [
  { value: "none", label: "Public client (no secret)" },
  { value: "client_secret_basic", label: "Client secret (header)" },
  { value: "client_secret_post", label: "Client secret (body, legacy)" },
] as const;

export const signingAlgorithmOptions = [
  { value: "default", label: "Provider default" },
  ...oauthSigningAlgorithms.map((value) => ({ value, label: value })),
];

export const resourceStates = [
  { label: "Enabled", value: "enabled" },
  { label: "Disabled", value: "disabled" },
] as const;

export const academyPerformanceChartConfig = {
  duration: {
    label: "Score",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig;

export const analyticsRealtimeChartConfig = {
  visitors: {
    color: "var(--chart-3)",
    label: "Visitors",
  },
} satisfies ChartConfig;

export const analyticsTrafficSourcesChartConfig = {
  visitors: {
    color: "var(--chart-1)",
    label: "Visitors",
  },
} satisfies ChartConfig;

export const analyticsTrafficQualityChartConfig = {
  actualQuality: {
    color: "var(--chart-3)",
    label: "Actual quality",
  },
  baselineQuality: {
    color: "var(--muted-foreground)",
    label: "Baseline quality",
  },
} satisfies ChartConfig;

export const pipelineChartConfig = {
  qualified: {
    label: "Qualified",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export const pipelineRangeItems = [
  { value: "last-30-days", label: "Last 30 days" },
  { value: "last-quarter", label: "Last quarter" },
  { value: "last-12-months", label: "Last 12 months" },
] as const;

export const cryptoStatusIntents = {
  Completed: "success",
  Pending: "warning",
} as const;

export const cryptoActivityIntents = {
  Buy: "success",
  Deposit: "success",
  Sell: "danger",
  Withdrawal: "danger",
  Transfer: "info",
} as const;

export const cryptoMonthlyPnlChartConfig = {
  value: { label: "Realized P&L" },
} satisfies ChartConfig;

export const cryptoPriceChartConfig = {
  price: { label: "Price" },
} satisfies ChartConfig;

export const chartColors = {
  up: "var(--color-teal-600)",
  down: "var(--color-red-500)",
  averageBuy: "var(--color-amber-600)",
} as const;

export const defaultPerformanceChartConfig = {
  newCustomers: {
    label: "New Customers",
    color: "var(--chart-1)",
  },
  activeAccounts: {
    label: "Active Accounts",
    color: "var(--chart-2)",
  },
  returningUsers: {
    label: "Returning Users",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig;

export const performancePeriodItems = [
  { value: "quarter", label: "3 months" },
] as const;

export const performanceSegmentItems = [
  { value: "all", label: "All segments" },
  { value: "paid", label: "Paid" },
  { value: "organic", label: "Organic" },
] as const;

export function billingIcon(billing: string) {
  switch (billing) {
    case "Paid":
      return (
        <CircleCheckIcon className="fill-green-500 stroke-primary-foreground dark:fill-green-600" />
      );
    case "Pending":
      return <LoaderIcon />;
    case "Overdue":
      return <CircleAlertIcon className="text-amber-600 dark:text-amber-500" />;
    case "Trial":
      return <Clock3Icon className="text-muted-foreground" />;
    default:
      return null;
  }
}

export const customerStatusOptions = [
  { value: "all", label: "All" },
  { value: "Subscribed", label: "Subscribed" },
  { value: "Inactive", label: "Inactive" },
  { value: "Unsubscribed", label: "Unsubscribed" },
] as const;

export const customerBillingOptions = [
  { value: "all", label: "All" },
  { value: "Paid", label: "Paid" },
  { value: "Pending", label: "Pending" },
  { value: "Overdue", label: "Overdue" },
  { value: "Trial", label: "Trial" },
] as const;

export const customerJoinedDateOptions = [
  { value: "all", label: "All time" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
] as const;

export const customerSortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name-asc", label: "Name A-Z" },
  { value: "name-desc", label: "Name Z-A" },
] as const;

export const ecommerceInventoryChartConfig = {
  "in-stock": {
    label: "In stock",
    color: "var(--chart-2)",
  },
  "low-stock": {
    label: "Low stock",
    color: "var(--chart-1)",
  },
  "out-of-stock": {
    label: "Out of stock",
    color: "var(--destructive)",
  },
} satisfies ChartConfig;

export const inventorySummaryItems = [
  { value: "in-stock", label: "In stock", icon: PackageCheck },
  { value: "low-stock", label: "Low stock", icon: TriangleAlert },
  { value: "out-of-stock", label: "Out", icon: PackageX },
] as const;

export const revenueOverviewConfig = {
  revenue: {
    label: "Revenue",
    color: "var(--foreground)",
  },
  profit: {
    label: "Profit",
    color: "var(--muted-foreground)",
  },
} satisfies ChartConfig;

export const trafficConfig = {
  visitors: {
    label: "Visitors",
    color: "var(--chart-3)",
  },
  anomalies: {
    label: "Anomalies",
    color: "var(--destructive)",
  },
} satisfies ChartConfig;

export const trafficSourcesConfig = {
  share: {
    label: "Visits",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export const fileIcons = {
  archive: FileArchive,
  design: FileImage,
  document: FileText,
  pdf: File,
  spreadsheet: FileChartColumn,
} satisfies Record<FileKind, typeof File>;

export const fileKindLabels: Record<FileKind, string> = {
  archive: "Archive",
  design: "Design",
  document: "Document",
  pdf: "PDF",
  spreadsheet: "Spreadsheet",
};

export const financeBalanceChartConfig = {
  amount: {
    label: "Balance",
  },
  investment: {
    color: "var(--chart-1)",
    label: "Investment Account",
  },
  main: {
    color: "var(--chart-2)",
    label: "Main Wallet",
  },
  reserve: {
    color: "var(--chart-3)",
    label: "Reserve Account",
  },
  savings: {
    color: "var(--chart-4)",
    label: "Savings Account",
  },
} satisfies ChartConfig;

export const financeTransactionsChartConfig = {
  expense: {
    color: "var(--chart-4)",
    label: "Expense",
  },
  income: {
    color: "var(--chart-2)",
    label: "Income",
  },
} satisfies ChartConfig;

export const hrAttendanceChartConfig = {
  present: {
    label: "Present",
    theme: { light: "var(--color-blue-500)", dark: "var(--color-blue-600)" },
  },
  onLeave: {
    label: "On leave",
    theme: { light: "var(--color-amber-400)", dark: "var(--color-amber-600)" },
  },
  absent: {
    label: "Absent",
    theme: { light: "var(--color-red-400)", dark: "var(--color-red-600)" },
  },
} satisfies ChartConfig;

export const hrTenureChartConfig = {
  employees: {
    label: "Employees",
    theme: { light: "var(--color-blue-500)", dark: "var(--color-blue-600)" },
  },
} satisfies ChartConfig;

export const hrGenderChartConfig = {
  male: {
    label: "Male",
    theme: { light: "var(--color-blue-500)", dark: "var(--color-blue-600)" },
  },
  female: {
    label: "Female",
    theme: { light: "var(--color-slate-500)", dark: "var(--color-slate-400)" },
  },
} satisfies ChartConfig;

export const hrHiringChartConfig = {
  candidates: {
    label: "Candidates",
    theme: { light: "var(--color-blue-500)", dark: "var(--color-blue-600)" },
  },
} satisfies ChartConfig;

export const hrOvertimeChartConfig = {
  approved: {
    label: "Approved",
    theme: { light: "var(--color-blue-500)", dark: "var(--color-blue-600)" },
  },
  pending: {
    label: "Pending approval",
    theme: { light: "var(--color-amber-400)", dark: "var(--color-amber-600)" },
  },
  rejected: {
    label: "Rejected",
    theme: { light: "var(--color-red-400)", dark: "var(--color-red-600)" },
  },
} satisfies ChartConfig;

export const overtimePeriods = [
  {
    value: "this-month",
    label: "This month",
    data: { approved: 98, pending: 20, rejected: 8 },
  },
  {
    value: "last-month",
    label: "Last month",
    data: { approved: 84, pending: 10, rejected: 6 },
  },
  {
    value: "last-3-months",
    label: "Last 3 months",
    data: { approved: 254, pending: 36, rejected: 20 },
  },
];

export const shipmentModeIcons = {
  air: Plane,
  land: Truck,
  sea: Ship,
} as const;

export const overviewTrafficChartConfig = {
  visitors: {
    label: "Visitors",
  },
  desktop: {
    label: "Desktop",
    color: "var(--primary)",
  },
  mobile: {
    label: "Mobile",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

export const overviewDocumentChartConfig = {
  desktop: {
    label: "Desktop",
    color: "var(--primary)",
  },
  mobile: {
    label: "Mobile",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

export const trendChartConfig = {
  value: {
    label: "Value",
    color: "currentColor",
  },
} satisfies ChartConfig;

export const waveformChartConfig = {
  signal: {
    label: "Signal",
    color: "currentColor",
  },
} satisfies ChartConfig;

export const projectFilterItems = [
  { value: "active", label: "Active" },
  { value: "planning", label: "Planning" },
  { value: "completed", label: "Completed" },
] as const;

export const taskRangeItems = [
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "this-week", label: "This Week" },
] as const;

export const oauthEnvironmentOptions = [
  { value: "production", label: "Production" },
  { value: "local", label: "Local" },
] as const;

export const emailPreferenceOptions = [
  {
    name: "communication",
    title: "Communication emails",
    description: "Receive emails about your account activity.",
  },
  {
    name: "marketing",
    title: "Marketing emails",
    description: "Receive emails about new products, features, and more.",
  },
  {
    name: "social",
    title: "Social emails",
    description: "Receive emails for friend requests, follows, and more.",
  },
] as const;

export const profilePreviewFields = [
  {
    name: "name",
    label: "Name",
    type: "text",
    description: "Shown on your profile and in emails.",
  },
  {
    name: "birthDate",
    label: "Date of birth",
    type: "date",
    description: "Used to calculate your age.",
  },
] as const;

export const overtimeIndicatorClasses = {
  approved: "bg-blue-500 dark:bg-blue-600",
  pending: "bg-amber-400 dark:bg-amber-600",
  rejected: "bg-red-400 dark:bg-red-600",
};

export const shipmentStatusBadgeClasses: Record<Shipment["status"], string> = {
  Scheduled: "border-muted bg-muted/50 text-muted-foreground",
  "In Transit": "border-primary/20 bg-primary/10 text-primary",
  "Out for Delivery": "border-primary/20 bg-primary/10 text-primary",
  Delivered: "border-green-600/20 bg-green-600/10 text-green-600",
  Delayed: "border-destructive/20 bg-destructive/10 text-destructive",
  "On Hold":
    "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  "Customs Hold":
    "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

export const trendClasses: Record<TrendKind, string> = {
  "heart-rate": "text-lime-500 dark:text-lime-400",
  map: "text-red-500 dark:text-red-400",
  spo2: "text-cyan-500 dark:text-cyan-400",
};

export const waveformClasses: Record<WaveformKind, string> = {
  arterial: "text-red-500 dark:text-red-400",
  ecg: "text-lime-500 dark:text-lime-400",
  pleth: "text-cyan-500 dark:text-cyan-400",
  respiration: "text-amber-500 dark:text-amber-400",
};

export const oauthGrantTypeOptions = [
  "authorization_code",
  "refresh_token",
  "client_credentials",
] as const;

export const oauthResponseTypeOptions = ["code"] as const;

export const notificationPreferenceOptions = [
  ["all", "All new messages"],
  ["mentions", "Direct messages and mentions"],
  ["none", "Nothing"],
];

export const displayPreferenceOptions = [
  "Recents",
  "Home",
  "Applications",
  "Desktop",
  "Downloads",
  "Documents",
];

export const opportunityStageOptions = [
  "all",
  "Proposal Sent",
  "Discovery",
  "Negotiation",
  "Qualified",
] as const;

export const opportunityHealthOptions = [
  "all",
  "On Track",
  "Needs Review",
  "At Risk",
  "On Hold",
] as const;

export function getShipmentContactLabel(mode: Shipment["mode"]) {
  if (mode === "land") {
    return "Call Driver";
  }

  if (mode === "air") {
    return "Call Airline Support";
  }

  return "Call Captain";
}

export function getTransportNumberLabel(mode: Shipment["mode"]) {
  if (mode === "land") {
    return "Vehicle number";
  }

  if (mode === "air") {
    return "Flight number";
  }

  return "Vessel number";
}

export const overviewReviewerOptions = ["Eddie Lake", "Jamik Tashpulatov"].map(
  (value) => ({
    label: value,
    value,
  }),
);

export function AcademySubmittedLegendIcon() {
  return <span className="block size-2 rounded-[2px] bg-chart-3" />;
}

export function AcademyPendingLegendIcon() {
  return <span className="block size-2 rounded-[2px] bg-chart-2" />;
}

export function AcademyOverdueLegendIcon() {
  return <span className="block size-2 rounded-[2px] bg-destructive" />;
}

export const academyAssignmentChartConfig = {
  submitted: {
    label: "Submitted",
    color: "var(--chart-3)",
    icon: AcademySubmittedLegendIcon,
  },
  pending: {
    label: "Pending",
    color: "var(--chart-2)",
    icon: AcademyPendingLegendIcon,
  },
  overdue: {
    label: "Overdue",
    color: "var(--destructive)",
    icon: AcademyOverdueLegendIcon,
  },
} satisfies ChartConfig;

export const financeShortcutItems = [
  { id: 1, label: "Scan QR", icon: QrCode },
  { id: 2, label: "Transfer", icon: SendHorizontal },
  { id: 3, label: "Pay Bills", icon: Banknote },
  { id: 4, label: "History", icon: History },
  { id: 5, label: "Mobile", icon: Smartphone },
  { id: 6, label: "Electricity", icon: Lightbulb },
  { id: 7, label: "Water", icon: Droplet },
  { id: 8, label: "More", icon: MoreHorizontal },
];

export const balanceCurrencyOptions = {
  EUR: {
    label: "Euro Balance",
  },
  GBP: {
    label: "GBP Balance",
  },
  USD: {
    label: "USD Balance",
  },
} as const;

export const shipmentProgressRingClasses: Record<Shipment["status"], string> = {
  Scheduled: "text-muted-foreground",
  "In Transit": "text-primary",
  "Out for Delivery": "text-primary",
  Delivered: "text-green-600",
  Delayed: "text-destructive",
  "On Hold": "text-amber-500",
  "Customs Hold": "text-amber-500",
};

export function getShipmentProgressRingClass(status: Shipment["status"]) {
  return cn(
    "grid size-3 place-items-center rounded-full p-[0.5px] bg-[conic-gradient(currentColor_0deg_var(--angle),transparent_var(--angle)_360deg)]",
    shipmentProgressRingClasses[status],
  );
}

export const adminMetricCards: {
  [K in keyof AdminStatistics]: {
    key: keyof AdminStatistics[K];
    label: string;
    description: string;
    icon: LucideIcon;
    intent?: "success" | "info" | "warning" | "danger" | "default";
  }[];
} = {
  client: [
    { key: "total", label: "OAuth clients", description: "Registered applications", icon: AppWindow },
    { key: "enabled", label: "Enabled", description: "Clients available for OAuth", icon: CircleCheck, intent: "success" },
    { key: "publicClients", label: "Public clients", description: "Clients without a secret", icon: Globe, intent: "info" },
    { key: "pkce", label: "PKCE required", description: "Clients requiring a code challenge", icon: ShieldCheck, intent: "default" },
  ],
  resource: [
    { key: "total", label: "Resources", description: "Registered OAuth audiences", icon: Database },
    { key: "enabled", label: "Enabled", description: "Available token audiences", icon: CircleCheck, intent: "success" },
    { key: "restricted", label: "Restricted scopes", description: "Resources with a scope allowlist", icon: ListTodo, intent: "info" },
    { key: "dpop", label: "DPoP required", description: "Resources requiring proof of possession", icon: ShieldCheck, intent: "default" },
  ],
  scope: [
    { key: "total", label: "Active scopes", description: "Published in the active revision", icon: KeyRound },
    { key: "read", label: "Read scopes", description: "Names ending in :read", icon: Eye, intent: "info" },
    { key: "write", label: "Write scopes", description: "Names ending in :write", icon: Pencil, intent: "warning" },
    { key: "other", label: "Other scopes", description: "All other published names", icon: Tags, intent: "default" },
  ],
  consent: [
    { key: "total", label: "Consents", description: "Stored consent records", icon: ClipboardCheck },
    { key: "users", label: "Users", description: "Distinct consenting accounts", icon: Users },
    { key: "clients", label: "Clients", description: "Distinct applications with consent", icon: AppWindow },
    { key: "multipleScopes", label: "Multiple scopes", description: "Consents covering two or more scopes", icon: Tags, intent: "info" },
  ],
  session: [
    { key: "total", label: "Sessions", description: "All matching session records", icon: MonitorSmartphone },
    { key: "active", label: "Unexpired", description: "Sessions still within their lifetime", icon: CircleCheck, intent: "success" },
    { key: "expiring", label: "Expiring soon", description: "Sessions ending in the next 24 hours", icon: Timer, intent: "warning" },
    { key: "users", label: "Users", description: "Distinct accounts across sessions", icon: Users },
  ],
  audit: [
    { key: "total", label: "Audit events", description: "Events matching the current filters", icon: ClipboardList },
    { key: "successful", label: "Successful", description: "Events recorded as successful", icon: CircleCheck, intent: "success" },
    { key: "failed", label: "Failed", description: "Events recorded as failures", icon: CircleAlertIcon, intent: "danger" },
    { key: "actors", label: "Actors", description: "Distinct users who performed actions", icon: Users },
  ],
};

export function getScopeStatistics(scopes: string[]): AdminStatistics["scope"] {
  const read = scopes.filter((scope) => scope.endsWith(":read")).length;
  const write = scopes.filter((scope) => scope.endsWith(":write")).length;
  return { total: scopes.length, read, write, other: scopes.length - read - write };
}

export function getAuditLogDetails(log: AdminAuditLog) {
  return [
    { label: "Audit log ID", value: log.id },
    { label: "Time", value: formatDateTime(log.createdAt) },
    { label: "Actor", value: log.actorName },
    { label: "Actor email", value: log.actorEmail },
    { label: "Actor user ID", value: log.actorUserId },
    { label: "Subject user ID", value: log.subjectUserId },
    { label: "Target type", value: log.resourceType },
    { label: "Target ID", value: log.resourceId },
    { label: "Client ID", value: log.clientId },
    { label: "Correlation ID", value: log.requestId },
    { label: "Outcome", value: log.outcome },
    { label: "Phase", value: log.phase },
    { label: "Status", value: log.status },
  ];
}

export function getSessionDetails(session: AdminSession) {
  return [
    { label: "Session ID", value: session.id },
    { label: "User ID", value: session.userId },
    { label: "User", value: session.userName },
    { label: "Email", value: session.userEmail },
    { label: "IP address", value: session.ipAddress },
    { label: "Device", value: session.userAgent },
    { label: "Created", value: formatDateTime(session.createdAt) },
    { label: "Updated", value: formatDateTime(session.updatedAt) },
    { label: "Expires", value: formatDateTime(session.expiresAt) },
  ];
}

export function getAuditDateRangeLabel(range?: AuditDateRange) {
  if (!range?.from) return "Pick a date range";
  const from = format(range.from, "LLL dd, y");
  return range.to ? `${from} – ${format(range.to, "LLL dd, y")}` : from;
}

export const auditOutcomeOptions = [
  { label: "Success", value: "success" },
  { label: "Failure", value: "failure" },
];

export const auditTargetOptions = [
  "user",
  "session",
  "oauth-consent",
  "oauth-resource",
  "sso-application",
  "auth-admin",
].map((value) => ({ label: value, value }));

export const roleGroupOptions = [
  { label: "System", value: "System roles" },
  { label: "Custom", value: "Custom roles" },
];

export const roleStatusOptions = [
  { label: "Active", value: "Active" },
  { label: "Needs review", value: "Needs review" },
];

export const attendancePeriodOptions = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
];

export const overviewVisitorRangeOptions = [
  { value: "90d", label: "Last 3 months" },
  { value: "30d", label: "Last 30 days" },
  { value: "7d", label: "Last 7 days" },
];

export const overviewViewOptions = [
  { label: "Outline", value: "outline" },
  { label: "Past Performance", value: "past-performance" },
  { label: "Key Personnel", value: "key-personnel" },
  { label: "Focus Documents", value: "focus-documents" },
];

export const overviewDocumentTypeOptions = [
  { label: "Table of Contents", value: "Table of Contents" },
  { label: "Executive Summary", value: "Executive Summary" },
  {
    label: "Technical Approach",
    value: "Technical Approach",
  },
  { label: "Design", value: "Design" },
  { label: "Capabilities", value: "Capabilities" },
  { label: "Focus Documents", value: "Focus Documents" },
  { label: "Narrative", value: "Narrative" },
  { label: "Cover Page", value: "Cover Page" },
];

export const overviewDocumentStatusOptions = [
  { label: "Done", value: "Done" },
  { label: "In Progress", value: "In Progress" },
  { label: "Not Started", value: "Not Started" },
];

export const overviewDocumentReviewerOptions = [
  { label: "Eddie Lake", value: "Eddie Lake" },
  { label: "Jamik Tashpulatov", value: "Jamik Tashpulatov" },
  { label: "Emily Whalen", value: "Emily Whalen" },
];

export const calendarViews = [
  { value: "dayGridMonth", label: "Month" },
  { value: "timeGridWeek", label: "Week" },
  { value: "timeGridDay", label: "Day" },
];

export const calendarOptions = [
  { value: "all", label: "All calendars" },
  { value: "work", label: "Work" },
  { value: "personal", label: "Personal" },
  { value: "team", label: "Team" },
  { value: "focus", label: "Focus time" },
];

export const statusIcons: Record<ColumnId, LucideIcon> = {
  ideas: CircleDashed,
  planned: Circle,
  building: CircleDot,
  qa: CircleEllipsis,
  shipped: CircleCheck,
};

export const priorityBadgeConfig: Record<
  TaskPriority,
  { icon: LucideIcon; variant: "destructive" | "secondary"; className: string }
> = {
  High: {
    icon: Flame,
    variant: "destructive",
    className: "border-transparent",
  },
  Low: {
    icon: Minus,
    variant: "secondary",
    className:
      "bg-slate-500/10 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300",
  },
  Medium: {
    icon: ChevronUp,
    variant: "secondary",
    className:
      "bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
};

export const tagTones: Record<TaskTeam, string> = {
  Backend: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  Data: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Design: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300",
  Docs: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  "Finance Ops": "bg-teal-500/10 text-teal-700 dark:text-teal-300",
  Platform: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  Product: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  QA: "bg-red-500/10 text-red-700 dark:text-red-300",
  Security: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
};
export const kanbanHeaderIcons: Record<string, typeof ListTodo> = {
  title: ListTodo,
  status: CircleCheck,
  priority: Flame,
  team: Tags,
  owner: User,
  dueDate: CalendarDays,
};
export const kanbanInsightIcons: Record<TaskInsightLabel, LucideIcon> = {
  Attachments: Paperclip,
  Comments: MessageSquare,
  Documents: FileText,
};
export const productHeaderIcons: Record<string, typeof Package> = {
  name: Package,
  sku: Hash,
  category: Tags,
  status: CircleCheck,
  stock: Boxes,
  price: DollarSign,
  sold: ShoppingBag,
};
export const productStatusColors: Record<ProductStatus, string> = {
  Active:
    "bg-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400",
  Draft: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  Archived: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};
export const adminTaskLabels = [
  {
    value: "bug",
    label: "Bug",
  },
  {
    value: "feature",
    label: "Feature",
  },
  {
    value: "documentation",
    label: "Documentation",
  },
];


export const adminTaskStatusStyles: Record<string, string> = {
  backlog: "border-muted-foreground/20 bg-muted text-muted-foreground",
  todo: "border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  "in progress":
    "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  done: "border-green-500/20 bg-green-500/10 text-green-700 dark:text-green-300",
  canceled: "border-muted-foreground/20 bg-muted text-muted-foreground",
};
export const invoiceDateFields: Array<{
  id: string;
  label: string;
  name: "issuedDate" | "paymentDueDate";
}> = [
  {
    id: "issued-date",
    label: "Issued Date",
    name: "issuedDate",
  },
  {
    id: "payment-due-date",
    label: "Due Date",
    name: "paymentDueDate",
  },
];
