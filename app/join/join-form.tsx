"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { ShieldCheck, Mail, Lock, UserRound, CheckCircle2 } from "lucide-react";

export default function JoinForm() {
  const search = useSearchParams();
  const token = search.get("token") || "";
  const supabase = getSupabaseBrowserClient();
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [name,setName] = useState("");
  const [mode,setMode] = useState<"signup"|"signin">("signup");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [done,setDone] = useState(false);

  useEffect(() => {
    if (!token) setMessage("This invitation link is missing its token. Ask your workspace administrator for a fresh invitation.");
    if (supabase) supabase.auth.getSession().then(({data}) => { if (data.session) void accept(); });
    // Invitation token is stable for the life of this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, token]);

  async function accept() {
    if (!supabase || !token) return;
    setBusy(true);
    const {error} = await supabase.rpc("accept_workspace_invite", {invite_token:token});
    setBusy(false);
    if (error) setMessage(error.message);
    else { setDone(true); window.setTimeout(() => window.location.assign("/"), 900); }
  }

  async function submit(e:React.FormEvent) {
    e.preventDefault();
    if (!supabase) { setMessage("Supabase is not configured on this deployment."); return; }
    if (!token) { setMessage("Invitation token is missing."); return; }
    setBusy(true); setMessage("");
    const result = mode === "signup"
      ? await supabase.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:`${window.location.origin}/auth/callback?next=${encodeURIComponent(`/join?token=${token}`)}`}})
      : await supabase.auth.signInWithPassword({email,password});
    if (result.error) { setBusy(false); setMessage(result.error.message); return; }
    if (result.data.session) await accept();
    else { setBusy(false); setMessage("Check your email to confirm the account, then open the invitation link again."); }
  }

  return <main className="authShell"><section className="authCard"><div className="authLogo"><ShieldCheck size={26}/><span>InvestiAI</span></div><h1>{done?"Invitation accepted":"Join your investigation workspace"}</h1><p>{done?"Your account is ready. Redirecting…":"Create an account or sign in using the email address this invitation was sent to."}</p>{done?<CheckCircle2 size={42}/>:<form onSubmit={submit} className="authForm">{mode==="signup"&&<label><span>Full name</span><div><UserRound/><input required value={name} onChange={e=>setName(e.target.value)} /></div></label>}<label><span>Email address</span><div><Mail/><input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/></div></label><label><span>Password</span><div><Lock/><input required type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></div></label><button disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create account and join":"Sign in and join"}</button><button type="button" className="textButton" onClick={()=>setMode(mode==="signup"?"signin":"signup")}>{mode==="signup"?"Already registered? Sign in":"Need an account? Create one"}</button></form>}{message&&<div className="authError">{message}</div>}</section></main>;
}
