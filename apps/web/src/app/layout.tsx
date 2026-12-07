import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Veyra — 3D Strategy Tabletop',
  description: 'Original 3D strategy board game powered by Agentic AI.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="m-0 bg-[#05070c] p-0 antialiased">{children}</body>
    </html>
  );
}
