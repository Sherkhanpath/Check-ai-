"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState, useRef, createContext, useContext, useEffect } from "react";
import {
  LayoutDashboard,
  MessageSquare,
  FolderKanban,
  FileUp,
  ListChecks,
  ChartNoAxesCombined,
  PanelLeft,
  Menu,
  Sun,
  Moon,
  Files,
  FileText,
  FolderOpen,
  X,
} from "lucide-react";
import { motion, MotionConfig } from "framer-motion";
import { Button } from "../ui/button";
import { projectService, reportService } from "@/services";
import type { Project } from "@/types";
import { AuthProvider, useAuth } from "@/lib/auth";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
const nav = [
  ["Dashboard", "dashboard", LayoutDashboard],
  ["AI Chat", "chat", MessageSquare],
  ["Project Connect", "project-connect", FolderKanban],
  ["BRD Upload", "brd-upload", FileUp],
  ["Requirements", "requirements", ListChecks],
  ["Comparison Report", "report", ChartNoAxesCombined],
] as const;
const App = createContext({
  project: undefined as Project | undefined,
  brd: "",
  update: (_p: Project, _b: string) => {},
});
export const useProject = () => useContext(App);
function Theme() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      size="icon"
      variant="ghost"
      aria-label="Toggle theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
}
function ShellInner({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    [small, toggle] = useState(false),
    drawer = useRef<HTMLDialogElement>(null),
    [project, setProject] = useState<Project>(),
    [brd, setBrd] = useState("");
  const { user, loading, logout } = useAuth();
  function update(p: Project, b: string) {
    setProject(p);
    setBrd(b);
  }
  useEffect(() => {
    if (!user) return;
    Promise.all([projectService.get(), reportService.list()])
      .then(([c, r]) => update(c.project, r[0]?.brd || r[0]?.id || ""))
      .catch(() => undefined);
  }, [user]);
  function sidebar(compact: boolean, mobile = false) {
    return (
      <div className="h-full panel-button">
        <div className="flex items-center gap-2.5 h-[72px] px-5">
          <span className="grid place-items-center size-9 rounded-xl text-white bg-linear-to-br from-indigo-500 to-violet-700 shadow-md">
            <Files size={22} />
          </span>
          {!compact && (
            <div className="min-w-0">
              <strong className="block text-lg tracking-tight">{PRODUCT_NAME}</strong>
              <span className="muted block truncate text-[11px]">{PRODUCT_TAGLINE}</span>
            </div>
          )}
          {mobile && (
            <button
              className="ml-auto"
              aria-label="Close menu"
              onClick={() => drawer.current?.close()}
            >
              <X />
            </button>
          )}
        </div>
        <nav className="p-3 pt-7 space-y-2">
          {!compact && (
            <div className="text-[11px] tracking-widest font-semibold muted px-3 mb-4">
              WORKSPACE
            </div>
          )}
          {nav.map(([name, url, Icon]) => (
            <Link
              key={url}
              title={name}
              aria-label={name}
              aria-current={path.startsWith("/" + url) ? "page" : undefined}
              onClick={() => drawer.current?.close()}
              href={"/" + url}
              className={"nav " + (compact ? "justify-center" : "px-3.5")}
            >
              <Icon size={19} />
              {!compact && name}
            </Link>
          ))}
        </nav>
      </div>
    );
  }
  const initials = (user?.full_name || "?")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <App.Provider value={{ project, brd, update }}>
      <div className="flex min-h-screen">
        <aside
          className={
            "hidden lg:block border-r sticky top-0 h-screen shrink-0 " +
            (small ? "w-[76px]" : "w-[244px]")
          }
        >
          {sidebar(small)}
        </aside>
        <dialog
          className="h-dvh max-h-none w-72 backdrop:bg-black/40"
          ref={drawer}
          onClick={(e) => {
            if (e.target === e.currentTarget) drawer.current?.close();
          }}
        >
          {sidebar(false, true)}
        </dialog>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex items-center gap-3 border-b h-[72px] px-4 md:px-8 backdrop-blur-xl">
            <Button
              size="icon"
              variant="ghost"
              className="lg:hidden"
              aria-label="Open menu"
              onClick={() => drawer.current?.showModal()}
            >
              <Menu />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="hidden lg:flex"
              aria-label="Toggle sidebar"
              onClick={() => toggle(!small)}
            >
              <PanelLeft />
            </Button>
            <span className="h-5 border-l mx-1" />
            <FolderOpen size={18} className="muted shrink-0" />
            <strong className="truncate font-semibold">
              {project?.name || "No project selected"}
            </strong>
            <span className="hidden md:flex items-center gap-2 muted min-w-0">
              <span className="opacity-50 mx-2">/</span>
              <FileText size={16} className="shrink-0" />
              <span className="truncate">{brd || "No BRD uploaded"}</span>
            </span>
            <div className="ml-auto" />
            <Theme />
            {user && (
              <Button variant="outline" onClick={() => void logout()}>
                Log out
              </Button>
            )}
            <span className="rounded-full size-9 bg-indigo-100 text-indigo-700 text-xs grid place-items-center shrink-0 font-bold">
              {initials}
            </span>
          </header>
          <motion.main
            key={path}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-[1560px] mx-auto p-4 md:p-8 space-y-6"
          >
            {loading ? <p>Loading session…</p> : children}
          </motion.main>
        </div>
      </div>
      <Toaster richColors />
    </App.Provider>
  );
}
export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <ShellInner>{children}</ShellInner>
        </AuthProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
