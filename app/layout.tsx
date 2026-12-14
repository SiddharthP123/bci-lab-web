import type { Metadata } from "next";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "BCI Lab",
  description:
    "A student brain–computer interface project: build log, results and lab tools.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Render every page per request, so each one gets a fresh CSP nonce from
  // proxy.ts. A prebuilt static page would carry no nonce and be blocked.
  await connection();

  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
