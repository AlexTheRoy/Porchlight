import type { Metadata } from "next";
import "@fontsource-variable/figtree";
import "@fontsource/gabarito/700.css";
import "./globals.css";
export const metadata: Metadata = { title: { default: "Porchlight for Texas Medicare agencies", template: "%s | Porchlight" }, description: "Help Texas Medicare clients get ready before you talk. Look up 2027 plan changes in all 254 counties." };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
