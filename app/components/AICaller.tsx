"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, CheckCircle2, FileText, Mail, MessageCircle, PhoneCall, RefreshCw, Send, ShieldCheck, Sparkles } from "lucide-react";

type Props = {
  supabase: any;
  cases: any[];
  insurers: any[];
  members: any[];
  workspaceId: string;
  canOperate: boolean;
  flash: (message: string) => void;
};

function Pill({ children, tone = "neutral" }: { children: any; tone?: string }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

const statusLabel: Record<string,string> = {
  queued: "Queued", ringing: "Calling customer", "in-progress": "Call in progress", completed: "Call completed",
  failed: "Call failed", "no-answer": "No answer", busy: "Line busy", cancelled: "Cancelled", ended: "Ended"
};

export default function AICaller({ supabase, cases, insurers, members, workspaceId, canOperate, flash }: Props) {
  const [caseId, setCaseId] = useState("");
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [checklist, setChecklist] = useState<any[]>([]);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [consentBasis, setConsentBasis] = useState("");
  const [busy, setBusy] = useState(false);
  const [whatsappBusy, setWhatsappBusy] = useState(false);
  const [whatsappOptInConfirmed, setWhatsappOptInConfirmed] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [whatsappTemplateName, setWhatsappTemplateName] = useState("");
  const [whatsappLanguageCode, setWhatsappLanguageCode] = useState("en");
  const [whatsappTemplateParameters, setWhatsappTemplateParameters] = useState("");
  const [expandedTranscript, setExpandedTranscript] = useState(false);

  const selectedCase = useMemo(() => cases.find((row) => row.id === caseId) || null, [cases, caseId]);
  const selectedSession = useMemo(() => sessions.find((row) => row.id === selectedSessionId) || sessions[0] || null, [sessions, selectedSessionId]);
  const insurer = useMemo(() => insurers.find((row) => row.id === selectedCase?.insurer_id) || insurers.find((row) => row.name === selectedCase?.insurer_name) || null, [insurers, selectedCase]);
  const investigator = useMemo(() => members.find((row) => row.id === selectedCase?.assigned_member_id) || null, [members, selectedCase]);
  const outstandingDocs = useMemo(() => checklist.filter((row) => row.required && !["Received", "Verified"].includes(row.status)).map((row) => row.document_name), [checklist]);

  const loadSessions = useCallback(async () => {
    if (!caseId || !supabase) { setSessions([]); return; }
    const { data, error } = await supabase.from("ai_call_sessions").select("*").eq("workspace_id", workspaceId).eq("case_id", caseId).order("created_at", { ascending: false }).limit(20);
    if (error) { flash(`Could not load AI call history: ${error.message}`); return; }
    setSessions(data || []);
    if (!selectedSessionId && data?.[0]?.id) setSelectedSessionId(data[0].id);
  }, [caseId, supabase, workspaceId, flash, selectedSessionId]);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!caseId || !supabase) { setChecklist([]); return; }
      const { data, error } = await supabase.from("case_checklist_items").select("id,document_name,required,status,description").eq("workspace_id", workspaceId).eq("case_id", caseId).order("sort_order");
      if (!alive) return;
      if (error) flash(`Could not load the case checklist: ${error.message}`); else setChecklist(data || []);
    }
    load();
    setConsentConfirmed(false); setConsentBasis(""); setSelectedSessionId(""); setWhatsappOptInConfirmed(false);
    return () => { alive = false; };
  }, [caseId, supabase, workspaceId, flash]);

  useEffect(() => { setWhatsappOptInConfirmed(false); }, [selectedSessionId]);
  useEffect(() => { loadSessions(); }, [loadSessions]);
  useEffect(() => {
    if (!caseId) return;
    const active = sessions.some((row) => ["queued", "ringing", "in-progress"].includes(row.status));
    if (!active) return;
    const timer = window.setInterval(() => { loadSessions(); }, 6000);
    return () => window.clearInterval(timer);
  }, [caseId, sessions, loadSessions]);

  useEffect(() => {
    if (!selectedCase || !selectedSession) return;
    const docs = (selectedSession.metadata?.documents_to_prepare || outstandingDocs);
    setWhatsappTemplateParameters([selectedCase.insured_name || "Customer", selectedCase.case_reference, docs.length ? docs.join(", ") : "Policy copy, identity proof, claim form and relevant incident documents"].join("\n"));
    setMessageBody(`Hello ${selectedCase.insured_name || ""}, your insurance case ${selectedCase.case_reference} has been assigned to our firm. Please keep these documents ready: ${docs.length ? docs.join(", ") : "policy copy, identity proof, claim form and relevant incident documents"}. ${investigator?.full_name ? `${investigator.full_name} has been assigned and will contact you before visiting.` : "Our investigator will be assigned and will contact you before visiting."} Reply here if you need assistance.`);
    setEmailTo(insurer?.claims_email || "");
    setEmailSubject(`Initial customer contact completed – ${selectedCase.case_reference}`);
    const reachedCustomer = selectedSession.status === "completed" && Boolean(selectedSession.transcript);
    setEmailBody(`Dear Claims Team,\n\nThis is to update you on the initial outbound AI customer-notification call attempt for the following assignment. Please refer to the call status and transcript in our investigation record for the exact outcome.\n\nCase reference: ${selectedCase.case_reference}\nClaim number: ${selectedCase.claim_number || "Not provided"}\nInsured: ${selectedCase.insured_name}\nCustomer contact: ${selectedSession.to_number}\nCall status: ${statusLabel[selectedSession.status] || selectedSession.status}\nCall end reason: ${selectedSession.ended_reason || "Not provided"}\nInvestigator: ${investigator?.full_name || "To be assigned"}\n\n${reachedCustomer ? "The call conversation covered assignment of the case to our firm, the investigator contact-before-visit process, and preparation of relevant claim documents." : "The call did not produce a confirmed completed conversation. Please treat this as an outbound call attempt only; the customer notification may need to be repeated by an authorised team member."}\n\nRegards,\nInvestigation Operations Team`);
  }, [selectedCase?.id, selectedSession?.id, selectedSession?.status, insurer?.claims_email, investigator?.full_name, outstandingDocs]);

  async function startCall() {
    if (!selectedCase || !consentConfirmed || consentBasis.trim().length < 8) return;
    if (!selectedCase.contact_consent || !selectedCase.consent_captured_at || !selectedCase.contact_consent_basis) {
      flash("Record the customer's contact permission/lawful basis in the case before initiating an AI call."); return;
    }
    if (!window.confirm(`Start an automated service-notification call to ${selectedCase.insured_name} at ${selectedCase.insured_phone}?`)) return;
    setBusy(true);
    try {
      const response = await fetch("/api/ai-caller/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId, confirmVoiceConsent: true, voiceConsentBasis: consentBasis }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not start the AI call.");
      setConsentConfirmed(false); setConsentBasis(""); setSelectedSessionId(result.sessionId);
      await loadSessions();
      flash("AI call initiated. The call status and transcript will appear here when the provider reports them.");
    } catch (error) { flash(error instanceof Error ? error.message : "AI call failed."); }
    finally { setBusy(false); }
  }

  async function sendDocumentMessage() {
    if (!selectedCase || !selectedSession || selectedSession.status !== "completed") return;
    if (!selectedSession.transcript) { flash("No call transcript is available to verify the customer WhatsApp opt-in. Do not send the follow-up until consent is independently confirmed and recorded."); return; }
    if (!whatsappOptInConfirmed) { flash("Confirm from the call transcript that the customer agreed to receive the WhatsApp document list."); return; }
    if (!selectedCase.contact_consent || !selectedCase.consent_captured_at || !selectedCase.contact_consent_basis) { flash("Recorded customer contact permission is required before WhatsApp delivery."); return; }
    if (!window.confirm("Send this document-preparation message to the insured's saved WhatsApp number?")) return;
    setWhatsappBusy(true);
    try {
      const response = await fetch("/api/whatsapp/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId, to: selectedCase.insured_phone, templateName: whatsappTemplateName, languageCode: whatsappLanguageCode, templateComponents: [{ type: "body", parameters: whatsappTemplateParameters.split("\n").map((text) => ({ type: "text", text: text.trim() })) }] }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "WhatsApp message failed.");
      await supabase.from("ai_call_sessions").update({ followup_whatsapp_status: "sent", customer_whatsapp_opt_in: true }).eq("id", selectedSession.id);
      await loadSessions(); flash("Document-preparation WhatsApp message submitted successfully.");
    } catch (error) { flash(error instanceof Error ? error.message : "WhatsApp send failed."); }
    finally { setWhatsappBusy(false); }
  }

  async function sendInsurerEmail() {
    if (!selectedCase || !selectedSession || !selectedSession.provider_call_id || !["completed", "failed", "no-answer", "busy", "cancelled"].includes(selectedSession.status)) return;
    if (!emailTo.trim()) { flash("Add the insurer's claims email address before sending."); return; }
    if (!window.confirm(`Send the first-call completion email to ${emailTo}?`)) return;
    setEmailBusy(true);
    try {
      const response = await fetch("/api/email/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId, to: emailTo, subject: emailSubject, body: emailBody }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Insurer email failed.");
      await supabase.from("ai_call_sessions").update({ insurer_email_status: "sent" }).eq("id", selectedSession.id);
      await loadSessions(); flash("First-call completion email submitted successfully.");
    } catch (error) { flash(error instanceof Error ? error.message : "Email send failed."); }
    finally { setEmailBusy(false); }
  }

  const canStart = canOperate && selectedCase && selectedCase.insured_phone && consentConfirmed && consentBasis.trim().length >= 8;
  const callFinished = Boolean(selectedSession?.provider_call_id && ["completed", "failed", "no-answer", "busy", "cancelled"].includes(selectedSession.status));
  return <div className="pageWrap aiCallerPage">
    <div className="pageHead"><div><p className="eyebrow">INTELLIGENCE · CUSTOMER COMMUNICATION</p><h1>Outbound AI Caller</h1><p>Notify the customer about the assignment, explain the investigator visit process, send the document checklist and prepare the insurer update.</p></div><div className="aiCallerStatus"><Pill tone="info">Vapi voice integration</Pill></div></div>
    <div className="aiCallerNotice"><ShieldCheck size={18}/><div><b>Controlled service calls</b><span>Only call customers when documented permission for an automated service call is on file. Review the follow-up message and insurer email before sending. No claim decisions or payment requests are made by this assistant.</span></div></div>
    <div className="aiCallerGrid">
      <section className="card aiCallerSetup"><div className="panelTitle"><div><h2>1. Select case & prepare call</h2><p>Customer details and required documents are loaded from the case.</p></div><PhoneCall size={20}/></div>
        <label className="field"><span>Investigation case</span><select value={caseId} onChange={(event) => setCaseId(event.target.value)}><option value="">Select a case</option>{cases.filter((row) => row.status !== "Closed").map((row) => <option key={row.id} value={row.id}>{row.case_reference} · {row.insured_name} · {row.insured_phone || "No phone"}</option>)}</select></label>
        {selectedCase ? <>
          <div className="aiCallerCaseSummary"><div><small>INSURED</small><b>{selectedCase.insured_name}</b></div><div><small>PHONE</small><b>{selectedCase.insured_phone || "Not recorded"}</b></div><div><small>INSURER</small><b>{selectedCase.insurer_name || "Not recorded"}</b></div><div><small>INVESTIGATOR</small><b>{investigator?.full_name || "To be assigned"}</b></div></div>
          <div className="aiCallerScript"><b><Sparkles size={15}/> What the AI will communicate</b><ul><li>Your case has been assigned to our investigation firm.</li><li>An investigator will be assigned and will contact you before visiting.</li><li>Please prepare the documents listed below.</li><li>We can send the document list to you on WhatsApp.</li></ul></div>
          <div className="aiCallerDocuments"><div className="rowBetween"><b>Documents to prepare</b><span>{outstandingDocs.length} pending</span></div>{outstandingDocs.length ? outstandingDocs.map((name) => <div className="aiCallerDoc" key={name}><FileText size={15}/>{name}</div>) : <p className="muted">No outstanding required checklist items. The assistant will give a general reminder to keep relevant claim documents ready.</p>}</div>
          {!selectedCase.insured_phone && <div className="errorBox">Add the insured's phone number to the case before calling.</div>}
          {!selectedCase.contact_consent || !selectedCase.consent_captured_at || !selectedCase.contact_consent_basis ? <div className="errorBox">Customer contact permission/lawful basis is not recorded on this case. Complete the case contact-consent fields first.</div> : <div className="successNote"><CheckCircle2 size={15}/> General customer-contact permission is recorded.</div>}
          <label className="consentCheck"><input type="checkbox" checked={consentConfirmed} onChange={(event) => setConsentConfirmed(event.target.checked)}/><span>I confirm that the customer has specifically agreed to receive this automated service call, and the evidence is held by our firm.</span></label>
          <label className="field"><span>Consent evidence / source reference</span><textarea rows={2} value={consentBasis} onChange={(event) => setConsentBasis(event.target.value)} placeholder="e.g. Written consent form dated 28 Dec 2026, stored under case documents"/></label>
          <button className="btn primary aiCallerStart" onClick={startCall} disabled={!canStart || busy}>{busy ? "Starting call…" : <><PhoneCall size={16}/> Start outbound AI call</>}</button>
          <p className="miniFoot">A Vapi account, a configured assistant and an outbound-capable phone number are required. The call is not a simulation when this button succeeds.</p>
        </> : <div className="emptyState"><PhoneCall size={28}/><b>Select a case to begin</b><span>Choose an open case to load the customer details and pending document checklist.</span></div>}
      </section>
      <section className="card aiCallerHistory"><div className="panelTitle"><div><h2>2. Call activity</h2><p>Live call status, outcome and transcript.</p></div><button className="iconButton" onClick={loadSessions} title="Refresh call history"><RefreshCw size={16}/></button></div>
        {!caseId ? <div className="emptyState"><Activity size={26}/><b>No case selected</b><span>Call activity will appear here.</span></div> : sessions.length ? <><div className="aiCallSessionList">{sessions.map((session) => <button key={session.id} className={`aiCallSession ${selectedSession?.id === session.id ? "active" : ""}`} onClick={() => setSelectedSessionId(session.id)}><span className="aiCallSessionIcon"><PhoneCall size={16}/></span><span><b>{statusLabel[session.status] || session.status}</b><small>{new Date(session.created_at).toLocaleString("en-IN")}</small></span><Pill tone={session.status === "completed" ? "success" : session.status === "failed" ? "danger" : "info"}>{statusLabel[session.status] || session.status}</Pill></button>)}</div>
          {selectedSession && <div className="aiCallDetail"><div className="rowBetween"><b>Selected call outcome</b><Pill tone={selectedSession.status === "completed" ? "success" : selectedSession.status === "failed" ? "danger" : "info"}>{statusLabel[selectedSession.status] || selectedSession.status}</Pill></div>{selectedSession.error_message && <div className="errorBox">{selectedSession.error_message}</div>}{selectedSession.ended_reason && <p className="miniFoot">End reason: {selectedSession.ended_reason}</p>}{selectedSession.call_summary && <div className="aiCallerSummary"><b>Call summary</b><p>{selectedSession.call_summary}</p></div>}{selectedSession.transcript && <><button className="linkText" onClick={() => setExpandedTranscript(!expandedTranscript)}>{expandedTranscript ? "Hide transcript" : "View call transcript"}</button>{expandedTranscript && <pre className="aiCallerTranscript">{selectedSession.transcript}</pre>}</>}{selectedSession.status === "completed" && <div className="successNote"><CheckCircle2 size={15}/> Call report received. Review the follow-up actions below.</div>}</div>}
        </> : <div className="emptyState"><Activity size={26}/><b>No calls yet</b><span>After you start a call, its status and result will be recorded here.</span></div>}
      </section>
    </div>
    {callFinished && selectedCase && <section className="card aiCallerFollowups"><div className="panelTitle"><div><h2>3. Post-call follow-up</h2><p>Review the prepared communication. Each action is sent only when you confirm it.</p></div><Pill tone={selectedSession.status === "completed" ? "success" : "warning"}>{statusLabel[selectedSession.status] || selectedSession.status}</Pill></div>
      <div className="aiCallerFollowupGrid"><div className="aiCallerFollowup"><div className="aiCallerFollowupHead"><MessageCircle size={18}/><div><b>Send document list on WhatsApp</b><small>To {selectedCase.insured_phone || "No customer number"}</small></div><Pill tone={selectedSession.followup_whatsapp_status === "sent" ? "success" : "neutral"}>{selectedSession.followup_whatsapp_status === "sent" ? "Sent" : "Pending"}</Pill></div><label className="field"><span>Approved WhatsApp template name</span><input value={whatsappTemplateName} onChange={(event) => setWhatsappTemplateName(event.target.value)} placeholder="e.g. investigation_document_preparation"/></label><label className="field"><span>Template language code</span><input value={whatsappLanguageCode} onChange={(event) => setWhatsappLanguageCode(event.target.value)}/></label><label className="field"><span>Template body parameters (one per line, in Meta template order)</span><textarea rows={3} value={whatsappTemplateParameters} onChange={(event) => setWhatsappTemplateParameters(event.target.value)}/></label><label className="consentCheck"><input type="checkbox" checked={whatsappOptInConfirmed} onChange={(event) => setWhatsappOptInConfirmed(event.target.checked)}/><span>I verified from the call transcript that the customer agreed to receive the document list on WhatsApp.</span></label><label className="field"><span>Suggested template wording (create this exact text in Meta for the approved template)</span><textarea rows={7} value={messageBody} readOnly/></label><button className="btn primary" onClick={sendDocumentMessage} disabled={whatsappBusy || selectedSession.status !== "completed" || !selectedSession.transcript || selectedSession.followup_whatsapp_status === "sent" || !selectedCase.insured_phone || !whatsappOptInConfirmed || !whatsappTemplateName.trim()}>{whatsappBusy ? "Sending…" : <><Send size={15}/> Send WhatsApp message</>}</button><p className="miniFoot">Requires Meta WhatsApp credentials, recorded customer-contact permission, customer opt-in from the call and an approved Meta template. A phone call does not open the WhatsApp 24-hour window.</p></div>
        <div className="aiCallerFollowup"><div className="aiCallerFollowupHead"><Mail size={18}/><div><b>Notify insurance company</b><small>Confirms the initial customer call was made</small></div><Pill tone={selectedSession.insurer_email_status === "sent" ? "success" : "neutral"}>{selectedSession.insurer_email_status === "sent" ? "Sent" : "Pending"}</Pill></div><label className="field"><span>Insurer claims email</span><input type="email" value={emailTo} onChange={(event) => setEmailTo(event.target.value)} placeholder="claims@insurer.com"/></label><label className="field"><span>Subject</span><input value={emailSubject} onChange={(event) => setEmailSubject(event.target.value)}/></label><label className="field"><span>Email preview</span><textarea rows={7} value={emailBody} onChange={(event) => setEmailBody(event.target.value)}/></label><button className="btn primary" onClick={sendInsurerEmail} disabled={emailBusy || selectedSession.insurer_email_status === "sent" || !emailTo.trim()}>{emailBusy ? "Sending…" : <><Send size={15}/> Send insurer email</>}</button><p className="miniFoot">Uses the firm's verified Resend sender identity. The recipient defaults to the insurer's claims email in Insurer Master.</p></div></div>
    </section>}
    <section className="aiCallerFlow"><div><span>01</span><b>AI calls customer</b><small>Assignment notification & document reminder</small></div><div><span>02</span><b>WhatsApp follow-up</b><small>Customer receives the pending document list</small></div><div><span>03</span><b>Insurer email</b><small>First-call completion is confirmed</small></div></section>
  </div>;
}
