import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useStore, type ViewKey } from "../store/useStore";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Map as MapIcon, AlertTriangle, Users, Home as HomeIcon,
  Truck, Inbox as InboxIcon, BarChart3, FlaskConical, Search, Sun, Moon,
  Zap, Radio,
} from "lucide-react";
import { cityCrisisScore, withDistrictMetrics } from "../lib/calculations";

const NAV: { key: ViewKey; label: string; icon: typeof LayoutDashboard; path: string }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard, path: "/" },
  { key: "map", label: "City Map", icon: MapIcon, path: "/map" },
  { key: "incidents", label: "Incidents", icon: AlertTriangle, path: "/incidents" },
  { key: "crews", label: "Crews", icon: Users, path: "/crews" },
  { key: "shelters", label: "Shelters", icon: HomeIcon, path: "/shelters" },
  { key: "logistics", label: "Logistics", icon: Truck, path: "/logistics" },
  { key: "inbox", label: "Inbox", icon: InboxIcon, path: "/inbox" },
  { key: "analytics", label: "Analytics", icon: BarChart3, path: "/analytics" },
  { key: "simulator", label: "Simulator", icon: FlaskConical, path: "/simulator" },
];

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { view, setView, globalSearch, setGlobalSearch, incidents, crews, requests, toasts } = useStore();
  const districts = useStore((s) => s.districts);
  const allIncidents = useStore((s) => s.incidents);
  const allShelters = useStore((s) => s.shelters);
  const clock = useClock();
  const [isDark, setIsDark] = useState(true);

  const openIncidents = allIncidents.filter((i) => i.status !== "resolved").length;
  const availableCrews = crews.filter((c) => c.status === "available").length;
  const unreadRequests = requests.filter((r) => r.status === "unread").length;

  const dm = withDistrictMetrics(districts, allIncidents, allShelters);
  const crisis = Math.round(cityCrisisScore(dm));

  const crisisColor = crisis >= 70 ? "text-red" : crisis >= 45 ? "text-amber" : "text-green";
  const crisisGlow = crisis >= 70 ? "cmd-glow-red" : crisis >= 45 ? "cmd-glow-amber" : "cmd-glow-green";

  const activeView = NAV.find((n) => n.path === location.pathname)?.key ?? "overview";

  return (
    <div className="flex h-screen overflow-hidden bg-background cmd-grid-bg">
      {/* ===== Sidebar ===== */}
      <aside className="w-56 shrink-0 border-r border-border bg-sidebar flex flex-col">
        <div className="px-4 py-4 border-b border-border flex items-center gap-2.5">
          <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 border border-primary/20">
            <Zap className="w-5 h-5 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight leading-none">AFTERLIGHT</span>
            <span className="text-[10px] text-emmuted tracking-widest leading-none mt-0.5">COMMAND</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto cmd-scroll px-2 py-3 space-y-0.5">
          {NAV.map((item) => {
            const isActive = activeView === item.key;
            const Icon = item.icon;
            const badge =
              item.key === "incidents" ? openIncidents :
              item.key === "crews" ? availableCrews :
              item.key === "inbox" ? unreadRequests : 0;
            return (
              <button
                key={item.key}
                onClick={() => { setView(item.key); navigate(item.path); }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-left",
                  isActive
                    ? "bg-primary/10 text-primary font-medium border border-primary/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent",
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {badge > 0 && (
                  <span className={cn(
                    "text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center",
                    item.key === "incidents" ? "bg-red-soft text-red" :
                    item.key === "inbox" ? "bg-amber-soft text-amber" :
                    "bg-cyan-soft text-cyan",
                  )}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-border">
          <div className="flex items-center gap-2 text-xs text-emmuted">
            <Radio className="w-3.5 h-3.5 text-green" />
            <span>System Online</span>
            <span className="ml-auto cmd-live-dot w-2 h-2 rounded-full bg-green" />
          </div>
        </div>
      </aside>

      {/* ===== Main ===== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-14 shrink-0 border-b border-border bg-card/60 backdrop-blur-sm flex items-center gap-4 px-5">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search incidents, districts, crews…"
              className="bg-transparent text-sm outline-none w-64 placeholder:text-muted-foreground/60"
            />
          </div>

          <div className="flex-1" />

          {/* Crisis score */}
          <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-card", crisisGlow)}>
            <span className="text-[10px] uppercase tracking-wider text-emmuted">City Crisis</span>
            <span className={cn("text-lg font-bold tabular-nums", crisisColor)}>{crisis}</span>
            <span className="text-[10px] text-emmuted">/100</span>
          </div>

          {/* Open incidents */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border">
            <AlertTriangle className="w-4 h-4 text-amber" />
            <span className="text-sm font-semibold tabular-nums">{openIncidents}</span>
            <span className="text-[10px] text-emmuted uppercase">open</span>
          </div>

          {/* Clock */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border">
            <span className="text-sm font-mono tabular-nums">{clock.toLocaleTimeString("en-GB", { hour12: false })}</span>
          </div>

          {/* Theme toggle */}
          <button
            onClick={() => {
              const next = !isDark;
              setIsDark(next);
              document.documentElement.classList.toggle("dark", next);
              document.documentElement.classList.toggle("light", !next);
            }}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-border hover:bg-muted/50 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto cmd-scroll p-5">
          {children}
        </main>
      </div>
    </div>
  );
}
