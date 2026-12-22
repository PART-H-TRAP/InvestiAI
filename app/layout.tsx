import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "InvestiAI — Claims Investigation Workspace", description: "Team workspace for structured insurance investigations." };
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body>{children}</body></html>;
}