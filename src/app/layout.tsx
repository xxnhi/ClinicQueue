import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { LangProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { Lines } from "@/components/Decor";
import "./globals.css";

// Mona Sans là variable font (wght 200–900), có subset tiếng Việt
const font = Mona_Sans({
  subsets: ["latin", "vietnamese"],
  style: ["normal", "italic"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Lượt khám của tôi — Phòng khám An Bình",
  description: "Xem lượt chờ khám và thời gian chờ ước tính.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={font.variable} data-theme="dark" suppressHydrationWarning>
      <body>
        <Lines />
        <ThemeProvider>
          <LangProvider>{children}</LangProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
