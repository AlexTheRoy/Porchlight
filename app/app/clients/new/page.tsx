import Form from "@/components/Form";
import { COUNTY_NAMES } from "@/lib/counties";
import { addClient } from "../../../actions";
export const metadata = { title: "Add a client" };
export default function Page() {
  return <div style={{ maxWidth: 720 }}><h1 style={{ marginBottom: 24 }}>Add a client</h1><Form action={addClient} button="Add client">
    <div><label htmlFor="first">First name</label><input id="first" name="first" required maxLength={60} /></div><div><label htmlFor="last">Last name</label><input id="last" name="last" required maxLength={60} /></div>
    <div><label htmlFor="year">Birth year</label><input id="year" name="year" inputMode="numeric" pattern="[0-9]{4}" required aria-describedby="y-note" /><p id="y-note" className="note">They enter this to open their check-in.</p></div>
    <div><label htmlFor="county">County</label><select id="county" name="county" required defaultValue=""><option value="" disabled>Choose a county</option>{COUNTY_NAMES.map((c) => <option key={c}>{c}</option>)}</select></div>
    <div><label htmlFor="lang">Language</label><select id="lang" name="lang"><option value="en">English</option><option value="es">Spanish</option></select></div><div><label htmlFor="plan">Their plan for 2027</label><select id="plan" name="plan"><option value="unknown">Not sure yet</option><option value="ending">Ending or leaving their county</option><option value="staying">Still offered</option></select></div>
    <div><label htmlFor="phone">Phone, optional</label><input id="phone" name="phone" type="tel" maxLength={40} /></div><div><label htmlFor="email">Email, optional</label><input id="email" name="email" type="email" maxLength={200} /></div></Form></div>;
}
