"use client";

import React, { useEffect, useState } from "react";
import { useAccount, usePublicClient } from "wagmi";
import { isAddress } from "viem";
import { Award, Copy, Search } from "lucide-react";
import { CREDENTIAL_REGISTRY_ABI } from "@/config/contract";
import { useRegistrySettings } from "@/context/RegistryContext";
import { shortenHex } from "@/lib/hash";
import { StatusBadge } from "./StatusBadge";

interface PortfolioItem {
  id: bigint;
  status: string;
  credentialTitle: string;
  documentHash: `0x${string}`;
  ipfsCid: string;
  issuerAddress: `0x${string}`;
  issuerName: string;
  issuedAt: bigint;
}

export function PortfolioPanel({
  onInspectHash,
}: {
  onInspectHash: (hash: string) => void;
}) {
  const { address } = useAccount();
  const { targetChainId, contractAddress, hasDeployedBytecode } = useRegistrySettings();
  const publicClient = usePublicClient({ chainId: targetChainId });

  const [lookupWallet, setLookupWallet] = useState(address || "");
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  useEffect(() => {
    if (address && !lookupWallet) {
      setLookupWallet(address);
    }
  }, [address, lookupWallet]);

  useEffect(() => {
    if (lookupWallet && isAddress(lookupWallet) && hasDeployedBytecode) {
      void fetchPortfolio(lookupWallet as `0x${string}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookupWallet, targetChainId, contractAddress, hasDeployedBytecode]);

  async function fetchPortfolio(holder: `0x${string}`) {
    if (!publicClient || !hasDeployedBytecode) return;
    setIsLoading(true);
    try {
      const ids = (await publicClient.readContract({
        address: contractAddress,
        abi: CREDENTIAL_REGISTRY_ABI,
        functionName: "getRecipientCredentialIds",
        args: [holder],
      })) as readonly bigint[];

      const resolved = await Promise.all(
        ids.map(async (id) => {
          const res = await publicClient.readContract({
            address: contractAddress,
            abi: CREDENTIAL_REGISTRY_ABI,
            functionName: "verifyById",
            args: [id],
          });
          return {
            id,
            status: res[2],
            credentialTitle: res[3].credentialTitle,
            documentHash: res[3].documentHash,
            ipfsCid: res[3].ipfsCid,
            issuerAddress: res[3].issuer,
            issuerName: res[4].name || "Authorized Institution",
            issuedAt: res[3].issuedAt,
          } satisfies PortfolioItem;
        })
      );
      setItems(resolved.reverse());
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }

  const copyDigest = async (hash: string) => {
    await navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 1800);
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (isAddress(lookupWallet.trim())) {
            void fetchPortfolio(lookupWallet.trim() as `0x${string}`);
          }
        }}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <div className="min-w-[260px] flex-1">
          <label htmlFor="holder-wallet-input" className="block text-xs font-medium text-slate-700">
            Holder Wallet Address
          </label>
          <input
            id="holder-wallet-input"
            type="text"
            value={lookupWallet}
            onChange={(e) => setLookupWallet(e.target.value)}
            placeholder="Connect wallet or paste graduate 0x address..."
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Search className="h-3.5 w-3.5" /> Load Portfolio
        </button>
      </form>

      {isLoading ? (
        <div role="status" aria-busy="true" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 animate-pulse rounded-lg border border-slate-200 bg-white p-5" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white py-12 text-center">
          <Award className="mx-auto h-9 w-9 text-slate-300" aria-hidden="true" />
          <h3 className="mt-2 text-sm font-semibold text-slate-800">
            No Credentials Found for This Wallet
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Connect a graduate wallet or inspect a demo recipient address after issuing credentials.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id.toString()}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                    Credential #{item.id.toString()}
                  </span>
                  <StatusBadge status={item.status} />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">{item.credentialTitle}</h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Issued by <strong className="text-slate-800">{item.issuerName}</strong> (
                  <code className="font-mono">{shortenHex(item.issuerAddress)}</code>)
                </p>
                <p className="mt-2 font-mono text-[11px] text-slate-500">
                  IPFS CID: {shortenHex(item.ipfsCid, 12, 8)}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => void copyDigest(item.documentHash)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedHash === item.documentHash ? "Copied Hash!" : "Copy Proof Hash"}
                </button>
                <button
                  type="button"
                  onClick={() => onInspectHash(item.documentHash)}
                  className="rounded-md bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                >
                  Open Full Verification →
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
