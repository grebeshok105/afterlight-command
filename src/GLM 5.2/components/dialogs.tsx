import { useState, useMemo } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useStore, type IncidentInput, type ShipmentInput, type ShelterResourceInput } from "../store/useStore";
import { assignmentWarnings, recommendedCrews, shelterPressurePct } from "../lib/calculations";
import {
  SEVERITY_ORDER, INCIDENT_STATUS_ORDER, SPEC_ORDER, CREW_STATUS_ORDER,
  SHIPMENT_TYPE_ORDER, PRIORITY_ORDER, SHIPMENT_STATUS_ORDER,
  SEVERITY_LABEL, INCIDENT_TYPE_LABEL, INCIDENT_STATUS_LABEL,
  SPEC_LABEL, CREW_STATUS_LABEL, EQUIPMENT_LABEL,
  SHIPMENT_TYPE_LABEL, PRIORITY_LABEL,
} from "../lib/constants";
import { SEVERITY_COLOR, INCIDENT_TYPE_COLOR, CREW_STATUS_COLOR } from "../lib/constants";
import { cn } from "@/lib/utils";
import { AlertTriangle, Check, TrendingDown } from "lucide-react";
import type { IncidentType, IncidentSeverity, ShipmentType, ShipmentPriority, CrewSpecialization } from "../types";

