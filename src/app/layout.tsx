import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "ExamAhead",
    template: "%s | ExamAhead",
  },
  description: "Gujarat Government Exam Companion.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
