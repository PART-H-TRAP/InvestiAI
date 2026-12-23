"use client";

import { useEffect, useMemo, useState } from "react";
import { AllCasesPage, AnalyticsPage, CaseDetailPage, NewCasePage, type NewCasePayload, type WorkspaceCase } from "./workspace-pages";
import {
  Activity, AlertCircle, ArrowRight, ArrowUpRight, Bell, Building2, CalendarDays,
  BriefcaseBusiness, CheckCircle2, ChevronDown, ChevronRight, CircleHelp,
  ClipboardCheck, Clock3, CloudSun, Download, FileCheck2, FileText, Filter,
  Headphones, LayoutDashboard, Mail, MapPin, Menu, MessageCircle, MessageSquare,
  MoreHorizontal, Plus, Search, Send, Settings, Shield, ShieldCheck, Sparkles,
  Users, X, RefreshCw, type LucideIcon
} from "lucide-react";

type CaseStatus = "Assigned" | "In Progress" | "Pending Docs" | "Report Ready" | "Closed" | "Fraud Suspected";
type InvestigationCase = {
  id: string; type: string; insured: string; investigator: string; status: CaseStatus;
  progress: number; created: string; daysOpen: number; docsReceived: number;
  docsPending: number; highRisk: boolean; vehicle?: string; phone?: string;
  policyNumber?: string; claimNumber?: string; insurer?: string; dueDate?: string; dateLoss?: string;
  incidentLocation?: string; makeModel?: string; dateIncident?: string; cityIncident?: string; instructions?: string;
  verdict?: string; verdictNotes?: string;
};
type Visit = { id: string; caseId: string; insured: string; investigator: string; location: string; date: string; time: string; purpose: string; status: "Scheduled" | "Overdue" | "Completed" };
type ActivityItem = { id: number; date: string; time: string; caseId: string; text: string; actor: string; kind: "report" | "message" | "case" | "visit" | "document" | "ai" | "assignment" };

const initialCases: InvestigationCase[] = [
  { id: "200701201126110295301", claimNumber: "200701201126110295301", policyNumber: "2011200701258704050000000", insurer: "Liberty General Insurance Company Limited", type: "OD 4W", insured: "SHRI NATH UPADHYAY", investigator: "Tripti Mishra", status: "Assigned", progress: 85, created: "02 Dec 2026", daysOpen: 21, docsReceived: 17, docsPending: 3, highRisk: false, vehicle: "UP32RL1878", phone: "+91 98••• 44120", dueDate: "17 Dec 2026", makeModel: "HYUNDAI VERNA", dateIncident: "17 Nov 2026", cityIncident: "Sultanpur", dateLoss: "17 Nov 2026", instructions: "Need to check actual driver at the time of loss, correct date of loss, number of occupants and cause of loss." },
  { id: "LGID-133285", claimNumber: "LGID-133285", insurer: "Liberty General Insurance Company Limited", type: "Third Party", insured: "Shazia Khan", investigator: "Tripti Mishra", status: "Assigned", progress: 100, created: "05 Dec 2026", daysOpen: 18, docsReceived: 5, docsPending: 0, highRisk: false, vehicle: "UP53EJ5312", phone: "+91 97••• 82140", dueDate: "20 Dec 2026", makeModel: "MARUTI BALENO", cityIncident: "Kanpur" },
];

const initialVisits: Visit[] = [
  { id: "VIS-001", caseId: "200701201126110295301", insured: "SHRI NATH UPADHYAY", investigator: "Tripti Mishra", location: "Sultanpur, Uttar Pradesh", date: "2026-11-30", time: "17:37", purpose: "First visit", status: "Completed" },
  { id: "VIS-002", caseId: "200701201126110295301", insured: "SHRI NATH UPADHYAY", investigator: "Tripti Mishra", location: "Sultanpur, Uttar Pradesh", date: "2026-12-01", time: "16:21", purpose: "Follow-up visit", status: "Completed" },
];

const initialActivity: ActivityItem[] = [
  { id: 1, date: "Sat, 05 Dec 2026", time: "05:55 pm", caseId: "LGID-133285", text: 'Report PDF saved: “Report — LGID-133285 — 5/12/2026”', actor: "Dhruva Prakash Mall (Firm Admin)", kind: "report" },
  { id: 2, date: "Sat, 05 Dec 2026", time: "05:46 pm", caseId: "LGID-133285", text: 'Report PDF saved: “Report — LGID-133285 — 5/12/2026”', actor: "Dhruva Prakash Mall (Firm Admin)", kind: "report" },
  { id: 3, date: "Sat, 05 Dec 2026", time: "05:39 pm", caseId: "LGID-133285", text: "Report summary sent via WhatsApp", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "message" },
  { id: 4, date: "Sat, 05 Dec 2026", time: "05:38 pm", caseId: "LGID-133285", text: "liberty MACT — Report generated via AI Report Studio", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "ai" },
  { id: 5, date: "Sat, 05 Dec 2026", time: "05:35 pm", caseId: "LGID-133285", text: 'Report PDF saved: “Report — LGID-133285 — 5/12/2026”', actor: "Dhruva Prakash Mall (Firm Admin)", kind: "report" },
  { id: 6, date: "Sat, 05 Dec 2026", time: "03:22 pm", caseId: "LGID-133285", text: "liberty MACT — Report generated via AI Report Studio", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "ai" },
  { id: 7, date: "Sat, 05 Dec 2026", time: "03:20 pm", caseId: "LGID-133285", text: "1 possible inconsistencies flagged by AI across case documents", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "ai" },
  { id: 8, date: "Sat, 05 Dec 2026", time: "02:55 pm", caseId: "LGID-133285", text: "Case GC-8023-02-2026 created and assigned to Tripti Mishra", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "case" },
  { id: 9, date: "Wed, 02 Dec 2026", time: "04:45 pm", caseId: "200701201126110295301", text: "liberty — Report generated via AI Report Studio", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "ai" },
  { id: 10, date: "Wed, 02 Dec 2026", time: "04:42 pm", caseId: "200701201126110295301", text: "First Visit logged for GC-8023-01-2026 with notes", actor: "Tripti Mishra (Investigator)", kind: "visit" },
  { id: 11, date: "Wed, 02 Dec 2026", time: "04:13 pm", caseId: "200701201126110295301", text: "Reassigned from Unassigned to Tripti Mishra", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "assignment" },
  { id: 12, date: "Wed, 02 Dec 2026", time: "04:12 pm", caseId: "200701201126110295301", text: "Upload link for 20 pending document(s) sent to the insured", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "document" },
  { id: 13, date: "Wed, 02 Dec 2026", time: "04:05 pm", caseId: "200701201126110295301", text: "Investigator Tripti Mishra removed from the case — now unassigned", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "assignment" },
  { id: 14, date: "Tue, 01 Dec 2026", time: "02:12 pm", caseId: "LGID-133285", text: "Initial document checklist generated", actor: "InvestiAI system", kind: "document" },
  { id: 15, date: "Tue, 01 Dec 2026", time: "11:08 am", caseId: "200701201126110295301", text: "Investigation case assigned to Tripti Mishra", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "assignment" },
  { id: 16, date: "Mon, 30 Nov 2026", time: "05:20 pm", caseId: "LGID-133285", text: "Insured contact details verified", actor: "Tripti Mishra (Investigator)", kind: "case" },
  { id: 17, date: "Mon, 30 Nov 2026", time: "03:15 pm", caseId: "200701201126110295301", text: "Case file created", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "case" },
  { id: 18, date: "Fri, 27 Nov 2026", time: "12:42 pm", caseId: "LGID-133285", text: "Investigation checklist reviewed", actor: "Tripti Mishra (Investigator)", kind: "document" },
  { id: 19, date: "Thu, 26 Nov 2026", time: "10:10 am", caseId: "200701201126110295301", text: "Vehicle verification requested", actor: "Dhruva Prakash Mall (Firm Admin)", kind: "case" },
  { id: 20, date: "Wed, 25 Nov 2026", time: "09:32 am", caseId: "LGID-133285", text: "New investigation received from insurer", actor: "InvestiAI system", kind: "case" },
];

