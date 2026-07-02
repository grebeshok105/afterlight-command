import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type {
  District,
  Incident,
  Crew,
  Shelter,
  Shipment,
  CitizenRequest,
  TimelineEvent,
  IncidentStatus,
  IncidentSeverity,
  IncidentType,
  ShipmentType,
  ShipmentPriority,
  CrewSpecialization,
} from "../types";
import {
  districts as mockDistricts,
  incidents as mockIncidents,
  crews as mockCrews,
  shelters as mockShelters,
  shipments as mockShipments,
  citizenRequests as mockRequests,
  initialTimeline as mockTimeline,
} from "../data/mock";
import {
  assignmentWarnings,
  deriveShelterStatus,
  shelterPressurePct,
} from "../lib/calculations";
import { SEVERITY_RANK } from "../lib/constants";

export type ViewKey =
  | "overview"
  | "map"
  | "incidents"
  | "crews"
  | "shelters"
  | "logistics"
  | "inbox"
  | "analytics"
  | "simulator";

export type Toast = {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "warning" | "error" | "info";
};

export type IncidentInput = {
  title: string;
  districtId: string;
  severity: IncidentSeverity;
  type: IncidentType;
  affectedPeople: number;
  estimatedTimeMin: number;
  notes: string;
};

export type ShipmentInput = {
  type: ShipmentType;
  amount: number;
  origin: string;
  destinationDistrictId: string;
  priority: ShipmentPriority;
  etaMin: number;
  crewId?: string | null;
};

export type ShelterResourceInput = {
  foodLevel: number;
  waterLevel: number;
  medicalSupplies: number;
  generatorFuel: number;
};

type ScenarioPreview = {
  text: string;
  projected: {
    cityCrisis: number | null;
    availableCrews: number | null;
    openIncidents: number | null;
    overloadedShelters: number | null;
    avgRecovery: number | null;
  };
};

interface State {
  districts: District[];
  incidents: Incident[];
  crews: Crew[];
  shelters: Shelter[];
  shipments: Shipment[];
  requests: CitizenRequest[];
  timeline: TimelineEvent[];

  // ui
  view: ViewKey;
  globalSearch: string;
  selectedIncidentId: string | null;
  selectedDistrictId: string | null;
  priorityDistrictId: string | null;
  createIncidentOpen: boolean;
  createShipmentOpen: boolean;
  editShelterId: string | null;
  assignIncidentId: string | null;
  dispatchResourcesOpen: boolean;
  loadingView: boolean;
  toasts: Toast[];

  // simulator
  activeScenarioId: string | null;
  scenarioTargetDistrictId: string | null;
  scenarioPreview: ScenarioPreview | null;

  // ----- selectors-ish getters -----
  getIncident: (id: string) => Incident | undefined;
  getCrew: (id: string) => Crew | undefined;
  getDistrict: (id: string) => District | undefined;
  getShelter: (id: string) => Shelter | undefined;

  // ----- ui actions -----
  setView: (v: ViewKey) => void;
  setGlobalSearch: (s: string) => void;
  selectIncident: (id: string | null) => void;
  selectDistrict: (id: string | null) => void;
  openCreateIncident: (open: boolean) => void;
  openCreateShipment: (open: boolean) => void;
  openEditShelter: (id: string | null) => void;
  openAssignIncident: (id: string | null) => void;
  openDispatchResources: (open: boolean) => void;
  toast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;

  // ----- incident actions -----
  assignCrew: (incidentId: string, crewId: string, force?: boolean) => { ok: boolean; reason?: string };
  setIncidentStatus: (id: string, status: IncidentStatus) => void;
  addIncidentNote: (id: string, note: string) => void;
  createIncident: (input: IncidentInput) => { ok: boolean; reason?: string };

  // ----- crew actions -----
  restCrew: (crewId: string) => void;
  advanceTime: () => void;

  // ----- shelter actions -----
  updateShelterResources: (id: string, input: ShelterResourceInput) => void;
  shelterEvacuate: (id: string, amount: number) => void;
  shelterAddFuel: (id: string, amountPct: number) => void;
  shelterSendShipment: (shelterId: string, type: ShipmentType, amount: number) => void;

