import type { Metadata } from "next";
import { cookies } from "next/headers";
import ThemeSwitch from "@/components/ThemeSwitch";
import { currentUser } from "@/lib/auth";
import { asTheme, THEME_COOKIE } from "@/lib/theme";
import "@fontsource-variable/figtree";
import "@fontsource/gabarito/700.css";
import "./globals.css";
const theme = async () => asTheme((await cookies()).get(THEME_COOKIE)?.value);
export async function generateMetadata(): Promise<Metadata> {
  return { icons: { icon: { url: `/icon-${await theme()}.svg`, type: "image/svg+xml" } }, title: { default: "Porchlight for Texas Medicare agencies", template: "%s | Porchlight" }, description: "Help Texas Medicare clients get ready before you talk. Look up 2027 plan changes in all 254 counties." };
}
export default async function Layout({ children }: { children: React.ReactNode }) {
  const t = await theme();
  // A database hiccup should hide the switch, not the public page.
  const owner = await currentUser().then((u) => !!u?.isOwner, () => false);
  return <html lang="en" data-theme={t}><body>{owner && <ThemeSwitch start={t} />}{children}</body></html>;
}
