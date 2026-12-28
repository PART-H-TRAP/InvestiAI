import { getWorkspaceContext, apiError } from "@/lib/server/auth";
export async function GET(request: Request) {
  try { await getWorkspaceContext(); } catch (error) { return apiError(error); }
  const url = new URL(request.url);
  const city = url.searchParams.get("city") || "";
  const state = url.searchParams.get("state") || "";
  const date = url.searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const rawLat = url.searchParams.get("latitude");
  const rawLon = url.searchParams.get("longitude");
  let place: any;
  try {
    if (rawLat !== null || rawLon !== null) {
      if (rawLat === null || rawLon === null) return Response.json({ error: "Provide both latitude and longitude." }, { status: 400 });
      const latitude = Number(rawLat); const longitude = Number(rawLon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        return Response.json({ error: "Enter valid latitude (-90 to 90) and longitude (-180 to 180)." }, { status: 400 });
      }
      place = { name: city || "Selected coordinates", admin1: "", country: "", latitude, longitude };
    } else {
      if (!city.trim()) return Response.json({ error: "Enter a city or provide both coordinates." }, { status: 400 });
      const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=20&language=en&format=json`, { cache: "no-store" });
      const geoData = await geo.json();
      const results = (geoData.results || []).filter((item: any) => !state || String(item.admin1 || "").toLowerCase().includes(state.toLowerCase()));
      place = results[0] || geoData.results?.[0];
      if (!place) return Response.json({ error: "Location not found" }, { status: 404 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return Response.json({ error: "Enter a valid date." }, { status: 400 });
    const today = new Date().toISOString().slice(0, 10); const past = date < today;
    const endpoint = past ? "https://archive-api.open-meteo.com/v1/archive" : "https://api.open-meteo.com/v1/forecast";
    const params = new URLSearchParams({ latitude: String(place.latitude), longitude: String(place.longitude), daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max", timezone: "Asia/Kolkata", start_date: date, end_date: date });
    if (!past) { params.delete("start_date"); params.delete("end_date"); params.set("forecast_days", "7"); }
    const weather = await fetch(`${endpoint}?${params}`, { cache: "no-store" }); const data = await weather.json();
    if (!weather.ok) return Response.json({ error: data.reason || "Weather source unavailable" }, { status: 502 });
    return Response.json({ place: { name: place.name, admin1: place.admin1, country: place.country, latitude: place.latitude, longitude: place.longitude }, period: past ? "historical" : "forecast", data, source: "Open-Meteo" });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Weather lookup failed" }, { status: 502 }); }
}