  // ----- shipment actions -----
  createShipment: (input: ShipmentInput) => { ok: boolean; reason?: string };
  setShipmentPriority: (id: string, priority: ShipmentPriority) => void;
  assignShipmentCrew: (id: string, crewId: string | null) => void;
  markShipmentDelivered: (id: string) => void;

  // ----- request actions -----
  acknowledgeRequest: (id: string) => void;
  assignRequestCrew: (id: string, crewId: string) => void;
  convertRequestToIncident: (id: string) => void;
  resolveRequest: (id: string) => void;

  // ----- district actions -----
  markDistrictPriority: (id: string) => void;
  simulateRecovery: (id: string, delta: number) => void;
  sendResources: (districtId: string, type: ShipmentType, amount: number) => void;

  // ----- simulator -----
  setScenarioTarget: (districtId: string | null) => void;
  selectScenario: (id: string | null) => void;
  applyScenario: () => void;
  resetPreview: () => void;
}

let toastSeq = 0;
let entSeq = 1000;
const nextId = (p: string) => `${p}-${++entSeq}`;

function applyShipmentToShelter(shelter: Shelter, type: ShipmentType, amount: number): Shelter {
  // delivered shipment replenishes the matching resource at destination shelters.
  const next = { ...shelter };
  const bump = (cur: number, add: number) => Math.min(100, Math.max(0, cur + add));
  switch (type) {
    case "food": next.foodLevel = bump(next.foodLevel, amount); break;
    case "water": next.waterLevel = bump(next.waterLevel, amount); break;
    case "medicine": next.medicalSupplies = bump(next.medicalSupplies, amount); break;
    case "fuel": next.generatorFuel = bump(next.generatorFuel, amount); break;
    case "batteries": next.foodLevel = bump(next.foodLevel, amount / 2); break;
    case "blankets": next.medicalSupplies = bump(next.medicalSupplies, amount / 3); break;
  }
  next.status = deriveShelterStatus(next);
  return next;
}

function pushTimeline(list: TimelineEvent[], ev: Omit<TimelineEvent, "id" | "tone"> & { tone?: TimelineEvent["tone"] }): TimelineEvent[] {
  return [{ ...ev, id: nextId("t"), tone: ev.tone ?? "cyan" } as TimelineEvent, ...list].slice(0, 40);
}

