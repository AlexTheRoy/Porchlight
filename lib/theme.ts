export const THEME_COOKIE = "porchlight_theme", DEFAULT_THEME = "green";
export type Theme = "green" | "blue";
export const asTheme = (v?: string): Theme => (v === "blue" || v === "green" ? v : DEFAULT_THEME);
