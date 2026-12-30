import Brand from "@/components/Brand";
import { demo, requireUser } from "@/lib/auth";
import { logout } from "../actions";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return <>{demo() && <p className="demo">Test version. Use made-up clients only, not real health information.</p>}
    <header className="top"><div className="wrap"><Brand href="/app" /><nav aria-label="Agency"><a href="/app">Clients</a><a href="/app/settings">Settings</a>{u.isOwner && <a href="/app/leads">Requests</a>}<form action={logout}><button className="link">Sign out</button></form></nav></div></header>
    <main className="main"><div className="wrap">{children}</div></main></>;
}