export const useStore = create<State>()(
  immer((set, get) => ({
    districts: mockDistricts,
    incidents: mockIncidents,
    crews: mockCrews,
    shelters: mockShelters,
    shipments: mockShipments,
    requests: mockRequests,
    timeline: mockTimeline,

    view: "overview",
    globalSearch: "",
    selectedIncidentId: null,
    selectedDistrictId: null,
    priorityDistrictId: null,
    createIncidentOpen: false,
    createShipmentOpen: false,
    editShelterId: null,
    assignIncidentId: null,
    dispatchResourcesOpen: false,
    loadingView: false,
    toasts: [],

    activeScenarioId: null,
    scenarioTargetDistrictId: null,
    scenarioPreview: null,

    getIncident: (id) => get().incidents.find((i) => i.id === id),
    getCrew: (id) => get().crews.find((c) => c.id === id),
    getDistrict: (id) => get().districts.find((d) => d.id === id),
    getShelter: (id) => get().shelters.find((s) => s.id === id),

    setView: (v) =>
      set((s) => {
        if (s.view === v) return;
        s.view = v;
        s.loadingView = true;
      }),
    setGlobalSearch: (val) => set((s) => { s.globalSearch = val; }),
    selectIncident: (id) => set((s) => { s.selectedIncidentId = id; }),
    selectDistrict: (id) => set((s) => { s.selectedDistrictId = id; }),
    openCreateIncident: (open) => set((s) => { s.createIncidentOpen = open; }),
    openCreateShipment: (open) => set((s) => { s.createShipmentOpen = open; }),
    openEditShelter: (id) => set((s) => { s.editShelterId = id; }),
    openAssignIncident: (id) => set((s) => { s.assignIncidentId = id; }),
    openDispatchResources: (open) => set((s) => { s.dispatchResourcesOpen = open; }),

    toast: (t) =>
      set((s) => {
        const id = `t-${++toastSeq}`;
        s.toasts.push({ ...t, id });
        setTimeout(() => get().dismissToast(id), 4200);
      }),
    dismissToast: (id) => set((s) => { s.toasts = s.toasts.filter((t) => t.id !== id); }),

    // ===== incidents =====
    assignCrew: (incidentId, crewId, force = false) => {
      const st = get();
      const incident = st.incidents.find((i) => i.id === incidentId);
      const crew = st.crews.find((c) => c.id === crewId);
      if (!incident || !crew) return { ok: false, reason: "Missing incident or crew." };
      if (crew.status === "blocked") return { ok: false, reason: "Crew is blocked and cannot be assigned." };
      if (crew.status === "assigned" && crew.currentTask !== incidentId && !force) {
        return { ok: false, reason: `${crew.name} is already assigned. Confirm to reassign.` };
      }
      const warnings = assignmentWarnings(crew, incident);
      const fatigued = warnings.some((w) => w.type === "fatigue");
      const fit = warnings.some((w) => w.type === "specialization");

      set((s) => {
        const inc = s.incidents.find((i) => i.id === incidentId)!;
        const cr = s.crews.find((c) => c.id === crewId)!;
        inc.assignedCrewId = crewId;
        inc.status = inc.status === "new" ? "assigned" : "in progress";
        inc.history.push({ status: inc.status, at: Date.now() });
        cr.status = "assigned";
        cr.currentTask = incidentId;
        cr.districtId = inc.districtId;
        // heavy incidents increase fatigue
        const sev = SEVERITY_RANK[inc.severity];
        cr.fatigue = Math.min(100, cr.fatigue + 5 + sev * 4);
        s.timeline = pushTimeline(s.timeline, {
          at: Date.now(),
          kind: "crew",
          tone: "cyan",
          text: `${cr.name} assigned to "${inc.title}".`,
        });
      });
      get().toast({
        title: "Crew assigned",
        description: `${crew.name} → ${incident.title}`,
        variant: fatigued || fit ? "warning" : "success",
      });
      if (fit) get().toast({ title: "Specialization warning", description: "Crew specialization is a poor fit for this incident type.", variant: "warning" });
      if (fatigued) get().toast({ title: "Fatigue warning", description: `${crew.name} fatigue above 80%.`, variant: "warning" });
      return { ok: true };
    },

    setIncidentStatus: (id, status) =>
      set((s) => {
        const inc = s.incidents.find((i) => i.id === id);
        if (!inc) return;
        inc.status = status;
        inc.history.push({ status, at: Date.now() });
        if (status === "resolved" && inc.assignedCrewId) {
          const cr = s.crews.find((c) => c.id === inc.assignedCrewId);
          if (cr) { cr.status = "available"; cr.currentTask = null; }
        }
        if (status === "blocked" && inc.assignedCrewId) {
          const cr = s.crews.find((c) => c.id === inc.assignedCrewId);
          if (cr) { cr.status = "available"; cr.currentTask = null; inc.assignedCrewId = null; }
        }
        s.timeline = pushTimeline(s.timeline, {
          at: Date.now(),
          kind: "incident",
          tone: status === "resolved" ? "green" : status === "blocked" ? "red" : "amber",
          text: `"${inc.title}" marked ${status}.`,
        });
      }),

    addIncidentNote: (id, note) =>
      set((s) => {
        const inc = s.incidents.find((i) => i.id === id);
        if (!inc) return;
        inc.notes = inc.notes ? `${inc.notes}\n${note}` : note;
      }),

    createIncident: (input) => {
      if (!input.title.trim()) return { ok: false, reason: "Title is required." };
      if (!input.districtId) return { ok: false, reason: "District is required." };
      if (input.affectedPeople < 0) return { ok: false, reason: "Affected people cannot be negative." };
      set((s) => {
        const id = nextId("inc");
        s.incidents.unshift({
          id,
          title: input.title.trim(),
          districtId: input.districtId,
          severity: input.severity,
          type: input.type,
          status: "new",
          reportedAt: Date.now(),
          affectedPeople: input.affectedPeople,
          assignedCrewId: null,
          estimatedTime: input.estimatedTimeMin,
          notes: input.notes,
          history: [{ status: "new", at: Date.now() }],
        });
        const d = s.districts.find((d) => d.id === input.districtId);
        if (d) d.lastUpdated = Date.now();
        s.timeline = pushTimeline(s.timeline, {
          at: Date.now(),
          kind: "incident",
          text: `New incident reported: "${input.title.trim()}".`,
        });
      });
      get().toast({ title: "Incident created", description: input.title, variant: "success" });
      return { ok: true };
    },

    // ===== crews =====
    restCrew: (crewId) =>
      set((s) => {
        const cr = s.crews.find((c) => c.id === crewId);
        if (!cr) return;
        if (cr.status === "assigned") {
          // can't rest an assigned crew without resolving
          get().toast({ title: "Cannot rest", description: `${cr.name} is on an active task.`, variant: "error" });
          return;
        }
        cr.status = "resting";
        cr.currentTask = null;
        cr.fatigue = Math.max(0, cr.fatigue - 15);
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "crew", text: `${cr.name} sent to rest.` });
      }),

    advanceTime: () =>
      set((s) => {
        // resting crews recover; assigned crews tire slightly; shipment ETAs tick down
        for (const cr of s.crews) {
          if (cr.status === "resting") cr.fatigue = Math.max(0, cr.fatigue - 18);
          if (cr.status === "assigned") cr.fatigue = Math.min(100, cr.fatigue + 4);
        }
        for (const sh of s.shipments) {
          if (sh.status === "in transit" || sh.status === "waiting") {
            sh.eta = Math.max(0, sh.eta - 10);
            if (sh.eta <= 0 && sh.status === "in transit") {
              // auto-deliver when ETA hits 0
              sh.status = "delivered";
              const destShelters = s.shelters.filter((x) => x.districtId === sh.destinationDistrictId);
              if (destShelters.length > 0) {
                const per = sh.amount / destShelters.length;
                for (const ds of destShelters) {
                  const idx = s.shelters.indexOf(ds);
                  s.shelters[idx] = applyShipmentToShelter(ds, sh.type, per);
                }
              }
            }
          }
        }
        for (const d of s.districts) d.lastUpdated = Date.now();
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "system", tone: "cyan", text: "Time advanced ~10 minutes across the grid." });
      }),

    // ===== shelters =====
    updateShelterResources: (id, input) =>
      set((s) => {
        const sh = s.shelters.find((x) => x.id === id);
        if (!sh) return;
        sh.foodLevel = Math.min(100, Math.max(0, input.foodLevel));
        sh.waterLevel = Math.min(100, Math.max(0, input.waterLevel));
        sh.medicalSupplies = Math.min(100, Math.max(0, input.medicalSupplies));
        sh.generatorFuel = Math.min(100, Math.max(0, input.generatorFuel));
        sh.status = deriveShelterStatus(sh);
        get().toast({ title: "Shelter supplies updated", description: sh.name, variant: "success" });
      }),

    shelterEvacuate: (id, amount) =>
      set((s) => {
        const sh = s.shelters.find((x) => x.id === id);
        if (!sh) return;
        sh.occupants = Math.max(0, sh.occupants - amount);
        sh.status = deriveShelterStatus(sh);
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "shelter", text: `${amount} people evacuated from ${sh.name}.` });
        get().toast({ title: "Evacuation complete", description: `${amount} people moved out of ${sh.name}.`, variant: "success" });
      }),

    shelterAddFuel: (id, amountPct) =>
      set((s) => {
        const sh = s.shelters.find((x) => x.id === id);
        if (!sh) return;
        sh.generatorFuel = Math.min(100, Math.max(0, sh.generatorFuel + amountPct));
        get().toast({ title: "Emergency fuel added", description: `${sh.name} +${amountPct}% fuel.`, variant: "success" });
      }),

    shelterSendShipment: (shelterId, type, amount) => {
      const sh = get().shelters.find((x) => x.id === shelterId);
      if (!sh) return;
      get().createShipment({
        type,
        amount,
        origin: `Shelter ${sh.name}`,
        destinationDistrictId: sh.districtId,
        priority: "high",
        etaMin: 30,
        crewId: null,
      });
    },

    // ===== shipments =====
    createShipment: (input) => {
      if (!input.destinationDistrictId) return { ok: false, reason: "Destination is required." };
      if (input.amount <= 0) return { ok: false, reason: "Amount must be greater than 0." };
      if (input.etaMin < 0) return { ok: false, reason: "ETA cannot be negative." };
      set((s) => {
        const id = nextId("shp");
        s.shipments.unshift({
          id,
          type: input.type,
          amount: input.amount,
          origin: input.origin || "Central Depot",
          destinationDistrictId: input.destinationDistrictId,
          status: input.crewId ? "in transit" : "waiting",
          priority: input.priority,
          eta: input.etaMin,
          assignedCrewId: input.crewId ?? null,
        });
        if (input.crewId) {
          const cr = s.crews.find((c) => c.id === input.crewId);
          if (cr && cr.status === "available") {
            cr.status = "assigned";
            cr.currentTask = id;
          }
        }
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "shipment", text: `Shipment ${id} (${input.type}) dispatched to ${input.destinationDistrictId}.` });
      });
      get().toast({ title: "Shipment created", description: `${input.type} → ${input.destinationDistrictId}`, variant: "success" });
      return { ok: true };
    },

    setShipmentPriority: (id, priority) =>
      set((s) => {
        const sh = s.shipments.find((x) => x.id === id);
        if (sh) sh.priority = priority;
      }),

    assignShipmentCrew: (id, crewId) =>
      set((s) => {
        const sh = s.shipments.find((x) => x.id === id);
        if (!sh) return;
        // free previous crew
        if (sh.assignedCrewId) {
          const prev = s.crews.find((c) => c.id === sh.assignedCrewId);
          if (prev && prev.currentTask === id) { prev.status = "available"; prev.currentTask = null; }
        }
        sh.assignedCrewId = crewId;
        if (crewId) {
          const cr = s.crews.find((c) => c.id === crewId);
          if (cr) {
            if (cr.status === "blocked") { get().toast({ title: "Cannot assign", description: "Crew is blocked.", variant: "error" }); sh.assignedCrewId = null; return; }
            cr.status = "assigned"; cr.currentTask = id;
          }
          if (sh.status === "waiting") sh.status = "in transit";
        }
      }),

    markShipmentDelivered: (id) =>
      set((s) => {
        const sh = s.shipments.find((x) => x.id === id);
        if (!sh) return;
        if (!sh.destinationDistrictId) { get().toast({ title: "Cannot deliver", description: "Shipment has no destination.", variant: "error" }); return; }
        sh.status = "delivered";
        const destShelters = s.shelters.filter((x) => x.districtId === sh.destinationDistrictId);
        if (destShelters.length > 0) {
          const per = sh.amount / destShelters.length;
          for (const ds of destShelters) {
            const idx = s.shelters.indexOf(ds);
            s.shelters[idx] = applyShipmentToShelter(ds, sh.type, per);
          }
        }
        // also nudge district resource score up slightly
        const d = s.districts.find((d) => d.id === sh.destinationDistrictId);
        if (d) d.resourceScore = Math.min(100, d.resourceScore + 3);
        if (sh.assignedCrewId) {
          const cr = s.crews.find((c) => c.id === sh.assignedCrewId);
          if (cr) { cr.status = "available"; cr.currentTask = null; }
        }
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "shipment", text: `Shipment ${id} delivered to ${sh.destinationDistrictId}.` });
        get().toast({ title: "Shipment delivered", description: `Resources distributed to ${sh.destinationDistrictId}.`, variant: "success" });
      }),

    // ===== requests =====
    acknowledgeRequest: (id) =>
      set((s) => {
        const r = s.requests.find((x) => x.id === id);
        if (r && r.status === "unread") r.status = "acknowledged";
      }),

    assignRequestCrew: (id, crewId) =>
      set((s) => {
        const r = s.requests.find((x) => x.id === id);
        if (!r) return;
        r.status = "assigned";
        r.assignedCrewId = crewId;
        const cr = s.crews.find((c) => c.id === crewId);
        if (cr && cr.status === "available") { cr.status = "assigned"; cr.currentTask = r.id; }
        get().toast({ title: "Request assigned", description: `${cr?.name ?? crewId} dispatched.`, variant: "success" });
      }),

    convertRequestToIncident: (id) =>
      set((s) => {
        const r = s.requests.find((x) => x.id === id);
        if (!r) return;
        const incId = nextId("inc");
        const typeMap: Record<string, IncidentType> = {
          medical: "medical",
          food: "infrastructure",
          water: "water",
          evacuation: "infrastructure",
          safety: "security",
          information: "communication",
        };
        const sev: IncidentSeverity = r.urgency >= 5 ? "critical" : r.urgency >= 4 ? "high" : r.urgency >= 3 ? "medium" : "low";
        s.incidents.unshift({
          id: incId,
          title: `From citizen request: ${r.category}`,
          districtId: r.districtId,
          severity: sev,
          type: typeMap[r.category] ?? "infrastructure",
          status: "new",
          reportedAt: Date.now(),
          affectedPeople: r.urgency * 2,
          assignedCrewId: null,
          estimatedTime: 60,
          notes: `Converted from request ${r.id}: ${r.message}`,
          history: [{ status: "new", at: Date.now() }],
        });
        r.status = "assigned";
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "incident", text: `Citizen request ${r.id} converted to incident ${incId}.` });
        get().toast({ title: "Converted to incident", description: `New incident created from request ${r.id}.`, variant: "success" });
      }),

    resolveRequest: (id) =>
      set((s) => {
        const r = s.requests.find((x) => x.id === id);
        if (!r) return;
        r.status = "resolved";
        if (r.assignedCrewId) {
          const cr = s.crews.find((c) => c.id === r.assignedCrewId);
          if (cr && cr.currentTask === r.id) { cr.status = "available"; cr.currentTask = null; }
        }
        get().toast({ title: "Request resolved", description: r.id, variant: "success" });
      }),

    // ===== districts =====
    markDistrictPriority: (id) =>
      set((s) => {
        s.priorityDistrictId = s.priorityDistrictId === id ? null : id;
        const d = s.districts.find((x) => x.id === id);
        get().toast({
          title: s.priorityDistrictId ? "Priority district set" : "Priority cleared",
          description: d?.name,
          variant: s.priorityDistrictId ? "warning" : "info",
        });
      }),

    simulateRecovery: (id, delta) =>
      set((s) => {
        const d = s.districts.find((x) => x.id === id);
        if (!d) return;
        d.recoveryProgress = Math.min(100, Math.max(0, d.recoveryProgress + delta));
        d.lastUpdated = Date.now();
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "district", tone: "green", text: `${d.name} recovery ${delta > 0 ? "+" : ""}${delta}% → ${d.recoveryProgress}%.` });
        get().toast({ title: "Recovery simulated", description: `${d.name}: ${d.recoveryProgress}%`, variant: "info" });
      }),

    sendResources: (districtId, type, amount) =>
      set((s) => {
        const id = nextId("shp");
        s.shipments.unshift({
          id,
          type,
          amount,
          origin: "Central Depot",
          destinationDistrictId: districtId,
          status: "waiting",
          priority: "urgent",
          eta: 25,
          assignedCrewId: null,
        });
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "shipment", text: `Resources dispatched to ${districtId} (${type} x${amount}).` });
        get().toast({ title: "Resources sent", description: `${type} → ${districtId}`, variant: "success" });
      }),

    // ===== simulator =====
    setScenarioTarget: (districtId) => set((s) => { s.scenarioTargetDistrictId = districtId; }),

    selectScenario: (id) =>
      set((s) => {
        s.activeScenarioId = id;
        s.scenarioPreview = id ? computePreview(get(), id) : null;
      }),

    applyScenario: () => {
      const st = get();
      const id = st.activeScenarioId;
      if (!id) return;
      applyScenarioImpl(set, get, id);
      set((s) => { s.scenarioPreview = computePreview(get(), id); });
      get().toast({ title: "Scenario applied", description: "City state updated.", variant: "success" });
    },

    resetPreview: () =>
      set((s) => { s.activeScenarioId = null; s.scenarioPreview = null; s.scenarioTargetDistrictId = null; }),
  })),
);

