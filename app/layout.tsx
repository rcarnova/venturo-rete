import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rete Venturo",
  description: "Mappa stellare dei contatti che alimentano la rete di Venturo.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className="min-h-screen bg-venturo-night text-venturo-star">{children}</body>
    </html>
  );
}
