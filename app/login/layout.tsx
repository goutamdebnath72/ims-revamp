// app/login/layout.tsx
//
// Gives the sign-in page its tab title "Sign in · IMS" (the root layout's template adds "· IMS", the same as ESS shows "Sign in · ESS").
// The page itself is a client component, which cannot export a title, so the title lives here. The page is not touched.

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
