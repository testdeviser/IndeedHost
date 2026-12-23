/* How each person likes the admin panel to look. Kept in the browser as two small cookies, so the server already
   knows them when it draws the page (no flash of the other mode). */
export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "ih_theme";
export const SIDE_COOKIE = "ih_side"; // "closed" = the sidebar shows icons only

export const asTheme = (v: string | undefined): Theme => THEMES.find((t) => t === v) ?? "light";

/** Remember a choice for a year (called in the browser). */
export function remember(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/admin; max-age=31536000; samesite=lax`;
}
