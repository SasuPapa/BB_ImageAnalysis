import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Batting Analyzer",
  description: "AIが野球のバッティング動画を解析し、良い点と改善点を示すアプリ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        {children}
      </body>
    </html>
  );
}
