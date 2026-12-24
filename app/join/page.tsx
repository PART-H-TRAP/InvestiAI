import { Suspense } from "react";
import JoinForm from "./join-form";

export default function JoinPage() {
  return <Suspense fallback={<main className="fullScreenState">Loading invitation…</main>}><JoinForm /></Suspense>;
}
