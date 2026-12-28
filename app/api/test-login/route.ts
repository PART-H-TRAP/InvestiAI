import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return Response.json({ error: "Cross-origin test login is not allowed." }, { status: 403 });
  }
  if (process.env.INVESTIAI_TEST_LOGIN_ENABLED !== "true") {
    return Response.json({ error: "Temporary test login is disabled." }, { status: 404 });
  }
  const email = process.env.INVESTIAI_TEST_EMAIL;
  const password = process.env.INVESTIAI_TEST_PASSWORD;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!email || !password || !url || !key) {
    return Response.json({ error: "Configure the test account and Supabase server settings before enabling test login." }, { status: 503 });
  }
  const cookieStore = cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(values: Array<{ name: string; value: string; options: any }>) {
        values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      },
    },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    return Response.json({ error: error?.message || "Test account could not sign in." }, { status: 401 });
  }
  return Response.json({ session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } }, { headers: { "Cache-Control": "no-store" } });
}
