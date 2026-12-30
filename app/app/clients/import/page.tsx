import Link from "next/link";
import Upload from "@/components/Upload";
import { requireUser } from "@/lib/auth";
export const metadata = { title: "Upload clients" };
export default async function Page() {
  await requireUser();
  return <div style={{ maxWidth: 860 }}><p><Link href="/app">All clients</Link></p><h1 style={{ margin: "10px 0 12px" }}>Upload your client list</h1>
    <p style={{ maxWidth: "38em", marginBottom: 26 }}>Export your clients from your CRM or spreadsheet as a CSV file. You will see what we found before anything is saved.</p><Upload /></div>;
}
