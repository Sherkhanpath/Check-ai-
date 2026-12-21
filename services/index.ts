import { sample, history, connection } from "@/data";
import type {
  Project,
  Connection,
  Run,
  Report,
  Analysis,
  Requirement,
  Upload,
} from "@/types";
export const api = {
  base: process.env.NEXT_PUBLIC_API_BASE_URL,
  mock: process.env.NEXT_PUBLIC_USE_MOCK === "true",
};
const wait = (ms = 220) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
let current = connection.project,
  runs = history;
function hydrate() {
  try {
    current = JSON.parse(sessionStorage.project || "null") ?? current;
    runs = JSON.parse(sessionStorage.runs || "null") ?? runs;
  } catch {}
}
export const projectService = {
  async get(): Promise<Connection> {
    await wait();
    hydrate();
    return { ...connection, project: current };
  },
  async connect(project: Project): Promise<Connection> {
    await wait(950);
    current = project;
    sessionStorage.project = JSON.stringify(project);
    return { ...connection, project };
  },
};
export const brdService = {
  async upload(file: File): Promise<Upload> {
    await wait(2100);
    return {
      name: file.name,
      size: file.size,
      sections: sample.modules.map(
        (m) =>
          m.name +
          " — " +
          sample.items
            .filter((r) => r.module === m.name)
            .map((r) => r.title)
            .join(", "),
      ),
    };
  },
};
export const reportService = {
  async list(): Promise<Run[]> {
    await wait();
    hydrate();
    return runs;
  },
  async run(input: Analysis): Promise<Run> {
    await wait(3500);
    hydrate();
    const run = {
      ...sample.run,
      ...input,
      date: new Date().toISOString(),
      id: String(Date.now()),
    };
    runs = [run, ...runs].slice(0, 5);
    sessionStorage.runs = JSON.stringify(runs);
    return run;
  },
  async get(id: string): Promise<Report> {
    await wait();
    hydrate();
    const run = runs.find((r) => r.id === id) ?? runs[0];
    return {
      ...sample,
      run,
      items: sample.items.map((r) => ({
        ...r,
        localhostCheck: {
          ...r.localhostCheck,
          url: r.localhostCheck.url.replace(
            connection.project.frontend,
            run.project.frontend,
          ),
        },
      })),
    };
  },
};
export const requirementService = {
  async list(): Promise<Requirement[]> {
    return (await reportService.get("latest")).items;
  },
  async get(id: string): Promise<Requirement | null> {
    return (await this.list()).find((r) => r.id === id) ?? null;
  },
};
