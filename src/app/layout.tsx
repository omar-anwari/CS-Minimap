import type { Metadata } from "next";
import { JetBrains_Mono, Saira_Semi_Condensed } from "next/font/google";
import "./globals.css";

const saira = Saira_Semi_Condensed({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-console",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CS2 radar preview",
  description: "Adjust CS2's radar settings with a live preview and copy the console command.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${saira.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
