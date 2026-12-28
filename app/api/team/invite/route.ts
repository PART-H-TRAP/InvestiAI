import { createHash, randomBytes } from "node:crypto";
import { getWorkspaceContext, apiError } from "@/lib/server/auth";

export async function POST(request:Request){
  try{
    const ctx=await getWorkspaceContext(["firm_admin","manager"]);
    const {email,role,full_name,assigned_city,whatsapp_number,login_username}=await request.json();
    const clean=String(email||"").trim().toLowerCase();
    if(!/^\S+@\S+\.\S+$/.test(clean)) return Response.json({error:"Enter a valid email address"},{status:400});
    if(!["manager","investigator","reviewer","accountant"].includes(role)) return Response.json({error:"Invalid team role"},{status:400});
    const token=randomBytes(32).toString("hex"); const hash=createHash("sha256").update(token).digest("hex");
    const cleanName=String(full_name||"").trim();
    const cleanCity=String(assigned_city||"").trim();
    const cleanPhone=String(whatsapp_number||"").trim();
    const cleanUsername=String(login_username||"").trim().toLowerCase();
    if(role==="investigator"&&[full_name,assigned_city,whatsapp_number,login_username].some(value=>String(value||"").trim())&&(cleanName.length<2||cleanCity.length<2||cleanPhone.length<7||cleanUsername.length<3)) return Response.json({error:"For field investigator profiles, provide full name, assigned city, WhatsApp number and a username of at least 3 characters."},{status:400});
    if(cleanName.length>120||cleanCity.length>120||cleanPhone.length>40||cleanUsername.length>60||!(/^[a-z0-9._-]*$/.test(cleanUsername))) return Response.json({error:"One or more investigator profile fields are invalid."},{status:400});
    const {data,error}=await ctx.supabase.from("workspace_invites").insert({workspace_id:ctx.workspaceId,email:clean,role,invite_full_name:cleanName||null,assigned_city:cleanCity||null,whatsapp_number:cleanPhone||null,login_username:cleanUsername||null,token_hash:hash,invited_by:ctx.user.id,expires_at:new Date(Date.now()+7*86400000).toISOString()}).select("id").single();
    if(error) throw error;
    const joinUrl=`${process.env.NEXT_PUBLIC_SITE_URL||new URL(request.url).origin}/join?token=${token}`;
    let emailSent=false;
    if(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM){
      const resp=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.EMAIL_FROM,to:[clean],subject:"You are invited to InvestiAI",text:`You have been invited to join an InvestiAI workspace as ${role}. This link expires in 7 days: ${joinUrl}`})}); emailSent=resp.ok;
    }
    return Response.json({ok:true,inviteId:data.id,joinUrl,emailSent,expiresAt:new Date(Date.now()+7*86400000).toISOString()});
  }catch(error){return apiError(error);}
}
