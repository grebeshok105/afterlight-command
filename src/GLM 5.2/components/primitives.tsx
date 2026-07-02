import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type {
  PowerStatus,
  RiskLevel,
  HospitalStatus,
  WaterSupply,
  IncidentSeverity,
  IncidentStatus,
  CrewStatus,
  CrewSpecialization,
  ShelterStatus,
  ShipmentStatus,
  ShipmentPriority,
  RequestStatus,
} from "../types";
import {
  POWER_LABEL, POWER_COLOR,
  RISK_LABEL, RISK_COLOR,
  HOSPITAL_LABEL, HOSPITAL_COLOR,
  WATER_LABEL, WATER_COLOR,
  SEVERITY_LABEL, SEVERITY_COLOR,
  INCIDENT_STATUS_LABEL, INCIDENT_STATUS_COLOR,
  CREW_STATUS_LABEL, CREW_STATUS_COLOR,
  SPEC_LABEL, SPEC_COLOR,
  SHELTER_STATUS_LABEL, SHELTER_STATUS_COLOR,
  SHIPMENT_STATUS_LABEL, SHIPMENT_STATUS_COLOR,
  SHIPMENT_PRIORITY_LABEL, SHIPMENT_PRIORITY_COLOR,
  REQUEST_STATUS_LABEL, REQUEST_STATUS_COLOR,
} from "../lib/constants";
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";

// explicit accent class maps — Tailwind can't scan dynamic template strings
const ACCENT_TEXT: Record<string, string> = {
  green: "text-green", amber: "text-amber", red: "text-red", cyan: "text-cyan",
};
const ACCENT_GLOW: Record<string, string> = {
  green: "cmd-glow-green", amber: "cmd-glow-amber", red: "cmd-glow-red", cyan: "cmd-glow-cyan",
};

// ===== color helpers =====
export function emColor(key: string): string {
  return `text-${key}`;
}

// ===== status badges =====
export function PowerBadge({ status, className, size = "md" }: { status: PowerStatus; className?: string; size?: "sm" | "md" }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium", size === "sm" && "text-[10px] px-1.5 py-0", POWER_COLOR[status], className)}>
      <span className={cn("size-1.5 rounded-full", "bg-current")} />
      {POWER_LABEL[status]}
    </span>
  );
}

export function RiskPill({ level, className, size = "md" }: { level: RiskLevel; className?: string; size?: "sm" | "md" }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold", size === "sm" && "text-[10px] px-1.5 py-0", RISK_COLOR[level], className)}>
      {RISK_LABEL[level]}
    </span>
  );
}

// alias for components that use RiskBadge name
export const RiskBadge = RiskPill;

