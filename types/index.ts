export type Project = {
  name: string;
  path: string;
  frontend: string;
  backend: string;
};
export type Connection = {
  project: Project;
  files: number;
  stack: string[];
  tree: Record<string, string[]>;
};
export type Upload = { name: string; size: number; sections: string[] };
export type Status = "Matched" | "Partial" | "Missing";
export type Priority = "High" | "Medium" | "Low";
export type Requirement = {
  id: string;
  title: string;
  description: string;
  module: string;
  priority: Priority;
  status: Status;
  aiReason: string;
  evidence: {
    filePath: string;
    lineStart: number;
    lineEnd: number;
    snippet: string;
  }[];
  localhostCheck: { url: string; found: boolean; note: string };
};
export type Analysis = { project: Project; brd: string };
export type Run = Analysis & {
  id: string;
  date: string;
  coverage: number;
  status: "Completed";
};
export type Report = {
  run: Run;
  items: Requirement[];
  modules: { name: string; coverage: number }[];
  summary: string;
  gaps: string[];
};