// ===== scenario engine =====
import { withDistrictMetrics, cityCrisisScore } from "../lib/calculations";

function snapshot(s: State) {
  return JSON.parse(JSON.stringify({
    districts: s.districts, incidents: s.incidents, crews: s.crews, shelters: s.shelters, shipments: s.shipments,
  })) as Pick<State, "districts" | "incidents" | "crews" | "shelters" | "shipments">;
}

function metricsFor(d: Pick<State, "districts" | "incidents" | "shelters">) {
  const dm = withDistrictMetrics(d.districts, d.incidents, d.shelters);
  return {
    cityCrisis: cityCrisisScore(dm),
    availableCrews: 0,
    openIncidents: d.incidents.filter((i) => i.status !== "resolved").length,
    overloadedShelters: d.shelters.filter((s) => shelterPressurePct(s) > 90).length,
    avgRecovery: Math.round(dm.reduce((a, x) => a + x.recoveryProgress, 0) / dm.length),
  };
}

function computePreview(st: State, id: string): ScenarioPreview {
  const snap = snapshot(st);
  const before = metricsFor(snap);
  const proj = cloneAndApply(snap, id, st.scenarioTargetDistrictId);
  const after = metricsFor(proj);
  const text = describeScenario(id, st.scenarioTargetDistrictId, before, after);
  return {
    text,
    projected: {
      cityCrisis: after.cityCrisis,
      availableCrews: proj.crews.filter((c) => c.status === "available" || c.status === "resting").length,
      openIncidents: after.openIncidents,
      overloadedShelters: after.overloadedShelters,
      avgRecovery: after.avgRecovery,
    },
  };
}

