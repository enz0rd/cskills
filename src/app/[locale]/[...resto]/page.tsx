import { notFound } from "next/navigation";

// Any other path under /pt or /en: the localized 404 (not-found.tsx).
export default function Resto() {
  notFound();
}
