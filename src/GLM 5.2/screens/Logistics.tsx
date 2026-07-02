import { useMemo, useState } from "react";
import { useStore } from "../store/useStore";
import { isActiveShipment } from "../lib/calculations";
import { ShipmentStatusBadge, ShipmentPriorityBadge, SectionHeader, EmptyState } from "../components/primitives";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  SHIPMENT_TYPE_LABEL, SHIPMENT_TYPE_ORDER,
  SHIPMENT_STATUS_ORDER, SHIPMENT_STATUS_LABEL,
  PRIORITY_ORDER, PRIORITY_LABEL, PRIORITY_RANK,
} from "../lib/constants";
import type { ShipmentType, ShipmentStatus, ShipmentPriority } from "../types";
import { Truck, Plus, Search, Package, Clock, CheckCircle2, AlertTriangle } from "lucide-react";

export default function Logistics() {
  const {
    shipments, districts, crews, globalSearch,
    openCreateShipment, setShipmentPriority, assignShipmentCrew, markShipmentDelivered,
  } = useStore();

  const [filterType, setFilterType] = useState<ShipmentType | "all">("all");
  const [filterStatus, setFilterStatus] = useState<ShipmentStatus | "all">("all");
  const [sortBy, setSortBy] = useState<"priority" | "eta" | "status">("priority");

  const filtered = useMemo(() => {
    const list = shipments
      .filter((s) => filterType === "all" || s.type === filterType)
      .filter((s) => filterStatus === "all" || s.status === filterStatus)
      .filter((s) => {
        if (!globalSearch) return true;
        const q = globalSearch.toLowerCase();
        return s.id.toLowerCase().includes(q) || s.origin.toLowerCase().includes(q);
      });

    if (sortBy === "priority") list.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
    else if (sortBy === "eta") list.sort((a, b) => a.eta - b.eta);
    else list.sort((a, b) => SHIPMENT_STATUS_ORDER.indexOf(a.status) - SHIPMENT_STATUS_ORDER.indexOf(b.status));

    return list;
  }, [shipments, filterType, filterStatus, sortBy, globalSearch]);

  const inTransit = shipments.filter((s) => s.status === "in transit").length;
  const delayed = shipments.filter((s) => s.status === "delayed").length;
  const waiting = shipments.filter((s) => s.status === "waiting").length;

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Logistics"
        subtitle={`${inTransit} in transit · ${waiting} waiting · ${delayed} delayed`}
        action={<Button size="sm" onClick={() => openCreateShipment(true)}><Plus className="mr-1 size-4" /> New Shipment</Button>}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={filterType} onValueChange={(v) => setFilterType(v as ShipmentType | "all")}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {SHIPMENT_TYPE_ORDER.map((t) => <SelectItem key={t} value={t}>{SHIPMENT_TYPE_LABEL[t]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as ShipmentStatus | "all")}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {SHIPMENT_STATUS_ORDER.map((s) => <SelectItem key={s} value={s}>{SHIPMENT_STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as "priority" | "eta" | "status")}>
          <SelectTrigger className="w-[130px]"><SelectValue placeholder="Sort" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="priority">By priority</SelectItem>
            <SelectItem value="eta">By ETA</SelectItem>
            <SelectItem value="status">By status</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 && <EmptyState icon={Search} title="No shipments match" subtitle="Adjust filters or create a new shipment" />}

      <div className="space-y-2">
        {filtered.map((sh) => {
          const dest = districts.find((d) => d.id === sh.destinationDistrictId);
          const crew = sh.assignedCrewId ? crews.find((c) => c.id === sh.assignedCrewId) : null;
          const isDelayed = sh.status === "delayed";
          const isActive = isActiveShipment(sh.status);

          return (
            <Card key={sh.id} className={cn("py-3", isDelayed && "cmd-glow-red", sh.priority === "urgent" && isActive && "border-red/30")}>
              <CardContent className="flex items-center gap-4">
                {/* Type icon */}
                <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg",
                  sh.type === "fuel" ? "text-amber bg-amber-soft" :
                  sh.type === "medicine" ? "text-green bg-green-soft" :
                  sh.type === "water" ? "text-cyan bg-cyan-soft" :
                  sh.type === "food" ? "text-amber bg-amber-soft" :
                  "text-cyan bg-cyan-soft")}>
                  <Package className="size-5" />
                </div>

                {/* Main info */}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{SHIPMENT_TYPE_LABEL[sh.type]}</span>
                    <span className="text-sm tabular-nums text-emmuted">×{sh.amount}</span>
                    <ShipmentPriorityBadge priority={sh.priority} />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-emmuted">
                    <span>{sh.origin}</span>
                    <Truck className="size-3" />
                    <span className="truncate">{dest?.name ?? sh.destinationDistrictId}</span>
                    {crew && <><span>·</span><span>{crew.name}</span></>}
                  </div>
                </div>

                {/* Status + ETA */}
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <ShipmentStatusBadge status={sh.status} />
                  {isActive && (
                    <span className="flex items-center gap-1 text-xs text-emmuted">
                      <Clock className="size-3" />
                      {sh.eta <= 0 ? "Arriving" : `${sh.eta}m`}
                    </span>
                  )}
                </div>

                {/* Priority selector */}
                {isActive && (
                  <Select value={sh.priority} onValueChange={(v) => setShipmentPriority(sh.id, v as ShipmentPriority)}>
                    <SelectTrigger className="w-[100px] shrink-0 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PRIORITY_ORDER.map((p) => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}

                {/* Actions */}
                <div className="flex shrink-0 gap-1">
                  {sh.status === "in transit" && (
                    <Button size="sm" variant="outline" onClick={() => markShipmentDelivered(sh.id)}>
                      <CheckCircle2 className="size-3.5" /> Deliver
                    </Button>
                  )}
                  {sh.status === "waiting" && !crew && (
                    <Select value="" onValueChange={(v) => assignShipmentCrew(sh.id, v)}>
                      <SelectTrigger className="w-[90px] shrink-0 text-xs"><span className="text-emmuted">Assign</span></SelectTrigger>
                      <SelectContent>
                        {crews.filter((c) => c.status === "available").map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
