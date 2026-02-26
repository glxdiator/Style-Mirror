import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Style Mirror — Write Like You",
  description: "Analyze your writing style and generate new text in your voice.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
