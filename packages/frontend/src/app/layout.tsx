import type { Metadata } from "next";
import "./globals.css";
import { Web3Providers } from "@/context/RegistryContext";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "CertiChain — Verifiable Credentials Registry",
  description:
    "Full-stack decentralized academic and professional credential verification registry on Ethereum Sepolia and IPFS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <Web3Providers>
          <Navbar />
          {children}
        </Web3Providers>
      </body>
    </html>
  );
}
