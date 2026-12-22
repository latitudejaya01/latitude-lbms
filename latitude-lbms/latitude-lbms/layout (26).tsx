import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Latitude Business Management System",
  description: "Sistem manajemen bisnis konveksi Latitude Project",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