export function HospitalBadge({ status, className }: { status: HospitalStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", HOSPITAL_COLOR[status], className)}>{HOSPITAL_LABEL[status]}</span>;
}

export function WaterBadge({ supply, className }: { supply: WaterSupply; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", WATER_COLOR[supply], className)}>{WATER_LABEL[supply]}</span>;
}

export function SeverityBadge({ severity, className }: { severity: IncidentSeverity; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold uppercase tracking-wide", SEVERITY_COLOR[severity], className)}>{SEVERITY_LABEL[severity]}</span>;
}

export function IncidentStatusBadge({ status, className }: { status: IncidentStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", INCIDENT_STATUS_COLOR[status], className)}>{INCIDENT_STATUS_LABEL[status]}</span>;
}

export function CrewStatusBadge({ status, className }: { status: CrewStatus; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium", CREW_STATUS_COLOR[status], className)}>
    <span className={cn("size-1.5 rounded-full bg-current", status === "available" && "cmd-live-dot")} />
    {CREW_STATUS_LABEL[status]}
  </span>;
}

export function SpecBadge({ spec, className }: { spec: CrewSpecialization; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", SPEC_COLOR[spec], className)}>{SPEC_LABEL[spec]}</span>;
}

export function ShelterStatusBadge({ status, className }: { status: ShelterStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", SHELTER_STATUS_COLOR[status], className)}>{SHELTER_STATUS_LABEL[status]}</span>;
}

export function ShipmentStatusBadge({ status, className }: { status: ShipmentStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", SHIPMENT_STATUS_COLOR[status], className)}>{SHIPMENT_STATUS_LABEL[status]}</span>;
}

export function ShipmentPriorityBadge({ priority, className }: { priority: ShipmentPriority; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold", SHIPMENT_PRIORITY_COLOR[priority], className)}>{SHIPMENT_PRIORITY_LABEL[priority]}</span>;
}

export function RequestStatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", REQUEST_STATUS_COLOR[status], className)}>{REQUEST_STATUS_LABEL[status]}</span>;
}

// ===== meter / progress =====
export function Meter({ value, max = 100, color = "amber", className, label }: { value: number; max?: number; color?: "green" | "amber" | "red" | "cyan"; className?: string; label?: string }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const barColor = color === "green" ? "var(--em-green)" : color === "amber" ? "var(--em-amber)" : color === "red" ? "var(--em-red)" : "var(--em-cyan)";
  return (
    <div className={cn("space-y-1", className)}>
      {label && <div className="flex items-center justify-between text-xs text-emmuted"><span>{label}</span><span className="tabular-nums">{Math.round(pct)}%</span></div>}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: barColor }} />
      </div>
    </div>
  );
}

// auto-color meter: green when high, amber mid, red low
export function ResourceMeter({ value, label, invert = false, className }: { value: number; label?: string; invert?: boolean; className?: string }) {
  const color = invert
    ? value > 70 ? "red" : value > 40 ? "amber" : "green"
    : value > 60 ? "green" : value > 25 ? "amber" : "red";
  return <Meter value={value} color={color as "green" | "amber" | "red"} label={label} className={className} />;
}

// ===== stat card =====
export function StatCard({ icon: Icon, label, value, sub, trend, accent = "cyan", className, onClick }: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  sub?: string;
  trend?: "up" | "down";
  accent?: "green" | "amber" | "red" | "cyan";
  className?: string;
  onClick?: () => void;
}) {
  const glow = accent === "red" ? "cmd-glow-red" : accent === "amber" ? "cmd-glow-amber" : accent === "green" ? "cmd-glow-green" : "cmd-glow-cyan";
  return (
    <Card className={cn("gap-3 py-4", onClick && "cursor-pointer transition-shadow hover:shadow-md", className)} onClick={onClick}>
      <CardContent className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-xs font-medium uppercase tracking-wide text-emmuted">{label}</p>
          <p className="text-2xl font-bold tabular-nums">{value}</p>
          {sub && <p className="text-xs text-emmuted">{sub}</p>}
        </div>
        <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", ACCENT_TEXT[accent], ACCENT_GLOW[accent])}>
          <Icon className="size-5" />
        </div>
      </CardContent>
      {trend && (
        <CardContent className="pt-0">
          <span className={cn("inline-flex items-center gap-1 text-xs font-medium", trend === "up" ? "text-green" : "text-red")}>
            {trend === "up" ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            {trend === "up" ? "rising" : "falling"}
          </span>
        </CardContent>
      )}
    </Card>
  );
}

// ===== section header =====
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 pb-2">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="text-sm text-emmuted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// ===== empty state =====
export function EmptyState({ icon: Icon, title, subtitle }: { icon: LucideIcon; title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-emmuted">
        <Icon className="size-6" />
      </div>
      <p className="text-sm font-medium">{title}</p>
      {subtitle && <p className="max-w-xs text-xs text-emmuted">{subtitle}</p>}
    </div>
  );
}

// ===== live dot =====
export function LiveDot({ color = "green", className }: { color?: "green" | "amber" | "red" | "cyan"; className?: string }) {
  return <span className={cn("cmd-live-dot inline-block size-2 rounded-full", ACCENT_TEXT[color], className)} />;
}
