import Form from "@/components/Form";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { when } from "@/lib/clock";
import { inviteTeammate, saveAgency } from "../../actions";
export const metadata = { title: "Settings" };
export default async function Page() {
  const u = await requireUser();
  const team = await q("select name,email from users where agency_id=$1 order by created_at", [u.agencyId]);
  const log = await q("select a.at,a.action,u.name who,c.first_name,c.last_name from audit a left join users u on u.id=a.user_id left join clients c on c.id=a.client_id where a.agency_id=$1 order by a.id desc limit 25", [u.agencyId]);
  return <><h1>Settings</h1><div className="two sect"><section className="stack"><h2 style={{ fontSize: 26 }}>Your agency</h2><p>Clients see this name and phone number.</p><Form action={saveAgency} button="Save" className="stack"><div><label htmlFor="name">Agency name</label><input id="name" name="name" defaultValue={u.agency} required /></div><div><label htmlFor="phone">Phone</label><input id="phone" name="phone" type="tel" defaultValue={u.phone} /></div></Form></section>
    <section className="stack"><h2 style={{ fontSize: 26 }}>Team</h2><ul className="facts">{team.map((x) => <li key={x.email}><strong>{x.name}</strong><span>{x.email}</span></li>)}</ul><p>Create a code for a teammate to use on the sign-up page. It works once, for 7 days.</p><Form action={inviteTeammate} button="Create invite code" className="stack" kind="ghost" /></section></div>
    <section className="sect"><h2 style={{ fontSize: 26 }}>Recent activity</h2><ul className="facts">{log.map((x, i) => <li key={i}><span>{x.who ?? "Client"}: {x.action}{x.first_name && `, ${x.first_name} ${x.last_name}`}</span><span className="note">{when(x.at)}</span></li>)}</ul></section></>;
}