function cloneAndApply(
  snap: Pick<State, "districts" | "incidents" | "crews" | "shelters" | "shipments">,
  id: string,
  target: string | null,
): Pick<State, "districts" | "incidents" | "crews" | "shelters" | "shipments"> {
  const d = JSON.parse(JSON.stringify(snap)) as typeof snap;
  const dmSorted = [...withDistrictMetrics(d.districts, d.incidents, d.shelters)].sort((a, b) => b.crisisScore - a.crisisScore);
  switch (id) {
    case "send-3-fuel": {
      const top3 = dmSorted.slice(0, 3);
      for (let i = 0; i < top3.length; i++) {
        d.shipments.unshift({ id: `prev-fuel-${i}`, type: "fuel", amount: 40, origin: "Central Depot", destinationDistrictId: top3[i].id, status: "waiting", priority: "urgent", eta: 25, assignedCrewId: null });
      }
      break;
    }
    case "rest-exhausted": {
      for (const c of d.crews) if (c.fatigue > 70 && c.status !== "assigned") { c.status = "resting"; c.fatigue = Math.max(0, c.fatigue - 25); }
      break;
    }
    case "resolve-low": {
      for (const i of d.incidents) if (i.severity === "low" && i.status !== "resolved") { i.status = "resolved"; if (i.assignedCrewId) { const cr = d.crews.find((c) => c.id === i.assignedCrewId); if (cr) { cr.status = "available"; cr.currentTask = null; } } }
      break;
    }
    case "move-100": {
      let moved = 0;
      const overloaded = d.shelters.filter((s) => shelterPressurePct(s) > 90).sort((a, b) => shelterPressurePct(b) - shelterPressurePct(a));
      for (const s of overloaded) {
        if (moved >= 100) break;
        const take = Math.min(25, 100 - moved);
        s.occupants = Math.max(0, s.occupants - take);
        moved += take;
      }
      break;
    }
    case "boost-recovery": {
      const tgt = target ?? dmSorted[0]?.id;
      const dist = d.districts.find((x) => x.id === tgt);
      if (dist) dist.recoveryProgress = Math.min(100, dist.recoveryProgress + 15);
      break;
    }
  }
  return d;
}

