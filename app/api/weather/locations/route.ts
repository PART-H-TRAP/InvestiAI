import { getWorkspaceContext, apiError } from "@/lib/server/auth";

export async function GET(request: Request) {
  try { await getWorkspaceContext(); } catch (error) { return apiError(error); }
  const url = new URL(request.url);
  const query = (url.searchParams.get("query") || "").trim();
  const state = (url.searchParams.get("state") || "").trim();
  if (query.length < 2) return Response.json({ error: "Enter at least two letters of a city name." }, { status: 400 });
  try {
    const params = new URLSearchParams({ name: query, count: "20", language: "en", format: "json" });
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) return Response.json({ error: data.reason || "Location search is unavailable." }, { status: 502 });
    const results = (data.results || [])
      .filter((place: any) => (place.country_code === "IN" || place.country === "India") && (!state || String(place.admin1 || "").toLowerCase().includes(state.toLowerCase())))
      .slice(0, 10)
      .map((place: any) => ({ id: place.id, name: place.name, admin1: place.admin1 || "", country: place.country || "India", latitude: place.latitude, longitude: place.longitude }));
    return Response.json({ results });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "City search failed." }, { status: 502 });
  }
}
