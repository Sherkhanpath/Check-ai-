import { apiRequest } from "@/lib/api";
import type {
  Connection,
  DashboardData,
  JobProgress,
  Project,
  Report,
  Requirement,
  Run,
  Upload,
  User,
} from "@/types";

type ApiProject = {
  id: string;
  name: string;
  local_path: string | null;
  frontend_url: string | null;
  backend_url: string | null;
  connection_status: string;
  source_type: string;
};
type ApiRequirement = {
  id: string;
  requirement_key: string;
  title: string;
  description: string;
  module_name: string | null;
  priority: string | null;
  acceptance_criteria: unknown[];
  source_reference: { page?: number | null; section?: string | null };
};
type ApiResult = {
  requirement_id: string;
  status: string;
  ai_reason: string | null;
  limitations: unknown[];
  evidence: {
    file_path: string | null;
    line_start: number | null;
    line_end: number | null;
    snippet: string | null;
    verification_status: string;
  }[];
};
type ApiReport = {
  report_id: string;
  analysis_id: string;
  project_id: string;
  document_id: string;
  status: string;
  coverage: number | null;
  summary: string | null;
  gaps: string[];
  modules: { name: string; coverage: number }[];
  requirements: ApiRequirement[];
  results: ApiResult[];
  created_at: string;
};
type ApiDocument = {
  id: string;
  original_filename: string;
  file_size: number;
  extraction_status: string;
};
type ApiRun = {
  id: string;
  project_id: string;
  document_id: string;
  status: string;
  coverage: number | null;
  created_at: string;
  job_id: string | null;
};

const STATUS_LABEL: Record<string, Requirement["status"]> = {
  MATCHED: "Matched",
  PARTIAL: "Partial",
  MISSING: "Missing",
  UNVERIFIED: "Unverified",
  NEEDS_REVIEW: "Needs review",
};

function priorityOf(value: string | null): Requirement["priority"] {
  const normalized = (value || "Medium").toLowerCase();
  if (normalized === "high") return "High";
  if (normalized === "low") return "Low";
  return "Medium";
}

function normalizeUrl(value: string) {
  if (!value) return null;
  return /^https?:\/\//i.test(value) ? value : `http://${value}`;
}

function mapProject(item: ApiProject): Project {
  return {
    id: item.id,
    name: item.name,
    path: item.local_path || "",
    frontend: item.frontend_url || "",
    backend: item.backend_url || "",
    connectionStatus: item.connection_status,
    sourceType: item.source_type,
  };
}

function mapRequirement(item: ApiRequirement, result?: ApiResult): Requirement {
  return {
    id: item.id,
    key: item.requirement_key,
    title: item.title,
    description: item.description,
    module: item.module_name || "Unassigned",
    priority: priorityOf(item.priority),
    status: STATUS_LABEL[result?.status || ""] || "Unverified",
    aiReason: result?.ai_reason || "This requirement has not been analyzed yet.",
    acceptanceCriteria: (item.acceptance_criteria || []).map(String),
    sourceReference: item.source_reference || {},
    evidence: (result?.evidence || [])
      .filter((entry) => entry.file_path && entry.snippet)
      .map((entry) => ({
        filePath: entry.file_path || "",
        lineStart: entry.line_start || 0,
        lineEnd: entry.line_end || 0,
        snippet: entry.snippet || "",
        verificationStatus: entry.verification_status,
      })),
    limitations: (result?.limitations || []).map(String),
  };
}

async function currentProject(): Promise<Project | undefined> {
  const projects = await apiRequest<ApiProject[]>("/api/v1/projects");
  return projects[0] ? mapProject(projects[0]) : undefined;
}

async function latestDocument(projectId: string) {
  const documents = await apiRequest<ApiDocument[]>(
    `/api/v1/projects/${projectId}/documents`,
  );
  return documents[0];
}

