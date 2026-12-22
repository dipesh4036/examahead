import type { Metadata } from "next";
import { Inter, Noto_Sans_Gujarati } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansGujarati = Noto_Sans_Gujarati({
  subsets: ["gujarati", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-gujarati",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ExamAhead",
    template: "%s | ExamAhead",
  },
  description: "Gujarat Government Exam Companion.",
  applicationName: "ExamAhead",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ExamAhead",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSansGujarati.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
