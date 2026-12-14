import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BCI Lab",
  description:
    "A student brain–computer interface project: build log, results and lab tools.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
