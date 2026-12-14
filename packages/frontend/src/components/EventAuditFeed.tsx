"use client";

import React, { useCallback, useEffect, useState } from "react";
import { usePublicClient, useWatchContractEvent } from "wagmi";
import { parseAbiItem } from "viem";
import { Activity, ExternalLink, RefreshCw } from "lucide-react";
import { CREDENTIAL_REGISTRY_ABI, getExplorerUrl } from "@/config/contract";
import { useRegistrySettings } from "@/context/RegistryContext";
import { shortenHex } from "@/lib/hash";

interface IndexedAuditEvent {"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePublicClient, useWatchContractEvent } from "wagmi";
import { parseAbiItem } from "viem";
import { Activity, ExternalLink, RefreshCw } from "lucide-react";
import { CREDENTIAL_REGISTRY_ABI, getExplorerUrl } from "@/config/contract";
import { useRegistrySettings } from "@/context/RegistryContext";
import { shortenHex } from "@/lib/hash";

interface IndexedAuditEvent {
  uid: string;
  eventName: string;
  summary: string;
  blockNumber: bigint;
  logIndex: number;
  txHash: string;
  badgeTone: "emerald" | "rose" | "sky" | "amber";
}

export function EventAuditFeed() {
  const { targetChainId, contractAddress, hasDeployedBytecode } = useRegistrySettings();
  const publicClient = usePublicClient({ chainId: targetChainId });

  const [events, setEvents] = useState<IndexedAuditEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Only the most recent request may update the screen.
  const latestRequest = useRef(0);

  const fetchHistoricalEvents = useCallback(async () => {
    const request = ++latestRequest.current;
    if (!publicClient || !hasDeployedBytecode) {
      setEvents([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const latestBlock = await publicClient.getBlockNumber();
      // Query last 9,500 blocks on public testnets to respect RPC getLogs block-range limits
      const fromBlock = latestBlock > 9500n ? latestBlock - 9500n : 0n;

      const [issuedLogs, revokedLogs, approvedLogs, reqLogs, deactLogs] = await Promise.all([
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event CredentialIssued(uint256 indexed credentialId, bytes32 indexed documentHash, address indexed issuer, address recipient, string credentialTitle, string ipfsCid, uint64 expiresAt)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event CredentialRevoked(uint256 indexed credentialId, bytes32 indexed documentHash, address indexed revokedBy, string reason)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event IssuerApproved(address indexed issuer, string name, string websiteUri, address indexed approvedBy)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event IssuerRegistrationRequested(address indexed applicant, string name, string websiteUri)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event IssuerDeactivated(address indexed issuer, address indexed deactivatedBy)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
      ]);

      const base = (log: {
        transactionHash: string | null;
        logIndex: number | null;
        blockNumber: bigint | null;
      }) => ({
        uid: `${log.transactionHash}-${log.logIndex}`,
        blockNumber: log.blockNumber ?? 0n,
        logIndex: log.logIndex ?? 0,
        txHash: log.transactionHash ?? "",
      });

      const combined: IndexedAuditEvent[] = [
        ...issuedLogs.map((log) => ({
          ...base(log),
          eventName: "CredentialIssued",
          summary: `Credential #${log.args.credentialId?.toString()} "${log.args.credentialTitle}" issued to ${shortenHex(log.args.recipient || "")}`,
          badgeTone: "emerald" as const,
        })),
        ...revokedLogs.map((log) => ({
          ...base(log),
          eventName: "CredentialRevoked",
          summary: `Credential #${log.args.credentialId?.toString()} revoked — "${log.args.reason}"`,
          badgeTone: "rose" as const,
        })),
        ...approvedLogs.map((log) => ({
          ...base(log),
          eventName: "IssuerApproved",
          summary: `Approved "${log.args.name}" (${shortenHex(log.args.issuer || "")}) with ISSUER_ROLE`,
          badgeTone: "sky" as const,
        })),
        ...reqLogs.map((log) => ({
          ...base(log),
          eventName: "IssuerRegistrationRequested",
          summary: `"${log.args.name}" (${shortenHex(log.args.applicant || "")}) requested ISSUER_ROLE`,
          badgeTone: "amber" as const,
        })),
        ...deactLogs.map((log) => ({
          ...base(log),
          eventName: "IssuerDeactivated",
          summary: `Deactivated issuer ${shortenHex(log.args.issuer || "")}`,
          badgeTone: "rose" as const,
        })),
      ];

      // Newest first, including events that share a block.
      combined.sort(
        (a, b) => Number(b.blockNumber - a.blockNumber) || b.logIndex - a.logIndex
      );
      if (request === latestRequest.current) {
        setEvents(combined);
        setError(null);
      }
    } catch {
      // Keep the events already on screen if a refresh fails.
      if (request === latestRequest.current) {
        setError("Could not load contract events. Check your network, then refresh.");
      }
    } finally {
      if (request === latestRequest.current) setIsLoading(false);
    }
  }, [publicClient, contractAddress, hasDeployedBytecode]);

  useEffect(() => {
    // A new network or contract starts with an empty feed.
    setEvents([]);
    setError(null);
    void fetchHistoricalEvents();
  }, [fetchHistoricalEvents]);

  // Live subscription to newly mined contract events
  useWatchContractEvent({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    chainId: targetChainId,
    enabled: hasDeployedBytecode,
    onLogs() {
      void fetchHistoricalEvents();
    },
  });

  const toneStyles = {
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
    rose: "bg-rose-50 text-rose-800 border-rose-200",
    sky: "bg-sky-50 text-sky-800 border-sky-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-sky-700" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Live Indexed Contract Event Log
            </h2>
            <p className="text-xs text-slate-500">
              Dynamically indexed via <code className="font-mono">viem.getLogs</code> &amp;{" "}
              <code className="font-mono">watchContractEvent</code>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchHistoricalEvents()}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Refresh Logs
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded border border-rose-200 bg-rose-50 p-2 text-xs text-rose-800">
          {error}
        </p>
      )}

      {events.length === 0 ? (
        !error && (
          <p className="py-10 text-center text-xs text-slate-500">
            {isLoading
              ? "Indexing contract events from RPC..."
              : "No contract events recorded in recent blocks yet."}
          </p>
        )
      ) : (
        <ul role="list" className="divide-y divide-slate-100">
          {events.map((ev) => {
            const txUrl = getExplorerUrl(targetChainId, ev.txHash, "tx");
            return (
              <li
                key={ev.uid}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${toneStyles[ev.badgeTone]}`}
                  >
                    {ev.eventName}
                  </span>
                  <span className="text-slate-800">{ev.summary}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
                  <span>Block #{ev.blockNumber.toString()}</span>
                  {txUrl ? (
                    <a
                      href={txUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                    >
                      {shortenHex(ev.txHash, 6, 4)} <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span>{shortenHex(ev.txHash, 6, 4)}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

  uid: string;
  eventName: string;
  summary: string;
  blockNumber: bigint;
  txHash: string;
  badgeTone: "emerald" | "rose" | "sky" | "amber";
}

export function EventAuditFeed() {
  const { targetChainId, contractAddress, hasDeployedBytecode } = useRegistrySettings();
  const publicClient = usePublicClient({ chainId: targetChainId });

  const [events, setEvents] = useState<IndexedAuditEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchHistoricalEvents = useCallback(async () => {
    if (!publicClient || !hasDeployedBytecode) {
      setEvents([]);
      return;
    }

    setIsLoading(true);
    try {
      const latestBlock = await publicClient.getBlockNumber();
      // Query last 9,500 blocks on public testnets to respect RPC getLogs block-range limits
      const fromBlock = latestBlock > 9500n ? latestBlock - 9500n : 0n;

      const [issuedLogs, revokedLogs, approvedLogs, reqLogs, deactLogs] = await Promise.all([
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event CredentialIssued(uint256 indexed credentialId, bytes32 indexed documentHash, address indexed issuer, address recipient, string credentialTitle, string ipfsCid, uint64 expiresAt)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event CredentialRevoked(uint256 indexed credentialId, bytes32 indexed documentHash, address indexed revokedBy, string reason)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event IssuerApproved(address indexed issuer, string name, string websiteUri, address indexed approvedBy)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event IssuerRegistrationRequested(address indexed applicant, string name, string websiteUri)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
        publicClient.getLogs({
          address: contractAddress,
          event: parseAbiItem(
            "event IssuerDeactivated(address indexed issuer, address indexed deactivatedBy)"
          ),
          fromBlock,
          toBlock: "latest",
        }),
      ]);

      const combined: IndexedAuditEvent[] = [
        ...issuedLogs.map((log) => ({
          uid: `${log.transactionHash}-${log.logIndex}`,
          eventName: "CredentialIssued",
          summary: `Credential #${log.args.credentialId?.toString()} "${log.args.credentialTitle}" issued to ${shortenHex(log.args.recipient || "")}`,
          blockNumber: log.blockNumber ?? 0n,
          txHash: log.transactionHash ?? "",
          badgeTone: "emerald" as const,
        })),
        ...revokedLogs.map((log) => ({
          uid: `${log.transactionHash}-${log.logIndex}`,
          eventName: "CredentialRevoked",
          summary: `Credential #${log.args.credentialId?.toString()} revoked — "${log.args.reason}"`,
          blockNumber: log.blockNumber ?? 0n,
          txHash: log.transactionHash ?? "",
          badgeTone: "rose" as const,
        })),
        ...approvedLogs.map((log) => ({
          uid: `${log.transactionHash}-${log.logIndex}`,
          eventName: "IssuerApproved",
          summary: `Approved "${log.args.name}" (${shortenHex(log.args.issuer || "")}) with ISSUER_ROLE`,
          blockNumber: log.blockNumber ?? 0n,
          txHash: log.transactionHash ?? "",
          badgeTone: "sky" as const,
        })),
        ...reqLogs.map((log) => ({
          uid: `${log.transactionHash}-${log.logIndex}`,
          eventName: "IssuerRegistrationRequested",
          summary: `"${log.args.name}" (${shortenHex(log.args.applicant || "")}) requested ISSUER_ROLE`,
          blockNumber: log.blockNumber ?? 0n,
          txHash: log.transactionHash ?? "",
          badgeTone: "amber" as const,
        })),
        ...deactLogs.map((log) => ({
          uid: `${log.transactionHash}-${log.logIndex}`,
          eventName: "IssuerDeactivated",
          summary: `Deactivated issuer ${shortenHex(log.args.issuer || "")}`,
          blockNumber: log.blockNumber ?? 0n,
          txHash: log.transactionHash ?? "",
          badgeTone: "rose" as const,
        })),
      ];

      combined.sort((a, b) => Number(b.blockNumber - a.blockNumber));
      setEvents(combined);
    } catch {
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, [publicClient, contractAddress, hasDeployedBytecode]);

  useEffect(() => {
    void fetchHistoricalEvents();
  }, [fetchHistoricalEvents]);

  // Live subscription to newly mined contract events
  useWatchContractEvent({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    chainId: targetChainId,
    enabled: hasDeployedBytecode,
    onLogs() {
      void fetchHistoricalEvents();
    },
  });

  const toneStyles = {
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
    rose: "bg-rose-50 text-rose-800 border-rose-200",
    sky: "bg-sky-50 text-sky-800 border-sky-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-sky-700" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Live Indexed Contract Event Log
            </h2>
            <p className="text-xs text-slate-500">
              Dynamically indexed via <code className="font-mono">viem.getLogs</code> &amp;{" "}
              <code className="font-mono">watchContractEvent</code>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchHistoricalEvents()}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Refresh Logs
        </button>
      </div>

      {events.length === 0 ? (
        <p className="py-10 text-center text-xs text-slate-500">
          {isLoading
            ? "Indexing contract events from RPC..."
            : "No contract events recorded in recent blocks yet."}
        </p>
      ) : (
        <ul role="list" className="divide-y divide-slate-100">
          {events.map((ev) => {
            const txUrl = getExplorerUrl(targetChainId, ev.txHash, "tx");
            return (
              <li
                key={ev.uid}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${toneStyles[ev.badgeTone]}`}
                  >
                    {ev.eventName}
                  </span>
                  <span className="text-slate-800">{ev.summary}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
                  <span>Block #{ev.blockNumber.toString()}</span>
                  {txUrl ? (
                    <a
                      href={txUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                    >
                      {shortenHex(ev.txHash, 6, 4)} <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span>{shortenHex(ev.txHash, 6, 4)}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
