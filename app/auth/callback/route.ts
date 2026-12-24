import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request:Request){
  const url=new URL(request.url);
  const code=url.searchParams.get("code");
  const requestedNext=url.searchParams.get("next")||"/";
  // Only allow a same-origin relative path. Prevent callback open redirects.
  const safeNext=requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.includes("\\")
    ? requestedNext
    : "/";
  if(code){
    const supabase=await createSupabaseServerClient();
    const {error}=await supabase.auth.exchangeCodeForSession(code);
    if(error) return NextResponse.redirect(new URL(`/?auth_error=${encodeURIComponent("Email confirmation could not be completed. Please sign in again.")}`,url.origin));
  }
  return NextResponse.redirect(new URL(safeNext,url.origin));
}
