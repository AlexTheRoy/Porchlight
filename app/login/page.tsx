import { redirect } from "next/navigation";
import Form from "@/components/Form";
import { currentUser } from "@/lib/auth";
import { login } from "../actions";
export const metadata = { title: "Sign in" };
export default async function Page() {
  if (await currentUser()) redirect("/app");
  return <main className="center"><div className="panel stack"><h1>Agency sign in</h1><Form action={login} button="Sign in" className="stack"><div><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required /></div><div><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div></Form><p className="note"><a href="/signup">I have an invite code</a> or <a href="/">back to Porchlight</a></p></div></main>;
}