const investigationTypes = ["Motor Theft", "Vehicle Damage / Accident", "Third Party", "Fire", "Health", "OD 4W", "Reimbursement", "OD+CPA"];
const stageOrder: CaseStatus[] = ["Assigned", "In Progress", "Pending Docs", "Report Ready", "Closed"];
const investigators = ["Tripti Mishra", "Dhruva Prakash Mall", "Ankit Verma", "Ritika Sharma"];
const navGroups: { title: string; items: { label: string; icon: LucideIcon; badge?: string }[] }[] = [
  { title: "OVERVIEW", items: [{ label: "Dashboard", icon: LayoutDashboard }, { label: "All Cases", icon: BriefcaseBusiness, badge: "2" }, { label: "New Case", icon: Plus }, { label: "Analytics", icon: Activity }] },
  { title: "INTELLIGENCE", items: [{ label: "AI Report Studio", icon: FileCheck2 }, { label: "AI Investigation Advisor", icon: Sparkles }, { label: "Downloads", icon: Download }] },
  { title: "FIELD", items: [{ label: "Weather Lookup", icon: CloudSun }, { label: "Investigators", icon: Users }, { label: "WhatsApp", icon: MessageCircle }] },
  { title: "TEAM TOOLS", items: [{ label: "Call centre", icon: Headphones }, { label: "Documents", icon: FileText }, { label: "Reports", icon: FileCheck2 }, { label: "Team", icon: Users }] },
  { title: "SETUP", items: [{ label: "My Checklist Overrides", icon: ClipboardCheck }, { label: "Insurer Master", icon: Building2 }, { label: "Firm Branding", icon: Shield }] },
];

const usage = [
  { label: "RC Verification", value: 6, cost: "₹9.75", icon: BriefcaseBusiness, tone: "green" },
  { label: "FASTag Status", value: 0, cost: "", icon: BriefcaseBusiness, tone: "blue" },
  { label: "DL Verification", value: 1, cost: "₹2.10", icon: FileText, tone: "violet" },
  { label: "E-Challan Check", value: 0, cost: "", icon: FileText, tone: "amber" },
  { label: "Linked Claims Lookups", value: 0, cost: "", icon: Activity, tone: "rose" },
  { label: "Gemini AI (reports + advisor)", value: 415, cost: "", icon: Sparkles, tone: "purple" },
  { label: "OpenWeather", value: 0, cost: "", icon: CloudSun, tone: "sky" },
  { label: "Total All-Time", value: 422, cost: "", icon: Activity, tone: "total" },
];

function formatDate() {
  return new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date());
}

