import Form from "@/components/Form";
import { signup } from "../actions";
export const metadata = { title: "Create an account" };
export default function Page() {
  return <main className="center"><div className="panel stack"><h1>Create your account</h1><Form action={signup} button="Create account" className="stack">
    <div><label htmlFor="code">Invite code</label><input id="code" name="code" required autoComplete="off" /></div><div><label htmlFor="name">Your name</label><input id="name" name="name" required autoComplete="name" /></div>
    <div><label htmlFor="agency">Agency name</label><input id="agency" name="agency" autoComplete="organization" aria-describedby="ag-note" /><p id="ag-note" className="note">Leave blank if you are joining a teammate.</p></div><div><label htmlFor="phone">Agency phone</label><input id="phone" name="phone" type="tel" autoComplete="tel" /></div>
    <div><label htmlFor="email">Work email</label><input id="email" name="email" type="email" required autoComplete="username" /></div><div><label htmlFor="password">Password, 12 characters or more</label><input id="password" name="password" type="password" minLength={12} required autoComplete="new-password" /></div></Form><p className="note"><a href="/login">I already have an account</a></p></div></main>;
}