export const projectService = {
  async list(): Promise<Project[]> {
    const projects = await apiRequest<ApiProject[]>("/api/v1/projects");
    return projects.map(mapProject);
  },
  async get(): Promise<Connection> {
    const project = await currentProject();
    if (!project) {
      return {
        project: {
          id: "",
          name: "",
          path: "",
          frontend: "",
          backend: "",
          connectionStatus: "disconnected",
          sourceType: "local_snapshot",
        },
        files: 0,
        stack: [],
        tree: {},
        notes: ["Create a project and upload a source ZIP. A typed local path is not readable by the API."],
      };
    }
    let files = 0;
    let tree: Record<string, string[]> = {};
    let notes: string[] = [];
    let snapshotId: string | undefined;
    try {
      const snapshots = await apiRequest<
        { id: string; source_file_count: number; file_index: { path: string }[] }[]
      >(`/api/v1/projects/${project.id}/snapshots`);
      if (snapshots[0]) {
        snapshotId = snapshots[0].id;
        files = snapshots[0].source_file_count;
        tree = snapshots[0].file_index.reduce<Record<string, string[]>>(
          (acc, item) => {
            const [folder, ...rest] = item.path.split("/");
            const key = rest.length ? `${folder}/` : "./";
            acc[key] = [...(acc[key] || []), rest.join("/") || item.path];
            return acc;
          },
          {},
        );
      }
    } catch {
      notes = ["No source snapshot has been uploaded yet."];
    }
    try {
      const connection = await apiRequest<{ notes?: string[]; connection_status: string }>(
        `/api/v1/projects/${project.id}/connection`,
      );
      notes = connection.notes || notes;
    } catch {
      /* connection is optional until the user records one */
    }
    return { project, files, stack: [], tree, notes, snapshotId };
  },
  async connect(input: {
    name: string;
    path: string;
    frontend: string;
    backend: string;
    snapshot?: File;
  }): Promise<Connection> {
    const existing = await currentProject();
    const payload = {
      name: input.name,
      source_type: "local_snapshot",
      local_path: input.path || null,
      frontend_url: normalizeUrl(input.frontend),
      backend_url: normalizeUrl(input.backend),
    };
    const project = existing?.id
      ? await apiRequest<ApiProject>(`/api/v1/projects/${existing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      : await apiRequest<ApiProject>("/api/v1/projects", {
          method: "POST",
          body: JSON.stringify(payload),
        });
    const connection = await apiRequest<{
      notes: string[];
      connection_status: string;
    }>(`/api/v1/projects/${project.id}/connect`, {
      method: "POST",
      body: JSON.stringify({
        provider: "local_snapshot",
        local_path: input.path || null,
        frontend_url: normalizeUrl(input.frontend),
        backend_url: normalizeUrl(input.backend),
      }),
    });
    if (input.snapshot) {
      const form = new FormData();
      form.append("file", input.snapshot);
      await apiRequest(`/api/v1/projects/${project.id}/snapshots`, {
        method: "POST",
        body: form,
        timeoutMs: 120000,
      });
    }
    const latest = await this.get();
    return {
      ...latest,
      notes: connection.notes?.length ? connection.notes : latest.notes,
    };
  },
};

export const brdService = {
  async upload(file: File): Promise<Upload> {
    const project = await currentProject();
    if (!project?.id) throw new Error("Create a project before uploading a BRD.");
    const form = new FormData();
    form.append("file", file);
    const document = await apiRequest<ApiDocument>(
      `/api/v1/projects/${project.id}/documents`,
      { method: "POST", body: form, timeoutMs: 120000 },
    );
    return extract(document);
  },
  async latest(): Promise<Upload | undefined> {
    const project = await currentProject();
    if (!project?.id) return undefined;
    const document = await latestDocument(project.id);
    if (!document) return undefined;
    if (document.extraction_status === "requirements_extracted") {
      return extract(document);
    }
    return {
      id: document.id,
      name: document.original_filename,
      size: document.file_size,
      extractionStatus: document.extraction_status,
      sections: [],
    };
  },
};

async function extract(document: ApiDocument): Promise<Upload> {
  const requirements = await apiRequest<ApiRequirement[]>(
    `/api/v1/documents/${document.id}/extract`,
    { method: "POST", timeoutMs: 120000 },
  );
  return {
    id: document.id,
    name: document.original_filename,
    size: document.file_size,
    extractionStatus: "requirements_extracted",
    sections: requirements.map((item) => `${item.requirement_key} — ${item.title}`),
  };
}

export const reportService = {
  async dashboard(): Promise<DashboardData> {
    return apiRequest<DashboardData>("/api/v1/dashboard");
  },
  async list(): Promise<Run[]> {
    const runs = await apiRequest<ApiRun[]>("/api/v1/analyses");
    const projects = await projectService.list();
    return runs.map((run) => ({
      id: run.id,
      date: run.created_at,
      coverage: run.coverage ?? 0,
      status: run.status,
      jobId: run.job_id || undefined,
      brd: "",
      documentId: run.document_id,
      project:
        projects.find((item) => item.id === run.project_id) ||
        ({
          id: run.project_id,
          name: "",
          path: "",
          frontend: "",
          backend: "",
          connectionStatus: "",
          sourceType: "",
        } as Project),
    }));
  },
  async run(input: { documentId: string }): Promise<{ analysisId: string; jobId: string }> {
    const project = await currentProject();
    if (!project?.id) throw new Error("Create a project before starting analysis.");
    const accepted = await apiRequest<{ analysis_id: string; job_id: string }>(
      "/api/v1/analyses",
      {
        method: "POST",
        body: JSON.stringify({
          project_id: project.id,
          document_id: input.documentId,
        }),
      },
    );
    return { analysisId: accepted.analysis_id, jobId: accepted.job_id };
  },
  async job(jobId: string): Promise<JobProgress> {
    return apiRequest<JobProgress>(`/api/v1/jobs/${jobId}`);
  },
  async get(id: string): Promise<Report> {
    const reportId =
      id === "latest"
        ? (await apiRequest<DashboardData>("/api/v1/dashboard")).latest_report_id
        : id;
    if (!reportId) {
      throw new Error("No completed analysis is available yet.");
    }
    const payload = await apiRequest<ApiReport>(`/api/v1/reports/${reportId}`);
    const results = new Map(payload.results.map((item) => [item.requirement_id, item]));
    const document = await apiRequest<ApiDocument>(`/api/v1/documents/${payload.document_id}`);
    const projects = await projectService.list();
    const project =
      projects.find((item) => item.id === payload.project_id) ||
      ({
        id: payload.project_id,
        name: "",
        path: "",
        frontend: "",
        backend: "",
        connectionStatus: "",
        sourceType: "",
      } as Project);
    return {
      run: {
        id: payload.analysis_id,
        date: payload.created_at,
        coverage: payload.coverage ?? 0,
        status: payload.status,
        brd: document.original_filename,
        documentId: payload.document_id,
        project,
      },
      items: payload.requirements.map((item) =>
        mapRequirement(item, results.get(item.id)),
      ),
      modules: payload.modules,
      summary: payload.summary || "No summary is available.",
      gaps: payload.gaps,
    };
  },
  async exportJson(id: string) {
    const response = await apiRequest<Response>(`/api/v1/reports/${id}/export?format=json`, {
      raw: true,
    });
    return response.blob();
  },
};

export const requirementService = {
  async list(): Promise<Requirement[]> {
    const project = await currentProject();
    if (!project?.id) return [];
    const document = await latestDocument(project.id);
    if (!document) return [];
    const requirements = await apiRequest<ApiRequirement[]>(
      `/api/v1/documents/${document.id}/requirements`,
    );
    let results = new Map<string, ApiResult>();
    try {
      const report = await reportService.get("latest");
      results = new Map(
        report.items.map((item) => [
          item.id,
          {
            requirement_id: item.id,
            status:
              Object.entries(STATUS_LABEL).find(([, label]) => label === item.status)?.[0] ||
              "UNVERIFIED",
            ai_reason: item.aiReason,
            limitations: item.limitations,
            evidence: item.evidence.map((entry) => ({
              file_path: entry.filePath,
              line_start: entry.lineStart,
              line_end: entry.lineEnd,
              snippet: entry.snippet,
              verification_status: entry.verificationStatus,
            })),
          },
        ]),
      );
    } catch {
      /* requirements can exist before the first completed analysis */
    }
    return requirements.map((item) => mapRequirement(item, results.get(item.id)));
  },
  async get(id: string): Promise<Requirement | null> {
    const items = await this.list();
    return items.find((item) => item.id === id || item.key === id) ?? null;
  },
};

export const authService = {
  me: () => apiRequest<User>("/api/v1/auth/me"),
};