export default function Home() {
  const [active, setActive] = useState("Dashboard");
  const [cases, setCases] = useState<InvestigationCase[]>(initialCases);
  const [visits, setVisits] = useState<Visit[]>(initialVisits);
  const [activity, setActivity] = useState<ActivityItem[]>(initialActivity);
  const [globalSearch, setGlobalSearch] = useState("");
  const [caseSearch, setCaseSearch] = useState("");
  const [caseStatus, setCaseStatus] = useState("All stages");
  const [caseType, setCaseType] = useState("All types");
  const [activitySearch, setActivitySearch] = useState("");
  const [activitySort, setActivitySort] = useState("Latest");
  const [activityCount, setActivityCount] = useState(15);
  const [visitRange, setVisitRange] = useState("Today");
  const [visitFrom, setVisitFrom] = useState("2026-12-23");
  const [visitTo, setVisitTo] = useState("2026-12-30");
  const [agingFilter, setAgingFilter] = useState("");
  const [selectedCase, setSelectedCase] = useState<InvestigationCase | null>(null);
  const [modal, setModal] = useState<"case" | "visit" | "network" | "weather" | "plan" | "notifications" | "messages" | "call" | "email" | "report" | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [newCase, setNewCase] = useState({ id: "", insured: "", type: "OD 4W", investigator: "Tripti Mishra", phone: "" });
  const [newVisit, setNewVisit] = useState({ caseId: initialCases[0].id, investigator: "Tripti Mishra", location: "", date: "2026-12-24", time: "10:00", purpose: "Site inspection" });
  const [weatherCity, setWeatherCity] = useState("Kanpur");
  const [callState, setCallState] = useState<"ready" | "calling" | "complete">("ready");
  const [emailTo, setEmailTo] = useState("claims@example.com");
  const [emailSubject, setEmailSubject] = useState("Investigation update");
  const [emailBody, setEmailBody] = useState("");
  const [reportObjective, setReportObjective] = useState("Assess the circumstances and supporting documents for the reported claim.");
  const [reportObservations, setReportObservations] = useState("");
  const [reportEvidence, setReportEvidence] = useState("");

  useEffect(() => {
    try {
      const savedCases = localStorage.getItem("investiai-dashboard-cases-v2");
      const savedVisits = localStorage.getItem("investiai-dashboard-visits-v2");
      if (savedCases) setCases(JSON.parse(savedCases));
      if (savedVisits) setVisits(JSON.parse(savedVisits));
    } catch { /* Keep the built-in demo data if browser storage is unavailable. */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem("investiai-dashboard-cases-v2", JSON.stringify(cases)); } catch { /* Storage is optional in demo mode. */ }
  }, [cases]);
  useEffect(() => {
    try { localStorage.setItem("investiai-dashboard-visits-v2", JSON.stringify(visits)); } catch { /* Storage is optional in demo mode. */ }
  }, [visits]);

  const activeCases = cases.filter(c => c.status !== "Closed");
  const docsReceived = cases.reduce((sum, c) => sum + c.docsReceived, 0);
  const docsPending = cases.reduce((sum, c) => sum + c.docsPending, 0);
  const highRisk = cases.filter(c => c.highRisk).length;
  const typeCounts = useMemo(() => investigationTypes.map(type => ({ type, count: cases.filter(c => c.type === type).length })), [cases]);
  const stageCounts = useMemo(() => stageOrder.map(stage => ({ stage, count: cases.filter(c => c.status === stage).length })), [cases]);
  const maxTypeCount = Math.max(1, ...typeCounts.map(x => x.count));
  const filteredCases = useMemo(() => cases.filter(c => {
    const q = caseSearch.toLowerCase();
    const matchesText = `${c.id} ${c.insured} ${c.type} ${c.investigator}`.toLowerCase().includes(q);
    return matchesText && (caseStatus === "All stages" || c.status === caseStatus) && (caseType === "All types" || c.type === caseType);
  }), [cases, caseSearch, caseStatus, caseType]);
  const filteredActivity = useMemo(() => {
    const q = activitySearch.toLowerCase();
    const found = activity.filter(a => `${a.caseId} ${a.text} ${a.actor}`.toLowerCase().includes(q));
    return activitySort === "Oldest" ? [...found].reverse() : found;
  }, [activity, activitySearch, activitySort]);
  const visibleVisits = visits.filter(v => {
    if (visitRange === "Overdue") return v.status === "Overdue";
    if (visitRange === "Today") return v.date === "2026-12-23";
    if (visitRange === "Tomorrow") return v.date === "2026-12-24";
    if (visitRange === "Next 7 days") return v.date >= "2026-12-23" && v.date <= "2026-12-30" && v.status !== "Completed";
    if (visitRange === "Date range") return v.date >= visitFrom && v.date <= visitTo && v.status !== "Completed";
    return v.status !== "Completed";
  });
  const aging = [
    { label: "1–7 Days", count: cases.filter(c => c.daysOpen >= 1 && c.daysOpen <= 7 && c.status !== "Closed").length, tone: "fresh" },
    { label: "8–15 Days", count: cases.filter(c => c.daysOpen >= 8 && c.daysOpen <= 15 && c.status !== "Closed").length, tone: "warm" },
    { label: "15–30 Days", count: cases.filter(c => c.daysOpen > 15 && c.daysOpen <= 30 && c.status !== "Closed").length, tone: "late" },
    { label: "30+ Days", count: cases.filter(c => c.daysOpen > 30 && c.status !== "Closed").length, tone: "old" },
  ];
  const ageFilteredCases = filteredCases.filter(c => {
    if (!agingFilter) return true;
    if (agingFilter === "1–7 Days") return c.daysOpen >= 1 && c.daysOpen <= 7;
    if (agingFilter === "8–15 Days") return c.daysOpen >= 8 && c.daysOpen <= 15;
    if (agingFilter === "15–30 Days") return c.daysOpen > 15 && c.daysOpen <= 30;
    return c.daysOpen > 30;
  });

  function flash(message: string) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function logAction(caseId: string, text: string, kind: ActivityItem["kind"] = "case") {
    setActivity(old => [{ id: Date.now(), date: "Wed, 23 Dec 2026", time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }), caseId, text, actor: "Parth Prakash Mall (Firm Admin)", kind }, ...old]);
  }
  function goToCases(filters?: { status?: string; type?: string; days?: string }) {
    setActive("All Cases"); setCaseStatus(filters?.status || "All stages"); setCaseType(filters?.type || "All types"); setAgingFilter(filters?.days || ""); setCaseSearch("");
  }
  function addNewCase() {
    const id = newCase.id.trim() || `INV-${new Date().getFullYear()}-${String(cases.length + 1).padStart(4, "0")}`;
    if (!newCase.insured.trim()) { flash("Please enter the insured person's name."); return; }
    if (cases.some(c => c.id === id)) { flash("That case reference already exists."); return; }
    const item: InvestigationCase = { id, type: newCase.type, insured: newCase.insured.trim().toUpperCase(), investigator: newCase.investigator, status: "Assigned", progress: 5, created: "23 Dec 2026", daysOpen: 0, docsReceived: 0, docsPending: 0, highRisk: false, phone: newCase.phone };
    setCases(old => [item, ...old]); logAction(id, `Case created and assigned to ${newCase.investigator}`, "case"); setNewCase({ id: "", insured: "", type: "OD 4W", investigator: "Tripti Mishra", phone: "" }); setModal(null); flash("New investigation added to the dashboard.");
  }
  function openCaseDetails(item: InvestigationCase) { setSelectedCase(item); setActive("Case Detail"); setMobileOpen(false); }
  function updateCase(item: InvestigationCase, patch: Partial<InvestigationCase>) {
    setCases(old => old.map(c => c.id === item.id ? { ...c, ...patch } : c));
    setSelectedCase(old => old?.id === item.id ? { ...old, ...patch } : old);
  }
  function createCaseFromForm(payload: NewCasePayload) {
    const id = payload.id.trim() || `INV-${new Date().getFullYear()}-${String(cases.length + 1).padStart(4, "0")}`;
    if (cases.some(c => c.id === id || (payload.claimNumber && c.claimNumber === payload.claimNumber))) { flash("A case with this reference or claim number already exists."); return; }
    const item: InvestigationCase = {
      id, claimNumber: payload.claimNumber || id, policyNumber: payload.policyNumber, insurer: payload.insurer,
      type: payload.type, insured: payload.insured.trim().toUpperCase(), investigator: payload.investigator,
      status: "Assigned", progress: 5, created: "23 Dec 2026", daysOpen: 0, docsReceived: 0,
      docsPending: (payload.type === "Motor Theft" ? 7 : payload.type === "OD 4W" ? 7 : 5), highRisk: false,
      vehicle: payload.vehicle, phone: payload.phone, dueDate: payload.dueDate, dateLoss: payload.dateLoss,
      incidentLocation: payload.incidentLocation, makeModel: payload.makeModel, dateIncident: payload.dateIncident,
      cityIncident: payload.cityIncident, instructions: payload.instructions
    };
    setCases(old => [item, ...old]);
    logAction(id, `Case created and assigned to ${payload.investigator}; checklist generated for ${payload.type}`, "case");
    setActive("All Cases"); setSelectedCase(null); flash("Case created. A document checklist has been prepared in demo mode.");
  }
  function addVisit() {
    const linked = cases.find(c => c.id === newVisit.caseId);
    if (!linked) { flash("Select a valid case first."); return; }
    if (!newVisit.location.trim()) { flash("Add a visit location."); return; }
    const visit: Visit = { id: `VIS-${Date.now()}`, caseId: linked.id, insured: linked.insured, investigator: newVisit.investigator, location: newVisit.location.trim(), date: newVisit.date, time: newVisit.time, purpose: newVisit.purpose, status: newVisit.date < "2026-12-23" ? "Overdue" : "Scheduled" };
    setVisits(old => [visit, ...old]); logAction(linked.id, `Field visit scheduled for ${visit.date} at ${visit.time}`, "visit"); setModal(null); flash("Visit scheduled in this demo workspace.");
  }
  function startDemoCall() {
    const target = selectedCase || cases[0];
    if (!target) { flash("Create a case before starting a demo call."); return; }
    setSelectedCase(target); setCallState("ready"); setModal("call");
  }
  function runDemoCall() {
    const target = selectedCase || cases[0];
    if (!target) return;
    setCallState("calling");
    window.setTimeout(() => {
      setCallState("complete");
      logAction(target.id, "AI demo call completed; sample summary saved", "message");
      flash("Demo call completed. No real phone call was placed.");
    }, 1500);
  }
  function openReport() {
    if (!(selectedCase || cases[0])) { flash("Create a case before preparing a report."); return; }
    setModal("report");
  }
  function downloadReportPreview() {
    const target = selectedCase || cases[0];
    if (!target) return;
    const content = `INVESTIGATION REPORT PREVIEW\n\nCase: ${target.id}\nInsured: ${target.insured}\nType: ${target.type}\nInvestigator: ${target.investigator}\n\nObjective\n${reportObjective}\n\nInvestigator observations\n${reportObservations || "Not provided."}\n\nEvidence reviewed\n${reportEvidence || "Not provided."}\n\nDRAFT — Verify all details before use.`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `${target.id}-report-preview.txt`; link.click(); URL.revokeObjectURL(url);
    logAction(target.id, "Report preview exported", "report"); flash("Report preview downloaded. Verify all details before use.");
  }
  function draftEmail() {
    const target = selectedCase || cases[0];
    if (!target) { flash("Create a case before drafting an email."); return; }
    setSelectedCase(target);
    setEmailSubject(`Investigation update — ${target.id}`);
    setEmailBody(`Hello,\n\nThis is an update regarding investigation ${target.id} for ${target.insured}. Our team is reviewing the available information and will share verified findings once the investigation is complete.\n\nRegards,\nInvestiAI Investigation Team`);
    setModal("email");
  }
  function openNav(label: string) {
    setActive(label); setMobileOpen(false);
    if (label !== "Case Detail") setSelectedCase(null);
    if (label === "All Cases") { setCaseStatus("All stages"); setCaseType("All types"); setAgingFilter(""); }
  }

  const callTarget = selectedCase || cases[0];

  return (
    <div className="appShell">
      <div className="trialBanner"><div className="trialCopy"><span className="giftIcon">✦</span><b>Free trial</b><span>2 of 15 reports used</span><i /> <span>3 days left</span></div><button className="trialButton" onClick={() => setModal("plan")}>Choose a plan <ArrowUpRight size={14}/></button></div>
      <aside className={`sidebar ${mobileOpen ? "sidebarOpen" : ""}`}>
        <div className="brandRow"><div className="brandIcon"><ShieldCheck size={21}/></div><div><div className="brandName">InvestiAI</div><div className="brandCaption">INVESTIGATION OS</div></div><button className="mobileClose" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
        <button className="workspaceSwitch" onClick={() => flash("Workspace switcher is ready for multi-firm setup.")}><div className="workspaceLogo"><Building2 size={17}/></div><div className="workspaceText"><b>Northstar Investigations</b><span>Team workspace</span></div><ChevronDown size={15}/></button>
        <nav className="sideNav">
          {navGroups.map(group => <div className="navGroup" key={group.title}><div className="navGroupTitle">{group.title}</div>{group.items.map(item => { const Icon = item.icon; const selected = active === item.label || (item.label === "Dashboard" && active === "Dashboard"); return <button key={item.label} onClick={() => openNav(item.label)} className={`navLink ${selected ? "navSelected" : ""}`}><Icon size={17}/><span>{item.label}</span>{item.badge && <em>{cases.length}</em>}</button>; })}</div>)}
        </nav>
        <div className="sidebarBottom"><div className="adminAvatar">PP</div><div className="adminInfo"><b>Parth Prakash Mall</b><span>Firm Admin</span></div><button className="sidebarMore" onClick={() => openNav("Settings")}><MoreHorizontal size={18}/></button></div>
      </aside>
      {mobileOpen && <button className="mobileScrim" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}

      <main className="mainArea">
        <header className="topbar"><button className="mobileMenu" onClick={() => setMobileOpen(true)}><Menu size={20}/></button><div className="topTitle"><span className="topLogo"><ShieldCheck size={17}/></span><b>{active === "Case Detail" ? "Case Detail" : active}</b></div><div className="globalSearch"><Search size={16}/><input value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { goToCases(); setCaseSearch(globalSearch); } }} placeholder="Search claim no., name, vehicle no., policy…"/><kbd>⌘ K</kbd></div><div className="topbarActions"><button className="topIcon" aria-label="Messages" onClick={() => setModal("messages")}><MessageSquare size={18}/></button><button className="topIcon notificationButton" aria-label="Notifications" onClick={() => setModal("notifications")}><Bell size={19}/><i>8</i></button><span className="rolePill">Firm Admin</span><button className="profileButton" onClick={() => openNav("Settings")}><span className="profileAvatar">PP</span><span>Dhruva Prakash Mall</span><ChevronDown size={14}/></button><button className="signOut" onClick={() => flash("Sign out will be enabled after authentication is connected.")}>Sign out</button></div></header>

        {active === "Dashboard" ? <div className="dashboardContent">
          <section className="welcomeRow"><div><div className="eyebrow">WEDNESDAY, 23 DECEMBER 2026 <span className="liveDot"/> LIVE OVERVIEW</div><h1>Your investigation command centre</h1><p>Everything your team needs to move investigations forward.</p></div><div className="welcomeActions"><button className="secondaryButton" onClick={() => flash("Dashboard refreshed with the latest local demo data.")}><RefreshCw size={15}/> Refresh</button><button className="primaryButton" onClick={() => setActive("New Case")}><Plus size={17}/> New case</button></div></section>

          <section className="kpiGrid">
            <KpiCard label="Active Cases" value={String(activeCases.length)} caption="Currently under investigation" icon={BriefcaseBusiness} tone="blue" onClick={() => goToCases()}/>
            <KpiCard label="Docs Received" value={String(docsReceived)} caption="Documents collected" icon={FileCheck2} tone="green" onClick={() => { goToCases(); flash("Showing cases with document activity."); }}/>
            <KpiCard label="Docs Pending" value={String(docsPending)} caption="Awaiting insured / source" icon={Clock3} tone="amber" onClick={() => { goToCases({ status: "Pending Docs" }); }}/>
            <KpiCard label="High Risk Cases" value={String(highRisk)} caption="Require additional attention" icon={AlertCircle} tone="red" onClick={() => { goToCases(); flash(highRisk ? "High-risk cases are highlighted in the case list." : "No high-risk cases are currently flagged."); }}/>
          </section>

          <section className="primaryGrid">
            <div className="surface panelVolume"><PanelHeading eyebrow="CASE MIX" title="Volume matrix" subtitle="Cases by investigation type" trailing={<span className="subtleCount">{cases.length} total</span>}/><div className="volumeList">{typeCounts.map(row => <button key={row.type} className="volumeRow" onClick={() => goToCases({ type: row.type })}><span className="volumeName">{row.type}</span><span className="volumeTrack"><i style={{ width: `${row.count ? Math.max(7, row.count / maxTypeCount * 100) : 0}%` }}/></span><b>{row.count}</b></button>)}</div></div>
            <div className="surface stagePanel"><PanelHeading eyebrow="WORKFLOW" title="Stage tracking" subtitle="Where each investigation stands" trailing={<button className="plainAction" onClick={() => goToCases()}>View cases <ArrowUpRight size={14}/></button>}/><div className="stageList">{stageCounts.map((row, index) => <button key={row.stage} className="stageRow" onClick={() => goToCases({ status: row.stage })}><span className={`stageMarker stage-${index}`}/><span>{row.stage}</span><b>{row.count}</b><ChevronRight size={15}/></button>)}</div><div className="stageFoot"><span><i/> {activeCases.length} active</span><span>{cases.filter(c => c.status === "Closed").length} closed</span></div></div>
          </section>

          <section className="surface fraudPanel"><PanelHeading eyebrow="INTELLIGENCE" title="Fraud signals" subtitle="Cross-case matches that may deserve a closer look" trailing={<div className="fraudActions"><span className="noMatches"><span className="mutedDot"/> No matches</span><button className="outlineButton smallButton" onClick={() => setModal("network")}><Activity size={14}/> View as network</button></div>}/><div className="fraudEmpty"><div className="networkIcon"><Activity size={22}/></div><div><b>No cross-case matches found yet</b><p>No repeated vehicle numbers or phone numbers have been detected across the current demo cases.</p></div><button className="textAction" onClick={() => flash("Cross-case matching runs when case identifiers are saved.")}>How matching works <ArrowUpRight size={14}/></button></div></section>

          <section className="surface usagePanel"><PanelHeading eyebrow="COST CONTROL" title="My firm's API usage" subtitle="Verification and AI consumption across the workspace" trailing={<button className="outlineButton smallButton" onClick={() => setModal("weather")}><CloudSun size={14}/> Weather lookup</button>}/><div className="usageGrid">{usage.map(item => <UsageTile key={item.label} {...item} onClick={() => flash(`${item.label}: ${item.value.toLocaleString("en-IN")} all-time demo uses${item.cost ? ` · ${item.cost} recorded cost` : ""}.`)}/>)}</div><div className="billingStrip"><div className="billingTitle"><span className="billingIcon"><FileText size={17}/></span><div><b>Verification API cost — billable to this firm</b><span>RC ₹3.25 · FASTag ₹2.60 · DL ₹2.10 per successful hit · Linked claims ₹10 per lookup</span></div></div><div className="billingAmount"><span>All-time billable amount</span><b>₹11.85</b></div></div><div className="usageFoot"><span><i/> Usage figures shown are demo reference values from the dashboard video.</span><button onClick={() => flash("A detailed API cost export will be available after billing integration.")}>Cost history <ArrowRight size={14}/></button></div></section>

          <section className="opsGrid">
            <div className="surface visitsPanel"><PanelHeading eyebrow="FIELD OPERATIONS" title="Visit scheduler" subtitle="Plan and track investigator field visits" trailing={<button className="primaryButton compactButton" onClick={() => setModal("visit")}><Plus size={15}/> Plan a visit</button>}/><div className="visitTabs">{["Today", "Tomorrow", "Next 7 days", "Date range", "Overdue"].map(t => <button key={t} className={visitRange === t ? "visitTab activeVisitTab" : "visitTab"} onClick={() => setVisitRange(t)}>{t}</button>)}</div>{visitRange === "Date range" && <div className="visitDateRange"><label>From <input type="date" value={visitFrom} onChange={e => setVisitFrom(e.target.value)}/></label><label>To <input type="date" value={visitTo} min={visitFrom} onChange={e => setVisitTo(e.target.value)}/></label></div>}{visibleVisits.length ? <div className="visitList">{visibleVisits.map(v => <div className="visitItem" key={v.id}><div className="visitDate"><b>{new Date(`${v.date}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit" })}</b><span>{new Date(`${v.date}T00:00:00`).toLocaleDateString("en-IN", { month: "short" })}</span></div><div className="visitDetails"><b>{v.purpose} · {v.insured}</b><span>{v.caseId} · {v.investigator}</span><small><MapPin size={12}/> {v.location}</small></div><div className="visitTime"><b>{v.time}</b><span className={`visitStatus ${v.status.toLowerCase()}`}>{v.status}</span></div></div>)}</div> : <div className="emptyVisits"><div className="emptyCalendar"><CalendarDays size={21}/></div><div><b>{visitRange === "Overdue" ? "No overdue visits" : `No visits planned ${visitRange === "Today" ? "for today" : visitRange === "Tomorrow" ? "for tomorrow" : "in this view"}`}</b><span>Schedule a field visit to keep investigator work organised.</span></div><button className="textAction" onClick={() => setModal("visit")}>Plan a visit <ArrowRight size={14}/></button></div>}</div>
            <div className="surface agingPanel"><PanelHeading eyebrow="FOLLOW-UP PRIORITY" title="Aging-wise pendency" subtitle="Open cases grouped by age" trailing={<span className="subtleCount">{activeCases.length} open</span>}/><div className="agingGrid">{aging.map(row => <button key={row.label} className={`agingTile ${row.tone} ${agingFilter === row.label ? "agingSelected" : ""}`} onClick={() => { setAgingFilter(row.label); goToCases({ days: row.label }); }}><b>{row.count}</b><span>{row.label}</span><small>{row.count === 1 ? "case" : "cases"}</small></button>)}</div><div className="agingHint"><AlertCircle size={14}/> Prioritise older cases before they become overdue.</div></div>
          </section>

          <section className="surface activityPanel"><PanelHeading eyebrow="AUDIT TRAIL" title="Live activity feed" subtitle={<span className="feedLive"><i/> Live workspace events</span>} trailing={<div className="activityControls"><select value={activitySort} onChange={e => setActivitySort(e.target.value)} aria-label="Activity order"><option>Latest</option><option>Oldest</option></select><div className="activitySearch"><Search size={14}/><input value={activitySearch} onChange={e => setActivitySearch(e.target.value)} placeholder="Search activity"/></div></div>}/><div className="activityList">{filteredActivity.slice(0, activityCount).map((a, idx) => <ActivityRow key={a.id} item={a} showDate={idx === 0 || filteredActivity[idx - 1]?.date !== a.date} onClick={() => { const found = cases.find(c => c.id === a.caseId); if (found) openCaseDetails(found); else flash(`Activity for ${a.caseId}`); }}/>)}</div><div className="activityFooter"><span>{Math.min(activityCount, filteredActivity.length)} of {filteredActivity.length} events shown</span>{filteredActivity.length > activityCount && <button className="outlineButton smallButton" onClick={() => setActivityCount(n => Math.min(n + 5, filteredActivity.length))}>Show 5 more <ArrowRight size={14}/></button>}{activityCount > 15 && <button className="textAction" onClick={() => setActivityCount(15)}>Show less</button>}</div></section>

          <section className="surface recentPanel"><PanelHeading eyebrow="CASE REGISTER" title="Recent cases" subtitle="Latest investigations updated by your team" trailing={<button className="outlineButton smallButton" onClick={() => goToCases()}>View all cases <ArrowUpRight size={14}/></button>}/><div className="recentTableWrap"><table className="recentTable"><thead><tr><th>REFERENCE</th><th>TYPE</th><th>INSURED</th><th>INVESTIGATOR</th><th>STATUS</th><th>PROGRESS</th><th>ACTION</th></tr></thead><tbody>{cases.slice(0, 5).map(c => <tr key={c.id}><td><button className="caseRef" onClick={() => openCaseDetails(c)}>{c.id}</button></td><td><span className="typePill">{c.type}</span></td><td className="insuredCell">{c.insured}</td><td>{c.investigator}</td><td><StatusPill status={c.status}/></td><td><div className="progressTrack"><i style={{ width: `${c.progress}%` }}/></div><small className="progressLabel">{c.progress}%</small></td><td><button className="viewButton" onClick={() => openCaseDetails(c)}>View <ArrowUpRight size={13}/></button></td></tr>)}</tbody></table>{cases.length === 0 && <div className="emptyTable">No cases yet. Create your first investigation to get started.</div>}</div></section>
        </div> : active === "All Cases" ? <AllCasesPage cases={cases} investigators={investigators} initialStatus={caseStatus} initialType={caseType} initialAge={agingFilter} initialSearch={caseSearch || globalSearch} onNewCase={() => setActive("New Case")} onOpenCase={c => openCaseDetails(c as InvestigationCase)} onAssign={(c, name) => { updateCase(c as InvestigationCase, { investigator: name }); logAction(c.id, `Investigator reassigned to ${name}`, "assignment"); }} onDelete={c => { if (window.confirm(`Delete case ${c.id}? This removes it from this browser demo.`)) { setCases(old => old.filter(x => x.id !== c.id)); logAction(c.id, "Case deleted from demo workspace", "case"); flash("Case removed from this browser demo."); } }} onMessage={c => openCaseDetails(c as InvestigationCase)} onChecklist={c => { logAction(c.id, "Checklist PDF preview generated (demo)", "document"); flash("Checklist PDF preview requested. No real insurer document was generated."); }}/> : active === "New Case" ? <NewCasePage cases={cases} investigators={investigators} onCancel={() => setActive("All Cases")} onCreate={createCaseFromForm}/> : active === "Analytics" ? <AnalyticsPage cases={cases} onViewCases={status => goToCases({ status })}/> : active === "Case Detail" && selectedCase ? <CaseDetailPage key={selectedCase.id} item={selectedCase} cases={cases} visits={visits} audit={activity} investigators={investigators} onBack={() => { setSelectedCase(null); goToCases(); }} onStatus={(c, status) => { updateCase(c as InvestigationCase, { status, progress: status === "Closed" ? 100 : status === "Report Ready" ? 90 : status === "Pending Docs" ? 60 : status === "In Progress" ? 45 : status === "Fraud Suspected" ? 70 : 15, highRisk: status === "Fraud Suspected" }); logAction(c.id, `Status updated: ${status}`, "case"); }} onAssign={(c, name) => { updateCase(c as InvestigationCase, { investigator: name }); logAction(c.id, `Investigator reassigned to ${name}`, "assignment"); }} onLog={(id, text, kind) => logAction(id, text, (kind || "case") as ActivityItem["kind"])} onOpenReport={openReport} onDraftEmail={draftEmail} onDemoCall={startDemoCall} onInstructions={(c, text) => { updateCase(c as InvestigationCase, { instructions: text }); logAction(c.id, "Firm Admin instructions updated", "case"); }} onRecommendation={(c, verdict, notes) => { updateCase(c as InvestigationCase, { verdict, verdictNotes: notes }); logAction(c.id, `Final recommendation updated: ${verdict}`, "case"); flash("Final recommendation saved in this browser demo."); }}/> : <GenericSection active={active} onBack={() => setActive("Dashboard")} flash={flash} onDemoCall={startDemoCall} onOpenReport={openReport}/> }

      </main>

      <button className="assistantBubble" onClick={() => setChatOpen(v => !v)} aria-label="Open InvestiAI assistant"><Sparkles size={21}/><span className="assistantPing"/></button>
      {chatOpen && <div className="assistantPanel"><div className="assistantHead"><div className="assistantOrb"><Sparkles size={18}/></div><div><b>InvestiAI assistant</b><span>Demo assistant · ready</span></div><button onClick={() => setChatOpen(false)}><X size={16}/></button></div><div className="assistantBody"><div className="assistantMessage">Hi Parth! I can help you find a case, understand dashboard metrics or plan your next investigation.</div><div className="quickPrompts">{["Show pending cases", "Plan a field visit", "Explain API costs"].map(p => <button key={p} onClick={() => { if (p === "Show pending cases") goToCases({ status: "Pending Docs" }); else if (p === "Plan a field visit") setModal("visit"); else flash("API costs: ₹11.85 shown in demo usage data."); setChatOpen(false); }}>{p}</button>)}</div></div><div className="assistantInput"><input placeholder="Ask about your workspace…" onKeyDown={e => { if (e.key === "Enter" && e.currentTarget.value.trim()) { flash("Assistant responses are simulated in this demo."); e.currentTarget.value = ""; } }}/><button onClick={() => flash("Assistant responses are simulated in this demo.")}><Send size={15}/></button></div></div>}

      {selectedCase && active !== "Case Detail" && <div className="drawerScrim" onClick={() => setSelectedCase(null)}><aside className="caseDrawer" onClick={e => e.stopPropagation()}><div className="drawerHead"><div><span className="eyebrow">CASE OVERVIEW</span><h2>{selectedCase.insured}</h2><span>{selectedCase.id}</span></div><button className="closeIcon" onClick={() => setSelectedCase(null)}><X size={19}/></button></div><div className="drawerBadges"><StatusPill status={selectedCase.status}/><span className="typePill">{selectedCase.type}</span></div><div className="drawerStats"><div><span>Investigator</span><b>{selectedCase.investigator}</b></div><div><span>Days open</span><b>{selectedCase.daysOpen}</b></div><div><span>Progress</span><b>{selectedCase.progress}%</b></div></div><div className="drawerSection"><h3>Investigation progress</h3><div className="progressTrack largeProgress"><i style={{ width: `${selectedCase.progress}%` }}/></div><p>Current stage: {selectedCase.status}. Case information shown here is sample workspace data.</p></div><div className="drawerSection"><h3>Identifiers</h3><div className="identifierRow"><span>Vehicle number</span><b>{selectedCase.vehicle || "Not provided"}</b></div><div className="identifierRow"><span>Contact number</span><b>{selectedCase.phone || "Not provided"}</b></div><div className="identifierRow"><span>Created</span><b>{selectedCase.created}</b></div></div><div className="drawerSection"><h3>Document checklist</h3><div className="documentChecklist"><div><FileText size={14}/><span>Claim form</span><em>Pending</em></div><div><FileText size={14}/><span>Identity proof</span><em>Pending</em></div><div><FileText size={14}/><span>Repair / supporting documents</span><em>Pending</em></div></div><button className="outlineButton" onClick={() => { setSelectedCase(null); setActive("Documents"); }}>Open documents workspace <ArrowUpRight size={13}/></button></div><div className="drawerSection"><h3>Quick actions</h3><div className="drawerActions"><button className="outlineButton" onClick={() => { logAction(selectedCase.id, "Investigation notes opened", "case"); flash("Case activity updated."); }}><Activity size={14}/> Add activity</button><button className="outlineButton" onClick={startDemoCall}><Headphones size={14}/> Demo call</button><button className="outlineButton" onClick={draftEmail}><Mail size={14}/> Draft email</button><button className="outlineButton" onClick={openReport}><FileText size={14}/> Open report</button></div></div></aside></div>}

      {modal === "case" && <Modal title="Create a new investigation" description="Add the basic details. You can complete the remaining case information later." close={() => setModal(null)}><div className="formGrid"><Field label="Case reference" value={newCase.id} onChange={v => setNewCase(x => ({ ...x, id: v }))} placeholder="Auto-generated if blank"/><Field label="Insured name *" value={newCase.insured} onChange={v => setNewCase(x => ({ ...x, insured: v }))} placeholder="Enter insured person's name"/><label className="formField"><span>Investigation type</span><select value={newCase.type} onChange={e => setNewCase(x => ({ ...x, type: e.target.value }))}>{investigationTypes.map(t => <option key={t}>{t}</option>)}</select></label><label className="formField"><span>Assign investigator</span><select value={newCase.investigator} onChange={e => setNewCase(x => ({ ...x, investigator: e.target.value }))}>{investigators.map(t => <option key={t}>{t}</option>)}</select></label><Field label="Contact number" value={newCase.phone} onChange={v => setNewCase(x => ({ ...x, phone: v }))} placeholder="Optional"/></div><div className="modalNote"><ShieldCheck size={15}/> New cases are saved in this browser's demo workspace. Supabase persistence is not connected yet.</div><div className="modalActions"><button className="secondaryButton" onClick={() => setModal(null)}>Cancel</button><button className="primaryButton" onClick={addNewCase}><Plus size={15}/> Create case</button></div></Modal>}
      {modal === "visit" && <Modal title="Plan a field visit" description="Schedule an investigator visit and link it to an active case." close={() => setModal(null)}><div className="formGrid"><label className="formField fullField"><span>Case</span><select value={newVisit.caseId} onChange={e => setNewVisit(v => ({ ...v, caseId: e.target.value }))}>{cases.map(c => <option key={c.id} value={c.id}>{c.id} · {c.insured}</option>)}</select></label><label className="formField"><span>Investigator</span><select value={newVisit.investigator} onChange={e => setNewVisit(v => ({ ...v, investigator: e.target.value }))}>{investigators.map(t => <option key={t}>{t}</option>)}</select></label><Field label="Visit location *" value={newVisit.location} onChange={v => setNewVisit(x => ({ ...x, location: v }))} placeholder="Area, city or address"/><Field label="Date" type="date" value={newVisit.date} onChange={v => setNewVisit(x => ({ ...x, date: v }))}/><Field label="Time" type="time" value={newVisit.time} onChange={v => setNewVisit(x => ({ ...x, time: v }))}/><label className="formField fullField"><span>Visit purpose</span><select value={newVisit.purpose} onChange={e => setNewVisit(v => ({ ...v, purpose: e.target.value }))}><option>Site inspection</option><option>Insured interview</option><option>Witness interaction</option><option>Document collection</option><option>Vehicle inspection</option></select></label></div><div className="modalNote"><CalendarDays size={15}/> Visit reminders and maps can be connected in a later integration step.</div><div className="modalActions"><button className="secondaryButton" onClick={() => setModal(null)}>Cancel</button><button className="primaryButton" onClick={addVisit}><CalendarDays size={15}/> Save visit</button></div></Modal>}
      {modal === "network" && <Modal title="Cross-case match network" description="A relationship view of repeated identifiers across investigations." close={() => setModal(null)} wide><div className="networkEmpty"><div className="networkGraphic"><span className="node nodeA"><BriefcaseBusiness size={18}/></span><span className="node nodeB"><Users size={18}/></span><span className="node nodeC"><BriefcaseBusiness size={18}/></span><i className="networkLine lineA"/><i className="networkLine lineB"/></div><b>No linked identifiers detected</b><p>There are currently no repeated vehicle numbers or phone numbers across the sample cases. When a possible match is found, this view will show the related cases and the identifier that connects them.</p><div className="modalNote"><AlertCircle size={15}/> A cross-case match is an investigation lead only, not evidence of fraud.</div></div><div className="modalActions"><button className="secondaryButton" onClick={() => setModal(null)}>Close</button><button className="primaryButton" onClick={() => flash("Identifier matching refreshed against current demo cases.")}><RefreshCw size={15}/> Refresh matches</button></div></Modal>}
      {modal === "weather" && <Modal title="Weather lookup" description="Weather context can support field investigation planning. This preview does not call a live weather API." close={() => setModal(null)}><Field label="Location" value={weatherCity} onChange={setWeatherCity} placeholder="Enter city or location"/><div className="weatherPreview"><CloudSun size={26}/><div><b>Weather lookup preview</b><span>{weatherCity || "Selected location"} · Live provider not connected</span></div><span className="demoTag">DEMO</span></div><div className="modalNote"><AlertCircle size={15}/> No live weather conditions or historical records are being retrieved.</div><div className="modalActions"><button className="secondaryButton" onClick={() => setModal(null)}>Close</button><button className="primaryButton" onClick={() => { setModal(null); flash("Weather lookup is in demo mode; no external API was called."); }}>Preview lookup <ArrowRight size={15}/></button></div></Modal>}
      {modal === "plan" && <Modal title="Choose your InvestiAI plan" description="Plans and payment checkout are not connected in this prototype." close={() => setModal(null)}><div className="planCard"><div><span className="planLabel">CURRENT PLAN</span><h3>Free trial</h3><p>2 of 15 reports used · 3 days remaining</p></div><Sparkles size={24}/></div><div className="planOptions"><div><b>Professional</b><span>For growing investigation teams</span><strong>Custom pricing</strong></div><div><b>Enterprise</b><span>Multi-firm controls and integrations</span><strong>Talk to sales</strong></div></div><div className="modalActions"><button className="secondaryButton" onClick={() => setModal(null)}>Close</button><button className="primaryButton" onClick={() => { setModal(null); flash("Plan selection will be enabled with billing setup."); }}>Request plan details</button></div></Modal>}
      {modal === "notifications" && <Modal title="Notifications" description="Recent workspace alerts." close={() => setModal(null)}><div className="notificationList"><div><span className="notificationDot amberDot"/><div><b>3 days left in your free trial</b><span>Choose a plan to continue after trial expiry.</span></div></div><div><span className="notificationDot blueDot"/><div><b>2 active investigations</b><span>Your team has open cases awaiting investigation progress.</span></div></div><div><span className="notificationDot greenDot"/><div><b>API usage summary updated</b><span>All-time billable amount in this demo: ₹11.85.</span></div></div></div><div className="modalActions"><button className="primaryButton" onClick={() => setModal(null)}>Mark as reviewed</button></div></Modal>}
      {modal === "messages" && <Modal title="Workspace messages" description="Team messages and case communication." close={() => setModal(null)}><div className="emptyMessage"><MessageSquare size={24}/><b>No unread messages</b><span>New team messages and insurer communications will appear here.</span></div><div className="modalActions"><button className="primaryButton" onClick={() => { setModal(null); openNav("WhatsApp"); }}>Open WhatsApp workspace</button></div></Modal>}
      {modal === "call" && callTarget && <Modal title="AI customer call — demo" description="Preview a customer outreach conversation. No number is dialled and no audio is sent." close={() => { setModal(null); setCallState("ready"); }}><div className="callPreview"><div className="callPreviewAvatar"><Headphones size={19}/></div><div><b>{callTarget.insured}</b><span>{callTarget.id} · {callTarget.phone || "No phone number saved"}</span></div><span className="demoTag">SIMULATION</span></div><div className="callScript"><b>Call script preview</b><p>“Hello, this is the virtual assistant calling on behalf of the investigation team. We are contacting you regarding case {callTarget.id}. We would like to explain the investigation process and confirm the documents needed to proceed. Is this a convenient time to speak?”</p><small>Suggested follow-up: confirm whether the insured can share the claim form, identity proof and relevant supporting documents.</small></div>{callState === "complete" && <div className="callCompleted"><CheckCircle2 size={16}/><div><b>Demo call summary saved</b><span>Customer acknowledged the investigation. Document follow-up recommended in two business days. This is a generated sample summary.</span></div></div>}<div className="modalActions"><button className="secondaryButton" onClick={() => { setModal(null); setCallState("ready"); }}>Close</button><button className="primaryButton" disabled={callState === "calling"} onClick={runDemoCall}>{callState === "calling" ? "Simulating…" : callState === "complete" ? "Run again" : "Start demo call"}</button></div></Modal>}
      {modal === "email" && callTarget && <Modal title="Insurer email draft" description="Review and edit this draft. It will not be sent from this demo." close={() => setModal(null)}><div className="modalNote"><Mail size={15}/> Draft only. No email provider is connected and nothing will be sent.</div><Field label="To" value={emailTo} onChange={setEmailTo} placeholder="Recipient address"/><div className="emailDraftField"><label className="formField"><span>Subject</span><input value={emailSubject} onChange={e => setEmailSubject(e.target.value)}/></label><label className="formField"><span>Message</span><textarea value={emailBody} onChange={e => setEmailBody(e.target.value)}/></label></div><div className="modalActions"><button className="secondaryButton" onClick={() => { navigator.clipboard?.writeText(emailBody); flash("Email draft copied to clipboard."); }}>Copy draft</button><button className="primaryButton" onClick={() => { logAction(callTarget.id, "Insurer email draft prepared", "message"); setModal(null); flash("Email draft noted in the activity feed. It was not sent."); }}>Save draft</button></div></Modal>}
      {modal === "report" && callTarget && <Modal title="AI report studio" description="Build a structured draft from case information and investigator notes." close={() => setModal(null)} wide><div className="modalNote"><Sparkles size={15}/> Drafting assistance preview only. No AI service is connected; verify every fact and do not infer missing information.</div><div className="reportEditor"><div><label className="formField"><span>Investigation objective</span><textarea value={reportObjective} onChange={e => setReportObjective(e.target.value)}/></label><label className="formField"><span>Investigator observations</span><textarea value={reportObservations} onChange={e => setReportObservations(e.target.value)} placeholder="Add verified observations, interview notes and site findings…"/></label><label className="formField"><span>Evidence reviewed</span><textarea value={reportEvidence} onChange={e => setReportEvidence(e.target.value)} placeholder="List documents and evidence actually reviewed…"/></label></div><div className="reportPreview"><span className="eyebrow">REPORT PREVIEW</span><h3>Investigation summary</h3><p><b>Case:</b> {callTarget.id}</p><p><b>Insured:</b> {callTarget.insured}</p><p><b>Type:</b> {callTarget.type}</p><hr/><b>Objective</b><p>{reportObjective}</p><b>Observations</b><p>{reportObservations || "No observations entered yet."}</p><b>Evidence reviewed</b><p>{reportEvidence || "No evidence listed yet."}</p><div className="reportCaution"><AlertCircle size={14}/> This is a draft preview, not a verified finding or final report.</div></div></div><div className="modalActions"><button className="secondaryButton" onClick={() => setModal(null)}>Close</button><button className="primaryButton" onClick={downloadReportPreview}><Download size={14}/> Download preview</button></div></Modal>}
      {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
    </div>
  );
}

function KpiCard({ label, value, caption, icon: Icon, tone, onClick }: { label: string; value: string; caption: string; icon: LucideIcon; tone: string; onClick: () => void }) {
  return <button className={`kpiCard kpi-${tone}`} onClick={onClick}><div className="kpiTop"><span>{label}</span><i><Icon size={18}/></i></div><b>{value}</b><div className="kpiBottom"><span>{caption}</span><ArrowUpRight size={14}/></div></button>;
}
function PanelHeading({ eyebrow, title, subtitle, trailing }: { eyebrow: string; title: string; subtitle: React.ReactNode; trailing?: React.ReactNode }) {
  return <div className="panelHeading"><div><div className="panelEyebrow">{eyebrow}</div><div className="panelTitleRow"><h2>{title}</h2>{typeof subtitle === "string" ? <span className="panelSubtitle">{subtitle}</span> : <span className="panelSubtitle">{subtitle}</span>}</div></div>{trailing && <div className="panelTrailing">{trailing}</div>}</div>;
}
function UsageTile({ label, value, cost, icon: Icon, tone, onClick }: { label: string; value: number; cost: string; icon: LucideIcon; tone: string; onClick: () => void }) {
  return <button className={`usageTile usage-${tone}`} onClick={onClick}><span className="usageIcon"><Icon size={17}/></span><b>{value.toLocaleString("en-IN")}</b><span>{label}</span>{cost && <small>{cost}</small>}</button>;
}
function ActivityRow({ item, showDate, onClick }: { item: ActivityItem; showDate: boolean; onClick: () => void }) {
  const iconMap: Record<ActivityItem["kind"], LucideIcon> = { report: FileCheck2, message: MessageCircle, case: Plus, visit: MapPin, document: FileText, ai: Sparkles, assignment: RefreshCw };
  const Icon = iconMap[item.kind];
  return <><>{showDate && <div className="activityDate">{item.date}</div>}</><button className="activityRow" onClick={onClick}><span className={`activityIcon activity-${item.kind}`}><Icon size={14}/></span><span className="activityDescription"><b>{item.caseId}</b><span> — {item.text}</span><small>by {item.actor}</small></span><time>{item.time}</time></button></>;
}
function StatusPill({ status }: { status: CaseStatus }) {
  const cls = status.toLowerCase().replaceAll(" ", "-");
  return <span className={`statusPill status-${cls}`}><i/>{status}</span>;
}
function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <label className="formField"><span>{label}</span><input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}/></label>;
}
function Modal({ title, description, close, children, wide = false }: { title: string; description: string; close: () => void; children: React.ReactNode; wide?: boolean }) {
  return <div className="modalScrim" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}><div className={`modalCard ${wide ? "modalWide" : ""}`}><div className="modalHeader"><div><h2>{title}</h2><p>{description}</p></div><button className="closeIcon" onClick={close}><X size={19}/></button></div>{children}</div></div>;
}
function GenericSection({ active, onBack, flash, onDemoCall, onOpenReport }: { active: string; onBack: () => void; flash: (s: string) => void; onDemoCall: () => void; onOpenReport: () => void }) {
  const entries: Record<string, { desc: string; icon: LucideIcon; items: string[] }> = {
    Analytics: { desc: "Performance and workload insights for your investigation team.", icon: Activity, items: ["Case volume and closure trends", "Investigator workload", "Case ageing and turnaround time", "Report completion overview"] },
    "Call centre": { desc: "Run and review simulated customer conversations and follow-up actions.", icon: Headphones, items: ["Customer call script preview", "Demo call simulation", "Generated call summary", "Follow-up activity history"] },
    Documents: { desc: "Review the document checklist and supporting files for each investigation.", icon: FileText, items: ["Claim form and policy documents", "Identity and address proof", "Vehicle or repair evidence", "Pending document follow-up"] },
    Reports: { desc: "Prepare and review structured investigation reports.", icon: FileCheck2, items: ["Report templates", "Investigator observations", "Evidence reviewed", "PDF preview and export"] },
    Team: { desc: "Manage the people and roles in your investigation workspace.", icon: Users, items: ["Parth Prakash · Workspace admin", "Tripti Mishra · Investigator", "Ankit Rao · Reviewer", "Team invitations require authentication setup"] },
    "AI Report Studio": { desc: "Prepare structured investigation reports from verified case information.", icon: FileCheck2, items: ["Report templates", "Evidence and observation sections", "AI-assisted draft preview", "Human review before issue"] },
    "AI Investigation Advisor": { desc: "Review case information and organise next investigation steps.", icon: Sparkles, items: ["Case summary", "Suggested follow-up questions", "Document gap review", "Investigation checklist"] },
    Downloads: { desc: "Find reports and files generated from your workspace.", icon: Download, items: ["Investigation report PDFs", "Document exports", "Activity exports", "Download history"] },
    "Weather Lookup": { desc: "Look up weather context for field visits and incident locations.", icon: CloudSun, items: ["Location-based lookup", "Historical weather context", "Investigation date range", "Source and retrieval details"] },
    Investigators: { desc: "Manage investigator assignments and field workloads.", icon: Users, items: ["Investigator directory", "Active assignments", "Visit schedule", "Workload overview"] },
    WhatsApp: { desc: "Coordinate customer communication and document follow-ups.", icon: MessageCircle, items: ["Approved message templates", "Document upload reminders", "Message delivery log", "Human approval workflow"] },
    "My Checklist Overrides": { desc: "Customise document and field checklists by investigation type.", icon: ClipboardCheck, items: ["Investigation-type checklists", "Required and optional items", "Firm-specific overrides", "Checklist version history"] },
    "Insurer Master": { desc: "Maintain insurer and business configuration records.", icon: Building2, items: ["Insurer directory", "Contact information", "Service-level expectations", "Default report requirements"] },
    "Firm Branding": { desc: "Configure the identity used on reports and customer communications.", icon: Shield, items: ["Firm logo", "Report header and footer", "Contact and address details", "Brand preview"] },
    Settings: { desc: "Configure workspace preferences, access and integrations.", icon: Settings, items: ["Workspace profile", "Team roles and permissions", "Supabase connection", "Email, voice and WhatsApp integrations"] },
  };
  const entry = entries[active] || entries.Analytics;
  const Icon = entry.icon;
  return <div className="dashboardContent genericPage"><section className="welcomeRow"><div><div className="eyebrow">INVESTIAI WORKSPACE</div><h1>{active}</h1><p>{entry.desc}</p></div><button className="secondaryButton" onClick={onBack}><ArrowRight size={15}/> Back to dashboard</button></section><section className="surface genericSurface"><div className="genericHero"><span><Icon size={24}/></span><div><h2>{active} workspace</h2><p>This navigation area is part of the dashboard structure. The detailed module will be developed from its own reference screens.</p></div></div><div className="genericItems">{entry.items.map((s, i) => <div key={s}><span className="genericCheck"><CheckCircle2 size={14}/></span><b>{s}</b><span className="demoTag">PLANNED</span></div>)}</div><div className="modalNote"><AlertCircle size={15}/> This screen is a structured placeholder, not a fully connected production module yet.</div>{active === "Call centre" && <button className="primaryButton genericCallButton" onClick={onDemoCall}><Headphones size={15}/> Start a demo call</button>}{(active === "AI Report Studio" || active === "Reports") && <button className="primaryButton genericCallButton" onClick={onOpenReport}><FileCheck2 size={15}/> Open report studio</button>}{active === "Team" && <button className="outlineButton genericCallButton" onClick={() => flash("Team invitations will be enabled after authentication is connected.")}><Plus size={14}/> Invite member</button>}{active !== "Call centre" && active !== "Team" && active !== "AI Report Studio" && active !== "Reports" && <button className="outlineButton" onClick={() => flash(`${active}: detailed workflows are queued for implementation from the upcoming reference screenshots.`)}>View module details <ArrowUpRight size={14}/></button>}</section></div>;
}
