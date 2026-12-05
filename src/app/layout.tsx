import type { Metadata } from "next";
import "./globals.css";
import SoundEffects from "@/components/ui/sound-effects";

export const metadata: Metadata = {
  title: "Exam System",
  description: "Aplikasi ujian kompetensi dan kepribadian.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}<SoundEffects /></body>
    </html>
  );
}