function applyScenarioImpl(
  set: (fn: (s: State) => void) => void,
  get: () => State,
  id: string,
) {
  const target = get().scenarioTargetDistrictId;
  const dmSorted = [...withDistrictMetrics(get().districts, get().incidents, get().shelters)].sort((a, b) => b.crisisScore - a.crisisScore);
  set((s) => {
    switch (id) {
      case "send-3-fuel": {
        const top3 = dmSorted.slice(0, 3);
        for (let i = 0; i < top3.length; i++) {
          s.shipments.unshift({ id: nextId("shp"), type: "fuel", amount: 40, origin: "Central Depot", destinationDistrictId: top3[i].id, status: "waiting", priority: "urgent", eta: 25, assignedCrewId: null });
        }
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "system", tone: "amber", text: "Scenario: 3 fuel shipments dispatched to highest-risk districts." });
        break;
      }
      case "rest-exhausted": {
        let n = 0;
        for (const c of s.crews) if (c.fatigue > 70 && c.status !== "assigned") { c.status = "resting"; c.fatigue = Math.max(0, c.fatigue - 25); n++; }
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "system", tone: "amber", text: `Scenario: ${n} exhausted crews sent to rest.` });
        break;
      }
      case "resolve-low": {
        let n = 0;
        for (const i of s.incidents) if (i.severity === "low" && i.status !== "resolved") { i.status = "resolved"; n++; if (i.assignedCrewId) { const cr = s.crews.find((c) => c.id === i.assignedCrewId); if (cr) { cr.status = "available"; cr.currentTask = null; } } }
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "system", tone: "amber", text: `Scenario: ${n} low-severity incidents resolved.` });
        break;
      }
      case "move-100": {
        let moved = 0;
        const overloaded = s.shelters.filter((x) => shelterPressurePct(x) > 90).sort((a, b) => shelterPressurePct(b) - shelterPressurePct(a));
        for (const sh of overloaded) {
          if (moved >= 100) break;
          const take = Math.min(25, 100 - moved);
          sh.occupants = Math.max(0, sh.occupants - take);
          sh.status = deriveShelterStatus(sh);
          moved += take;
        }
        s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "system", tone: "amber", text: `Scenario: ${moved} people relocated from overloaded shelters.` });
        break;
      }
      case "boost-recovery": {
        const tgt = target ?? dmSorted[0]?.id;
        const dist = s.districts.find((x) => x.id === tgt);
        if (dist) { dist.recoveryProgress = Math.min(100, dist.recoveryProgress + 15); dist.lastUpdated = Date.now(); s.timeline = pushTimeline(s.timeline, { at: Date.now(), kind: "system", tone: "amber", text: `Scenario: ${dist.name} recovery boosted to ${dist.recoveryProgress}%.` }); }
        break;
      }
    }
  });
}

