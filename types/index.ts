export type Project = {
  id: string;
  name: string;
  path: string;
  frontend: string;
  backend: string;
  connectionStatus: string;
  sourceType: string;
};
export type Connection = {
  project: Project;
  files: number;
  stack: string[];
  tree: Record<string, string[]>;
  notes: string[];
  snapshotId?: string;
};
export type Upload = {
  id: string;
  name: string;
  size: number;
  sections: string[];
  extractionStatus: string;
};
export type Status =
  | "Matched"
  | "Partial"
  | "Missing"
  | "Unverified"
  | "Needs review";
export type Priority = "High" | "Medium" | "Low";
export type Evidence = {
  filePath: string;
  lineStart: number;
  lineEnd: number;
  snippet: string;
  verificationStatus: string;
};
export type Requirement = {
  id: string;
  key: string;
  title: string;
  description: string;
  module: string;
  priority: Priority;
  status: Status;
  aiReason: string;
  acceptanceCriteria: string[];
  sourceReference: { page?: number | null; section?: string | null };
  evidence: Evidence[];
  limitations: string[];
};
export type Analysis = { project: Project; brd: string; documentId: string };
export type Run = Analysis & {
  id: string;
  date: string;
  coverage: number;
  status: string;
  jobId?: string;
};
export type Report = {
  run: Run;
  items: Requirement[];
  modules: { name: string; coverage: number }[];
  summary: string;
  gaps: string[];
};
export type User = {
  id: string;
  full_name: string;
  email: string;
};
export type DashboardData = {
  total_projects: number;
  connected_projects: number;
  total_documents: number;
  total_requirements: number;
  analysis_runs: number;
  completed_analyses: number;
  failed_analyses: number;
  latest_coverage: number | null;
  latest_report_id: string | null;
  recent_runs: {
    id: string;
    status: string;
    coverage: number | null;
    created_at: string;
    brd_name: string | null;
    project_name: string | null;
  }[];
  status_counts: Record<string, number>;
  modules: { name: string; coverage: number }[];
};
export type JobProgress = {
  job_id: string;
  analysis_id: string;
  status: string;
  current_stage: string | null;
  progress: number;
  message: string | null;
  error: string | null;
};
