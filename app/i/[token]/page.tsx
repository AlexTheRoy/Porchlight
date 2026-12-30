import type { Metadata } from "next";
import CheckIn from "./CheckIn";
import Verify from "./Verify";
import { demo } from "@/lib/auth";
import { load, trusted } from "@/lib/checkin";
import { t } from "@/lib/words";
export const metadata: Metadata = { title: "Your check-in", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, i = await load(token);
  const banner = demo() && <p className="demo">{t(i?.lang ?? "en", "demo")}</p>;
  if (!i) return <main className="check">{banner}<div className="panel stack"><p>{t("en", "closed")}</p><p lang="es">{t("es", "closed")}</p></div></main>;
  if (!(await trusted(i))) return <main className="check" lang={i.lang}>{banner}<header><div className="in"><strong>{i.agency}</strong></div></header><Verify token={token} lang={i.lang} agency={i.agency} phone={i.phone} /></main>;
  return <main className="check" lang={i.lang}>{banner}<CheckIn token={token} lang={i.lang} agency={i.agency} phone={i.phone} initial={i.status === "done" ? null : i.state} done={i.status === "done"} /></main>;
}
