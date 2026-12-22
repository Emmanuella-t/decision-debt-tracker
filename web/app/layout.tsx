import type { Metadata, Viewport } from "next";
import { Castoro, Host_Grotesk, JetBrains_Mono } from "next/font/google";
import { AppShell } from "../components/shell/AppShell";
import "./globals.css";

// Body and UI: Host Grotesk (variable 300-800; we use 400-600, tabular figures by default).
const body = Host_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

// Headlines and decision titles: Castoro at its one regular weight.
const display = Castoro({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Decision Debt Tracker",
  description:
    "See which unmade decisions deserve your attention first. Everything stays in your browser.",
};

export const viewport: Viewport = {
  themeColor: "#1b2238",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${body.variable} ${display.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Marks a browser with no saved decisions, so the first visit can paint before the app loads. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var f=1;["ddt.decisions.v3","ddt.decisions.v2","ddt.decisions.v1"].forEach(function(k){var v=localStorage.getItem(k);if(v&&v.indexOf('"id"')>-1)f=0});if(f)document.documentElement.setAttribute("data-fresh","")}catch(e){}`,
          }}
        />
      </head>
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
