import { createHash, randomBytes } from "node:crypto";
import { getWorkspaceContext, apiError } from "@/lib/server/auth";

export async function POST(request:Request){
  try{
    const ctx=await getWorkspaceContext(["firm_admin","manager"]);
    const {email,role}=await request.json();
    const clean=String(email||"").trim().toLowerCase();
    if(!/^\S+@\S+\.\S+$/.test(clean)) return Response.json({error:"Enter a valid email address"},{status:400});
    if(!["manager","investigator","reviewer","accountant"].includes(role)) return Response.json({error:"Invalid team role"},{status:400});
    const token=randomBytes(32).toString("hex"); const hash=createHash("sha256").update(token).digest("hex");
    const {data,error}=await ctx.supabase.from("workspace_invites").insert({workspace_id:ctx.workspaceId,email:clean,role,token_hash:hash,invited_by:ctx.user.id,expires_at:new Date(Date.now()+7*86400000).toISOString()}).select("id").single();
    if(error) throw error;
    const joinUrl=`${process.env.NEXT_PUBLIC_SITE_URL||new URL(request.url).origin}/join?token=${token}`;
    let emailSent=false;
    if(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM){
      const resp=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.EMAIL_FROM,to:[clean],subject:"You are invited to InvestiAI",text:`You have been invited to join an InvestiAI workspace as ${role}. This link expires in 7 days: ${joinUrl}`})}); emailSent=resp.ok;
    }
    return Response.json({ok:true,inviteId:data.id,joinUrl,emailSent,expiresAt:new Date(Date.now()+7*86400000).toISOString()});
  }catch(error){return apiError(error);}
}
