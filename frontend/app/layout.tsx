import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hobby Hive - Your AI Hobby Starter Kit Builder",
  description:
    "Tell us what hobby you want to try. We'll build your complete beginner starter kit with real products, prices, and local spots in Malaysia.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-background font-sans text-stone-900 antialiased">
        {children}
      </body>
    </html>
  );
}
