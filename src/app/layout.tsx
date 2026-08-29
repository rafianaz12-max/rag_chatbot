import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UOS AI Assistant",
  description:
    "AI-powered assistant for University of Sargodha information.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}