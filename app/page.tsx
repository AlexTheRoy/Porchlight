import Brand from "@/components/Brand";
import Porch from "@/components/Porch";
import Lookup from "@/components/Lookup";
import Form from "@/components/Form";
import { Sample, Calculator } from "@/components/Extras";
import { COUNTIES, SOURCE_URL } from "@/lib/counties";
import { deadline } from "@/lib/clock";
import { saveLead } from "./actions";
export const dynamic = "force-dynamic"; // the countdown changes daily
const FAQ = [
  ["Will my older clients use it?", "Some will and some will not. They can take breaks, skip questions and ask for a person at any point. Measuring how many finish is the first job of the founding pilot."],
  ["I already have a quoting tool and a CRM. Is this another one?", "No. Those tools need accurate doctors and medications to work well. Porchlight gathers that from the client, and you can export it."],
  ["Does it recommend plans?", "No. It collects information and saves questions for you. Plan comparisons, advice and enrollment stay with a licensed agent."],
  ["What does it cost?", "The county lookup on this page is free. Founding agencies will help set the platform price, based on the number of Medicare clients they serve."],
  ["Does it matter which FMO I work with?", "No. It does not touch your contracts or commissions."],
  ["Who owns the client information?", "Your agency and your clients. You can export it at any time, and it will not be sold."]];
export default function Home() {
  const d = deadline();
  return <>
    <header className="hero"><div className="wrap">
      <nav aria-label="Primary"><Brand /><div><a href="/login">Agency sign in</a><a className="btn sunny" href="#start">Book a call</a></div></nav>
      <div className="two"><div style={{ paddingBottom: 60 }}>
        <h1>197,762 Texans were in Medicare plans that will not be back in 2027.</h1>
        <p className="lead">Porchlight helps your agency find the clients affected, gets them ready before you talk, and keeps their doctors and medications in one place.</p>
        <div className="row"><a className="btn ghost" href="#counties">See your county</a><a href="#start" style={{ color: "var(--on)" }}>Or book a 20-minute call</a></div>
        <p style={{ marginTop: 24, fontSize: 15, color: "var(--on3)" }}>Members counted September 2026. Some may be moved to another plan by their carrier.</p>
      </div><Porch /></div></div></header>
    <section className="clock sun"><div className="wrap row"><strong className="big">{d.big}</strong><p>{d.text}</p></div></section>
    <main>
      <section id="counties" className="band"><div className="wrap"><h2 style={{ maxWidth: "18em" }}>Know what changed in your county before the phone rings.</h2>
        <p style={{ marginTop: 16, maxWidth: "42em" }}>244 of Texas's 254 counties lost at least one general Medicare Advantage plan for 2027. Look up any of them.</p>
        <Lookup counties={COUNTIES} />
        <p className="note" style={{ marginTop: 32, maxWidth: "70em" }}>Source: CMS 2026 and 2027 plan landscape files and September 2026 enrollment, as <a href={SOURCE_URL}>compiled by Medicare On Main</a>. Special needs plans are not included. Many counts are minimums because CMS hides groups of ten or fewer. Plans are matched by plan ID, so a member whose carrier moved them to a replacement plan may still be counted.</p></div></section>
      <section className="band pale"><div className="wrap"><Sample /></div></section>
      <section className="band"><div className="wrap two list">
        <div><h2>What your clients get</h2><h3>A familiar place with your name on it</h3><p>Your agency's name, your phone number and a link that comes from you.</p><h3>Large type and plain words</h3><p>One question at a time, with room to say "I'm not sure."</p><h3>English and Spanish</h3><p>Every step of the check-in works in both.</p><h3>A person when they want one</h3><p>One tap asks your team to call.</p></div>
        <div><h2>What your team gets</h2><h3>A list of who needs you first</h3><p>Clients in a departing plan rise to the top, then those who asked for a call or have a change at home.</p><h3>A prep sheet before every meeting</h3><p>Medications with strengths, doctors with locations, pharmacy, and what the client is worried about.</p><h3>Permission on record</h3><p>Clients choose what they want to talk about and sign, with the date and time saved.</p><h3>Your records, yours to keep</h3><p>Export everything to a spreadsheet at any time.</p></div></div></section>
      <section className="band deep"><div className="wrap"><Calculator /></div></section>
      <section className="band pale"><div className="wrap two"><div><h2>Built in Texas, for Texas agencies</h2><p style={{ marginTop: 18 }}>Cross a county line in Texas and a client's plan choices can change. Your clients count on you to know the difference.</p><p style={{ marginTop: 14 }}>Porchlight comes from InsureTech.dev, the parent company of InsurePages, which builds websites for independent agencies.</p>
        <p className="panel" style={{ marginTop: 26 }}><strong>We are choosing five founding agencies.</strong> Their feedback shapes the product, and their results will appear here when there are real ones to share.</p></div>
        <div><h2 style={{ marginBottom: 10 }}>Questions agencies ask</h2>{FAQ.map(([a, b]) => <details key={a}><summary>{a}</summary><p>{b}</p></details>)}</div></div></section>
      <section id="start" className="band sun"><div className="wrap two mid"><div><h2 style={{ fontSize: "clamp(36px,4.6vw,56px)" }}>Leave the light on for your clients.</h2><p style={{ marginTop: 18, fontSize: 20 }}>Tell us which counties you serve. We will walk through what changed there and whether a founding spot fits.</p></div>
        <div className="panel"><Form action={saveLead} button="Ask for a 20-minute call" className="fields once">
          <div><label htmlFor="l-name">Your name</label><input id="l-name" name="name" autoComplete="name" required maxLength={120} /></div>
          <div><label htmlFor="l-agency">Agency</label><input id="l-agency" name="agency" autoComplete="organization" required maxLength={120} /></div>
          <div><label htmlFor="l-email">Work email</label><input id="l-email" name="email" type="email" autoComplete="email" required maxLength={200} /></div>
          <div><label htmlFor="l-counties">Counties you serve</label><input id="l-counties" name="counties" maxLength={400} /></div>
          <div className="hide" aria-hidden="true"><label htmlFor="l-web">Website</label><input id="l-web" name="website" tabIndex={-1} autoComplete="off" /></div></Form></div></div></section>
    </main>
    <footer className="foot"><div className="wrap"><strong style={{ color: "var(--on)", fontSize: 19 }}>Porchlight, by InsureTech.dev</strong><p style={{ marginTop: 8, maxWidth: "62em" }}>A technology platform in testing for licensed insurance agencies, not an insurance producer. It is not affiliated with or endorsed by Medicare or any government agency.</p></div></footer>
  </>;
}