function describeScenario(id: string, target: string | null, before: ReturnType<typeof metricsFor>, after: ReturnType<typeof metricsFor>): string {
  const d = (a: number, b: number) => `${b > a ? "+" : ""}${Math.round((b - a) * 10) / 10}`;
  switch (id) {
    case "send-3-fuel":
      return `3 urgent fuel shipments (40 units each) dispatched to the 3 highest-risk districts. ETA 25m. City crisis score ${d(before.cityCrisis, after.cityCrisis)}. Shelters above 90% capacity drop from ${before.overloadedShelters} to ${after.overloadedShelters}. Resource distribution will improve as shipments deliver.`;
    case "rest-exhausted":
      return `All crews above 70% fatigue (not on active tasks) are sent to rest, reducing fatigue by 25 points. Available crews rise to ${after.availableCrews}. Risk: fewer crews respond to live incidents until they return.`;
    case "resolve-low":
      return `All open low-severity incidents are closed. Open incidents fall from ${before.openIncidents} to ${after.openIncidents}. Freed crews return to available. Risk: low-severity incidents may recur if root cause unresolved.`;
    case "move-100":
      return `Up to 100 people relocated from the most overloaded shelters (25 per shelter). Overloaded shelters drop from ${before.overloadedShelters} to ${after.overloadedShelters}. Risk: destination capacity must absorb the load.`;
    case "boost-recovery": {
      const tgtName = target ?? "the highest-risk district";
      return `Recovery progress in ${tgtName} boosted by +15% (avg recovery ${before.avgRecovery}% → ${after.avgRecovery}%). This reduces its recovery priority and frees attention for the next district. Risk: recovery without resources may stall.`;
    }
    default:
      return "Select a scenario to preview its impact.";
  }
}

export const SCENARIOS: { id: string; label: string; description: string; needsTarget?: boolean }[] = [
  { id: "send-3-fuel", label: "Send 3 fuel shipments", description: "Dispatch urgent fuel to the 3 highest-risk districts." },
  { id: "rest-exhausted", label: "Rest all exhausted crews", description: "Send crews above 70% fatigue to rest." },
  { id: "resolve-low", label: "Resolve low-severity incidents", description: "Close every open low-severity incident." },
  { id: "move-100", label: "Move 100 people from overloaded shelters", description: "Relocate up to 100 people from shelters above 90%." },
  { id: "boost-recovery", label: "Boost recovery +15%", description: "Recovery progress in a chosen district.", needsTarget: true },
];
