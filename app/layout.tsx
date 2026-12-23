import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "InvestiAI — Investigation Command Centre",
  description: "A workspace for insurance investigation teams to track cases, field visits, evidence and reporting.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
