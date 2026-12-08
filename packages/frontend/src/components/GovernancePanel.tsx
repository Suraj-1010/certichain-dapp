"use client";

import React, { useEffect, useState } from "react";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { isAddress } from "viem";
import { Building2, Check, PauseCircle, PlayCircle, Shield, XCircle } from "lucide-react";
import { CREDENTIAL_REGISTRY_ABI } from "@/config/contract";
import { useRegistrySettings } from "@/context/RegistryContext";
import { shortenHex } from "@/lib/hash";
import { TransactionBanner } from "./TransactionBanner";

const ADMIN_ROLE = "0x0000000000000000000000000000000000000000000000000000000000000000" as const;

interface DirectoryEntry {
  address: `0x${string}`;
  name: string;
  websiteUri: string;
  active: boolean;
  pendingRequest: boolean;
}

export function GovernancePanel({ onStateChanged }: { onStateChanged?: () => void }) {
  const { address, isConnected } = useAccount();
  const { targetChainId, contractAddress, hasDeployedBytecode } = useRegistrySettings();
  const publicClient = usePublicClient({ chainId: targetChainId });

  const [reqName, setReqName] = useState("");
  const [reqWebsite, setReqWebsite] = useState("");

  const [adminIssuerAddr, setAdminIssuerAddr] = useState("");
  const [adminIssuerName, setAdminIssuerName] = useState("");
  const [adminIssuerSite, setAdminIssuerSite] = useState("");
  const [directory, setDirectory] = useState<DirectoryEntry[]>([]);

  const { data: isAdmin } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "hasRole",
    args: address ? [ADMIN_ROLE, address] : undefined,
    chainId: targetChainId,
    query: { enabled: Boolean(address && hasDeployedBytecode) },
  });

  const { data: isPaused, refetch: refetchPaused } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "paused",
    chainId: targetChainId,
    query: { enabled: hasDeployedBytecode },
  });

  const {
    writeContract,
    data: txHash,
    isPending: isSigning,
    error: writeError,
    reset: resetTx,
  } = useWriteContract();

  const {
    data: receipt,
    isLoading: isConfirming,
    isSuccess: isConfirmed,
  } = useWaitForTransactionReceipt({ hash: txHash, chainId: targetChainId });

  async function loadDirectory() {
    if (!publicClient || !hasDeployedBytecode) return;
    try {
      const addresses = (await publicClient.readContract({
        address: contractAddress,
        abi: CREDENTIAL_REGISTRY_ABI,
        functionName: "getAllIssuerAddresses",
      })) as readonly `0x${string}`[];

      const entries = await Promise.all(
        addresses.map(async (addr) => {
          const info = await publicClient.readContract({
            address: contractAddress,
            abi: CREDENTIAL_REGISTRY_ABI,
            functionName: "getIssuer",
            args: [addr],
          });
          return {
            address: addr,
            name: info.name,
            websiteUri: info.websiteUri,
            active: info.active,
            pendingRequest: info.pendingRequest,
          };
        })
      );
      setDirectory(entries);
    } catch {
      setDirectory([]);
    }
  }

  useEffect(() => {
    void loadDirectory();
    if (isConfirmed) {
      void refetchPaused();
      onStateChanged?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetChainId, contractAddress, hasDeployedBytecode, isConfirmed]);

  return (
    <div className="space-y-6">
      <TransactionBanner
        chainId={targetChainId}
        isSigning={isSigning}
        isConfirming={isConfirming}
        isConfirmed={isConfirmed}
        txHash={txHash}
        blockNumber={receipt?.blockNumber}
        error={writeError}
        onDismiss={resetTx}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Institution Self-Registration */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            writeContract({
              address: contractAddress,
              abi: CREDENTIAL_REGISTRY_ABI,
              functionName: "requestIssuerRegistration",
              args: [reqName.trim(), reqWebsite.trim()],
              chainId: targetChainId,
            });
          }}
          className="space-y-3.5 rounded-lg border border-slate-200 bg-white p-5"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Building2 className="h-4 w-4 text-sky-700" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Apply for Institution ISSUER_ROLE
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Universities and licensing boards submit an on-chain registration request for governance
            verification.
          </p>
          <div>
            <label htmlFor="inst-name" className="block text-xs font-medium text-slate-700">
              Institution Name *
            </label>
            <input
              id="inst-name"
              type="text"
              required
              value={reqName}
              onChange={(e) => setReqName(e.target.value)}
              placeholder="e.g., Seoul Institute of Technology"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="inst-url" className="block text-xs font-medium text-slate-700">
              Official Registrar Domain
            </label>
            <input
              id="inst-url"
              type="url"
              value={reqWebsite}
              onChange={(e) => setReqWebsite(e.target.value)}
              placeholder="https://registrar.sit.edu"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={!isConnected || isSigning || isConfirming}
            className="w-full rounded-md bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            Submit On-Chain Issuer Request
          </button>
        </form>

        {/* Admin Governance Panel */}
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                Registry Admin Controls
              </h2>
            </div>
            {Boolean(isAdmin) && (
              <button
                type="button"
                onClick={() =>
                  writeContract({
                    address: contractAddress,
                    abi: CREDENTIAL_REGISTRY_ABI,
                    functionName: isPaused ? "unpause" : "pause",
                    chainId: targetChainId,
                  })
                }
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {isPaused ? (
                  <>
                    <PlayCircle className="h-3.5 w-3.5 text-emerald-600" /> Unpause Registry
                  </>
                ) : (
                  <>
                    <PauseCircle className="h-3.5 w-3.5 text-amber-600" /> Emergency Pause
                  </>
                )}
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!isAddress(adminIssuerAddr.trim())) return;
              writeContract({
                address: contractAddress,
                abi: CREDENTIAL_REGISTRY_ABI,
                functionName: "approveIssuer",
                args: [
                  adminIssuerAddr.trim() as `0x${string}`,
                  adminIssuerName.trim(),
                  adminIssuerSite.trim(),
                ],
                chainId: targetChainId,
              });
            }}
            className="space-y-3"
          >
            <input
              type="text"
              aria-label="Issuer wallet address to approve"
              required
              value={adminIssuerAddr}
              onChange={(e) => setAdminIssuerAddr(e.target.value)}
              placeholder="Institution Wallet Address (0x...)"
              className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                aria-label="Approved institution name"
                required
                value={adminIssuerName}
                onChange={(e) => setAdminIssuerName(e.target.value)}
                placeholder="Verified Name"
                className="rounded-md border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                aria-label="Approved institution website"
                value={adminIssuerSite}
                onChange={(e) => setAdminIssuerSite(e.target.value)}
                placeholder="https://university.edu"
                className="rounded-md border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={!isAdmin || isSigning || isConfirming}
              className="w-full rounded-md bg-sky-700 py-2 text-xs font-semibold text-white hover:bg-sky-600 disabled:opacity-50"
            >
              {isAdmin ? "Grant ISSUER_ROLE" : "Connect DEFAULT_ADMIN_ROLE Wallet to Approve"}
            </button>
          </form>
        </div>
      </div>

      {/* Registered & Pending Issuers Table */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-900">On-Chain Institution Directory</h3>
        {directory.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">No institutions registered yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-2 font-medium">Institution</th>
                  <th className="pb-2 font-medium">Wallet</th>
                  <th className="pb-2 font-medium">Status</th>
                  {Boolean(isAdmin) && <th className="pb-2 text-right font-medium">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {directory.map((inst) => (
                  <tr key={inst.address}>
                    <td className="py-2.5 font-medium text-slate-900">{inst.name}</td>
                    <td className="py-2.5 font-mono text-slate-600">
                      {shortenHex(inst.address, 8, 6)}
                    </td>
                    <td className="py-2.5">
                      {inst.active ? (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                          Active Issuer
                        </span>
                      ) : inst.pendingRequest ? (
                        <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                          Pending Approval
                        </span>
                      ) : (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                          Deactivated
                        </span>
                      )}
                    </td>
                    {Boolean(isAdmin) && (
                      <td className="py-2.5 text-right">
                        {inst.active ? (
                          <button
                            type="button"
                            onClick={() =>
                              writeContract({
                                address: contractAddress,
                                abi: CREDENTIAL_REGISTRY_ABI,
                                functionName: "deactivateIssuer",
                                args: [inst.address],
                                chainId: targetChainId,
                              })
                            }
                            className="inline-flex items-center gap-1 text-rose-700 hover:underline"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              writeContract({
                                address: contractAddress,
                                abi: CREDENTIAL_REGISTRY_ABI,
                                functionName: "approveIssuer",
                                args: [inst.address, inst.name, inst.websiteUri],
                                chainId: targetChainId,
                              })
                            }
                            className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
