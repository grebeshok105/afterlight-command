import { useMemo, useState } from "react";
import { useStore } from "../store/useStore";
import { RequestStatusBadge, SectionHeader, EmptyState } from "../components/primitives";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  REQUEST_CATEGORY_LABEL, REQUEST_CATEGORY_ORDER,
  REQUEST_STATUS_ORDER, REQUEST_STATUS_LABEL,
} from "../lib/constants";
import type { RequestCategory, RequestStatus } from "../types";
import { timeAgo } from "../lib/format";
import { Inbox as InboxI, Search, Check, ArrowRight, AlertCircle, MessageSquare } from "lucide-react";

const URGENCY_STARS = [1, 2, 3, 4, 5];

export default function Inbox() {
  const {
    requests, districts, crews, globalSearch,
    acknowledgeRequest, assignRequestCrew, convertRequestToIncident, resolveRequest,
  } = useStore();

  const [filterCat, setFilterCat] = useState<RequestCategory | "all">("all");
  const [filterStatus, setFilterStatus] = useState<RequestStatus | "all">("all");

  const filtered = useMemo(() => {
    return requests
      .filter((r) => filterCat === "all" || r.category === filterCat)
      .filter((r) => filterStatus === "all" || r.status === filterStatus)
      .filter((r) => {
        if (!globalSearch) return true;
        const q = globalSearch.toLowerCase();
        return r.message.toLowerCase().includes(q) || r.id.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        // unread first, then by urgency desc, then by time
        const aUnread = a.status === "unread" ? 0 : 1;
        const bUnread = b.status === "unread" ? 0 : 1;
        if (aUnread !== bUnread) return aUnread - bUnread;
        if (b.urgency !== a.urgency) return b.urgency - a.urgency;
        return a.createdAt - b.createdAt;
      });
  }, [requests, filterCat, filterStatus, globalSearch]);

  const unread = requests.filter((r) => r.status === "unread").length;
  const urgent = requests.filter((r) => r.urgency >= 4 && r.status !== "resolved").length;

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Citizen Inbox"
        subtitle={`${unread} unread · ${urgent} urgent open`}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={filterCat} onValueChange={(v) => setFilterCat(v as RequestCategory | "all")}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {REQUEST_CATEGORY_ORDER.map((c) => <SelectItem key={c} value={c}>{REQUEST_CATEGORY_LABEL[c]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as RequestStatus | "all")}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {REQUEST_STATUS_ORDER.map((s) => <SelectItem key={s} value={s}>{REQUEST_STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 && <EmptyState icon={Search} title="No requests match" subtitle="Adjust filters" />}

      <div className="space-y-2">
        {filtered.map((r) => {
          const district = districts.find((d) => d.id === r.districtId);
          const isUnread = r.status === "unread";
          const isUrgent = r.urgency >= 4;

          return (
            <Card key={r.id} className={cn("py-3", isUnread && "border-cyan/30", isUrgent && isUnread && "cmd-glow-red")}>
              <CardContent className="flex items-start gap-3">
                {/* Urgency indicator */}
                <div className="flex shrink-0 flex-col items-center gap-0.5 pt-0.5">
                  {URGENCY_STARS.map((n) => (
                    <span
                      key={n}
                      className={cn("size-1.5 rounded-full", n <= r.urgency ? (r.urgency >= 4 ? "bg-[var(--em-red)]" : "bg-[var(--em-amber)]") : "bg-secondary")}
                    />
                  ))}
                </div>

                {/* Message */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded px-1.5 py-0.5 text-xs font-medium bg-secondary text-emmuted">
                      {REQUEST_CATEGORY_LABEL[r.category]}
                    </span>
                    {isUnread && <span className="rounded px-1.5 py-0.5 text-xs font-bold text-cyan bg-cyan-soft">NEW</span>}
                    <span className="text-xs text-emmuted">{district?.name}</span>
                    <span className="text-xs text-emmuted">· {timeAgo(r.createdAt)}</span>
                  </div>
                  <p className={cn("text-sm leading-snug", isUnread ? "font-medium" : "text-emmuted")}>{r.message}</p>
                </div>

                {/* Status + Actions */}
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <RequestStatusBadge status={r.status} />
                  <div className="flex gap-1">
                    {r.status === "unread" && (
                      <Button size="sm" variant="outline" onClick={() => acknowledgeRequest(r.id)}>
                        <Check className="size-3" /> Ack
                      </Button>
                    )}
                    {(r.status === "acknowledged" || r.status === "unread") && (
                      <Select value="" onValueChange={(v) => assignRequestCrew(r.id, v)}>
                        <SelectTrigger className="h-7 w-[90px] text-xs"><span className="text-emmuted">Dispatch</span></SelectTrigger>
                        <SelectContent>
                          {crews.filter((c) => c.status === "available").map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {r.status !== "resolved" && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => convertRequestToIncident(r.id)}>
                          <AlertCircle className="size-3" /> Escalate
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => resolveRequest(r.id)}>
                          <ArrowRight className="size-3" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