// ===== Create Incident Dialog =====
export function CreateIncidentDialog() {
  const open = useStore((s) => s.createIncidentOpen);
  const setOpen = useStore((s) => s.openCreateIncident);
  const districts = useStore((s) => s.districts);
  const createIncident = useStore((s) => s.createIncident);
  const toast = useStore((s) => s.toast);

  const [title, setTitle] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [severity, setSeverity] = useState<IncidentSeverity>("medium");
  const [type, setType] = useState<IncidentType>("infrastructure");
  const [affected, setAffected] = useState(50);
  const [eta, setEta] = useState(60);
  const [notes, setNotes] = useState("");

  function reset() {
    setTitle(""); setDistrictId(""); setSeverity("medium"); setType("infrastructure");
    setAffected(50); setEta(60); setNotes("");
  }

  function submit() {
    const input: IncidentInput = { title, districtId, severity, type, affectedPeople: affected, estimatedTimeMin: eta, notes };
    const res = createIncident(input);
    if (res.ok) { toast({ title: "Incident created", description: title, variant: "success" }); reset(); setOpen(false); }
    else toast({ title: "Cannot create", description: res.reason, variant: "error" });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Incident</DialogTitle>
          <DialogDescription>Log a new emergency event in the grid.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Transformer fire near 5th Ave" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>District</Label>
              <Select value={districtId} onValueChange={setDistrictId}>
                <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  {districts.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select value={severity} onValueChange={(v) => setSeverity(v as IncidentSeverity)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SEVERITY_ORDER.map((s) => <SelectItem key={s} value={s}>{SEVERITY_LABEL[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as IncidentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(INCIDENT_TYPE_LABEL) as IncidentType[]).map((t) => (
                    <SelectItem key={t} value={t}>{INCIDENT_TYPE_LABEL[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Affected people</Label>
              <Input type="number" min={0} value={affected} onChange={(e) => setAffected(+e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Est. resolution time (min)</Label>
            <Input type="number" min={0} value={eta} onChange={(e) => setEta(+e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional context…" rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit}>Create Incident</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== Create Shipment Dialog =====
export function CreateShipmentDialog() {
  const open = useStore((s) => s.createShipmentOpen);
  const setOpen = useStore((s) => s.openCreateShipment);
  const districts = useStore((s) => s.districts);
  const crews = useStore((s) => s.crews);
  const createShipment = useStore((s) => s.createShipment);
  const toast = useStore((s) => s.toast);

  const [type, setType] = useState<ShipmentType>("food");
  const [amount, setAmount] = useState(500);
  const [origin, setOrigin] = useState("Central Depot");
  const [destId, setDestId] = useState("");
  const [priority, setPriority] = useState<ShipmentPriority>("high");
  const [eta, setEta] = useState(30);
  const [crewId, setCrewId] = useState<string>("none");

  function reset() {
    setType("food"); setAmount(500); setOrigin("Central Depot"); setDestId("");
    setPriority("high"); setEta(30); setCrewId("none");
  }

  function submit() {
    const input: ShipmentInput = {
      type, amount, origin, destinationDistrictId: destId, priority, etaMin: eta,
      crewId: crewId === "none" ? null : crewId,
    };
    const res = createShipment(input);
    if (res.ok) { toast({ title: "Shipment created", description: `${type} → ${destId}`, variant: "success" }); reset(); setOpen(false); }
    else toast({ title: "Cannot create", description: res.reason, variant: "error" });
  }

  const freeCrews = crews.filter((c) => c.status === "available");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Shipment</DialogTitle>
          <DialogDescription>Dispatch resources to a district.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ShipmentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SHIPMENT_TYPE_ORDER.map((t) => <SelectItem key={t} value={t}>{SHIPMENT_TYPE_LABEL[t]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input type="number" min={1} value={amount} onChange={(e) => setAmount(+e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Origin</Label>
            <Input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="Central Depot" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Destination district</Label>
              <Select value={destId} onValueChange={setDestId}>
                <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  {districts.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as ShipmentPriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITY_ORDER.map((p) => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>ETA (min)</Label>
              <Input type="number" min={0} value={eta} onChange={(e) => setEta(+e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Assign crew</Label>
              <Select value={crewId} onValueChange={setCrewId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {freeCrews.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit}>Dispatch</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== Assign Crew Dialog =====
export function AssignCrewDialog() {
  const assignIncidentId = useStore((s) => s.assignIncidentId);
  const setOpen = useStore((s) => s.openAssignIncident);
  const getIncident = useStore((s) => s.getIncident);
  const crews = useStore((s) => s.crews);
  const assignCrew = useStore((s) => s.assignCrew);
  const toast = useStore((s) => s.toast);

  const incident = assignIncidentId ? getIncident(assignIncidentId) : undefined;
  const open = !!assignIncidentId;

  const recommended = useMemo(() => {
    if (!incident) return [];
    return recommendedCrews(incident, crews).slice(0, 6);
  }, [incident, crews]);

  const allCrews = useMemo(() => {
    if (!incident) return [];
    return [...crews].sort((a, b) => {
      const rec = recommended.findIndex((r) => r.crew.id === b.id) - recommended.findIndex((r) => r.crew.id === a.id);
      if (rec !== 0) return rec;
      return (a.status === "available" ? 0 : 1) - (b.status === "available" ? 0 : 1);
    });
  }, [crews, incident, recommended]);

  function handleAssign(crewId: string, force?: boolean) {
    if (!incident) return;
    const res = assignCrew(incident.id, crewId, force);
    if (res.ok) { toast({ title: "Crew assigned", variant: "success" }); setOpen(null); }
    else if (res.reason?.includes("Confirm")) {
      const res2 = assignCrew(incident.id, crewId, true);
      if (res2.ok) { toast({ title: "Crew reassigned", variant: "warning" }); setOpen(null); }
    } else toast({ title: "Cannot assign", description: res.reason, variant: "error" });
  }

  if (!incident) return null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && setOpen(null)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign Crew</DialogTitle>
          <DialogDescription className="truncate">"{incident.title}"</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2 max-h-[400px] overflow-y-auto cmd-scroll">
          {allCrews.map((c) => {
            const warnings = assignmentWarnings(c, incident);
            const isRec = recommended.some((r) => r.crew.id === c.id);
            const isAssigned = c.status === "assigned" && c.currentTask !== incident.id;
            return (
              <div
                key={c.id}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg border transition-colors",
                  isRec ? "border-primary/30 bg-primary/5" : "border-border",
                  c.status === "blocked" && "opacity-50",
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{c.name}</span>
                    {isRec && <span className="text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-primary/15 text-primary">Best fit</span>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {SPEC_LABEL[c.specialization]} · {c.successRate}% success · fatigue {c.fatigue}%
                  </div>
                  {warnings.length > 0 && (
                    <div className="flex items-center gap-1 mt-1 text-[10px] text-amber">
                      <AlertTriangle className="w-3 h-3" />
                      <span>{warnings.map((w) => w.message).join("; ")}</span>
                    </div>
                  )}
                </div>
                <div className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full", CREW_STATUS_COLOR[c.status])}>
                  {CREW_STATUS_LABEL[c.status]}
                </div>
                <Button
                  size="sm"
                  variant={isAssigned ? "outline" : "default"}
                  disabled={c.status === "blocked"}
                  onClick={() => handleAssign(c.id)}
                  className="shrink-0"
                >
                  {isAssigned ? "Reassign" : "Assign"}
                </Button>
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(null)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== Edit Shelter Dialog =====
export function EditShelterDialog() {
  const editShelterId = useStore((s) => s.editShelterId);
  const setOpen = useStore((s) => s.openEditShelter);
  const getShelter = useStore((s) => s.getShelter);
  const updateShelterResources = useStore((s) => s.updateShelterResources);
  const shelterEvacuate = useStore((s) => s.shelterEvacuate);
  const shelterAddFuel = useStore((s) => s.shelterAddFuel);

  const shelter = editShelterId ? getShelter(editShelterId) : undefined;
  const open = !!editShelterId;

  const [food, setFood] = useState(0);
  const [water, setWater] = useState(0);
  const [med, setMed] = useState(0);
  const [fuel, setFuel] = useState(0);
  const [evacAmount, setEvacAmount] = useState(20);
  const [initialized, setInitialized] = useState(false);

  // sync local state when shelter changes
  if (shelter && !initialized) {
    setFood(shelter.foodLevel); setWater(shelter.waterLevel);
    setMed(shelter.medicalSupplies); setFuel(shelter.generatorFuel);
    setInitialized(true);
  }
  if (!shelter && initialized) setInitialized(false);

  if (!shelter) return null;
  const pressure = Math.round(shelterPressurePct(shelter));

  function save() {
    const input: ShelterResourceInput = { foodLevel: food, waterLevel: water, medicalSupplies: med, generatorFuel: fuel };
    updateShelterResources(shelter!.id, input);
    setOpen(null);
    setInitialized(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) { setOpen(null); setInitialized(false); } }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{shelter.name}</DialogTitle>
          <DialogDescription>
            {shelter.occupants}/{shelter.capacity} occupants ({pressure}% load)
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {([
            { label: "Food", val: food, set: setFood, color: "bg-amber" },
            { label: "Water", val: water, set: setWater, color: "bg-cyan" },
            { label: "Medical", val: med, set: setMed, color: "bg-green" },
            { label: "Generator fuel", val: fuel, set: setFuel, color: "bg-red" },
          ] as const).map((r) => (
            <div key={r.label} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>{r.label}</Label>
                <span className="text-sm font-mono tabular-nums text-muted-foreground">{r.val}%</span>
              </div>
              <input
                type="range" min={0} max={100} value={r.val}
                onChange={(e) => r.set(+e.target.value)}
                className="w-full accent-primary h-1.5"
              />
            </div>
          ))}
          <div className="pt-2 border-t border-border">
            <Label className="mb-2 block">Quick actions</Label>
            <div className="flex items-center gap-2">
              <Input type="number" min={1} value={evacAmount} onChange={(e) => setEvacAmount(+e.target.value)} className="w-24" />
              <Button variant="outline" size="sm" onClick={() => { shelterEvacuate(shelter.id, evacAmount); setInitialized(false); }}>
                Evacuate
              </Button>
              <Button variant="outline" size="sm" onClick={() => { shelterAddFuel(shelter.id, 25); setInitialized(false); }}>
                +25% Fuel
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setOpen(null); setInitialized(false); }}>Cancel</Button>
          <Button onClick={save}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== Dispatch Resources Dialog =====
export function DispatchResourcesDialog() {
  const open = useStore((s) => s.dispatchResourcesOpen);
  const setOpen = useStore((s) => s.openDispatchResources);
  const districts = useStore((s) => s.districts);
  const sendResources = useStore((s) => s.sendResources);
  const toast = useStore((s) => s.toast);
  const [destId, setDestId] = useState("");
  const [type, setType] = useState<ShipmentType>("food");
  const [amount, setAmount] = useState(500);

  function submit() {
    if (!destId) { toast({ title: "Select a district", variant: "error" }); return; }
    sendResources(destId, type, amount);
    toast({ title: "Resources dispatched", description: `${type} → ${destId}`, variant: "success" });
    setOpen(false);
    setDestId(""); setAmount(500);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Dispatch Resources</DialogTitle>
          <DialogDescription>Send emergency supplies to a district.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>District</Label>
            <Select value={destId} onValueChange={setDestId}>
              <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>
                {districts.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Resource</Label>
              <Select value={type} onValueChange={(v) => setType(v as ShipmentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SHIPMENT_TYPE_ORDER.map((t) => <SelectItem key={t} value={t}>{SHIPMENT_TYPE_LABEL[t]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input type="number" min={1} value={amount} onChange={(e) => setAmount(+e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit}>Dispatch Now</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== All Dialogs Mount =====
export function AllDialogs() {
  return (
    <>
      <CreateIncidentDialog />
      <CreateShipmentDialog />
      <AssignCrewDialog />
      <EditShelterDialog />
      <DispatchResourcesDialog />
    </>
  );
}
