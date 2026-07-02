import { useMemo, useState } from "react";
import { useStore } from "../store/useStore";
import { isOpenIncident, sortBySeverity, assignmentWarnings } from "../lib/calculations";
import {
  SeverityBadge, IncidentStatusBadge, SpecBadge, RiskPill, EmptyState, SectionHeader,
} from "../components/primitives";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { timeAgo } from "../lib/format";
import { INCIDENT_TYPE_LABEL, INCIDENT_STATUS_ORDER, INCIDENT_STATUS_LABEL, SEVERITY_ORDER } from "../lib/constants";
import type { IncidentSeverity, IncidentStatus } from "../types";
import { AlertTriangle, Search, Plus, Users, Clock, UserCheck, Flag, FileText, ArrowLeft } from "lucide-react";

export default function Incidents() {
  const {
    incidents, districts, crews, globalSearch,
    selectedIncidentId, selectIncident,
    openCreateIncident, openAssignIncident,
    setIncidentStatus, addIncidentNote,
  } = useStore();

  const [filterSeverity, setFilterSeverity] = useState<IncidentSeverity | "all">("all");
  const [filterStatus, setFilterStatus] = useState<IncidentStatus | "all">("all");
  const [filterDistrict, setFilterDistrict] = useState<string | "all">("all");
  const [noteDraft, setNoteDraft] = useState("");

  const filtered = useMemo(() => {
    return incidents
      .filter((i) => filterSeverity === "all" || i.severity === filterSeverity)
      .filter((i) => filterStatus === "all" || i.status === filterStatus)
      .filter((i) => filterDistrict === "all" || i.districtId === filterDistrict)
      .filter((i) => {
        if (!globalSearch) return true;
        const q = globalSearch.toLowerCase();
        return i.title.toLowerCase().includes(q) || i.notes.toLowerCase().includes(q) || i.id.toLowerCase().includes(q);
      })
      .sort(sortBySeverity);
  }, [incidents, filterSeverity, filterStatus, filterDistrict, globalSearch]);

  const selected = incidents.find((i) => i.id === selectedIncidentId);
  const selectedCrew = selected?.assignedCrewId ? crews.find((c) => c.id === selected.assignedCrewId) : null;
  const selectedDistrict = selected ? districts.find((d) => d.id === selected.districtId) : null;
  const warnings = selected && selectedCrew ? assignmentWarnings(selectedCrew, selected) : [];

  const openCount = incidents.filter((i) => isOpenIncident(i.status)).length;

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Incidents"
        subtitle={`${openCount} open · ${filtered.length} shown`}
        action={<Button size="sm" onClick={() => openCreateIncident(true)}><Plus className="mr-1 size-4" /> New Incident</Button>}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={filterSeverity} onValueChange={(v) => setFilterSeverity(v as IncidentSeverity | "all")}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            {SEVERITY_ORDER.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as IncidentStatus | "all")}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {INCIDENT_STATUS_ORDER.map((s) => <SelectItem key={s} value={s}>{INCIDENT_STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterDistrict} onValueChange={(v) => setFilterDistrict(v)}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="District" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All districts</SelectItem>
            {districts.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
        {/* List */}
        <div className="space-y-2">
          {filtered.length === 0 && <EmptyState icon={Search} title="No incidents match" subtitle="Adjust filters or create a new one" />}
          {filtered.map((inc) => {
            const d = districts.find((x) => x.id === inc.districtId);
            const isActive = inc.id === selectedIncidentId;
            return (
              <Card
                key={inc.id}
                className={cn("cursor-pointer py-3 transition-all", isActive ? "border-amber cmd-glow-amber" : "hover:border-amber/30")}
                onClick={() => selectIncident(inc.id)}
              >
                <CardContent className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium leading-snug">{inc.title}</p>
                    <SeverityBadge severity={inc.severity} />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-emmuted">
                    <span className="capitalize">{INCIDENT_TYPE_LABEL[inc.type]}</span>
                    <span>·</span>
                    <span>{d?.name ?? inc.districtId}</span>
                    <span>·</span>
                    <Clock className="size-3" />
                    <span>{timeAgo(inc.reportedAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <IncidentStatusBadge status={inc.status} />
                    {inc.assignedCrewId && <span className="text-xs text-emmuted">→ {crews.find((c) => c.id === inc.assignedCrewId)?.name}</span>}
                    <span className="ml-auto flex items-center gap-1 text-xs text-emmuted"><Users className="size-3" />{inc.affectedPeople}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Detail panel */}
        <div className="lg:sticky lg:top-4 lg:self-start">
          {!selected ? (
            <Card><CardContent className="py-12">
              <EmptyState icon={AlertTriangle} title="Select an incident" subtitle="Click any incident to view details, assign crews, and update status" />
            </CardContent></Card>
          ) : (
            <Card>
              <CardContent className="space-y-4 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-semibold leading-snug">{selected.title}</p>
                    <p className="mt-0.5 text-xs text-emmuted">{selected.id} · {timeAgo(selected.reportedAt)}</p>
                  </div>
                  <SeverityBadge severity={selected.severity} />
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-xs text-emmuted">Type</span><p className="font-medium capitalize">{INCIDENT_TYPE_LABEL[selected.type]}</p></div>
                  <div><span className="text-xs text-emmuted">District</span><p className="font-medium">{selectedDistrict?.name}</p></div>
                  <div><span className="text-xs text-emmuted">Affected</span><p className="font-medium">{selected.affectedPeople} people</p></div>
                  <div><span className="text-xs text-emmuted">Est. time</span><p className="font-medium">{selected.estimatedTime} min</p></div>
                </div>

                {selectedDistrict && (
                  <div className="flex items-center gap-2">
                    <RiskPill level={selectedDistrict.riskLevel} />
                    <IncidentStatusBadge status={selected.status} />
                  </div>
                )}

                {/* Crew assignment */}
                <div className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wide text-emmuted">Assigned Crew</span>
                    {selected.assignedCrewId && (
                      <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => openAssignIncident(selected.id)}>Change</Button>
                    )}
                  </div>
                  {selectedCrew ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{selectedCrew.name}</span>
                        <SpecBadge spec={selectedCrew.specialization} />
                      </div>
                      {warnings.length > 0 && (
                        <div className="space-y-1">
                          {warnings.map((w, i) => (
                            <div key={i} className="flex items-center gap-1.5 text-xs text-amber">
                              <Flag className="size-3" /> {w.message}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Button size="sm" className="w-full" onClick={() => openAssignIncident(selected.id)}>
                      <UserCheck className="mr-1 size-4" /> Assign Crew
                    </Button>
                  )}
                </div>

                {/* Status actions */}
                <div className="flex flex-wrap gap-2">
                  {INCIDENT_STATUS_ORDER.filter((s) => s !== selected.status).map((s) => (
                    <Button
                      key={s}
                      variant="outline"
                      size="sm"
                      onClick={() => setIncidentStatus(selected.id, s)}
                    >
                      {s === "resolved" && "✓ "}{INCIDENT_STATUS_LABEL[s]}
                    </Button>
                  ))}
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-emmuted">
                    <FileText className="size-3" /> Notes
                  </div>
                  {selected.notes && (
                    <div className="rounded-lg bg-secondary p-3 text-sm leading-relaxed whitespace-pre-wrap">{selected.notes}</div>
                  )}
                  <div className="flex gap-2">
                    <Textarea
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Add a note…"
                      className="min-h-[60px] resize-none text-sm"
                    />
                    <Button
                      size="sm"
                      className="shrink-0"
                      disabled={!noteDraft.trim()}
                      onClick={() => { addIncidentNote(selected.id, noteDraft.trim()); setNoteDraft(""); }}
                    >Add</Button>
                  </div>
                </div>

                {/* History */}
                {selected.history.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-emmuted">History</span>
                    {selected.history.slice(-4).reverse().map((h, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-emmuted">
                        <span className="size-1.5 rounded-full bg-current text-cyan" />
                        <span>{h.status}</span>
                        <span>·</span>
                        <span>{timeAgo(h.at)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <Button variant="ghost" size="sm" className="w-full" onClick={() => selectIncident(null)}>
                  <ArrowLeft className="mr-1 size-3.5" /> Close
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
