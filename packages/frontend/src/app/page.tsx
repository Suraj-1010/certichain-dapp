"use client";

import React, { useState } from "react";
import { useReadContract } from "wagmi";
import { sepolia } from "wagmi/chains";
import { AlertTriangle } from "lucide-react";
import { CREDENTIAL_REGISTRY_ABI, ZERO_ADDRESS } from "@/config/contract";
import { useRegistrySettings } from "@/context/RegistryContext";
import { VerifyPanel } from "@/components/VerifyPanel";
import { PortfolioPanel } from "@/components/PortfolioPanel";
import { IssuePanel } from "@/components/IssuePanel";
import { GovernancePanel } from "@/components/GovernancePanel";
import { EventAuditFeed } from "@/components/EventAuditFeed";

type TabId = "verify" | "portfolio" | "issue" | "governance" | "events";

const TABS: { id: TabId; label: string }[] = [
  { id: "verify", label: "Verify Credential" },
  { id: "portfolio", label: "Holder Portfolio" },
  { id: "issue", label: "Issuer Portal" },
  { id: "governance", label: "Governance & Issuers" },
  { id: "events", label: "Live Event Log" },
];

export default function HomePage() {
  const {
    targetChainId,
    contractAddress,
    hasDeployedBytecode,
    isCheckingBytecode,
  } = useRegistrySettings();

  const [activeTab, setActiveTab] = useState<TabId>("verify");
  const [inspectHash, setInspectHash] = useState<string | undefined>(undefined);

  const { data: totalCredentials, refetch: refetchTotalCreds } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "totalCredentials",
    chainId: targetChainId,
    query: { enabled: hasDeployedBytecode },
  });

  const { data: totalIssuers, refetch: refetchTotalIssuers } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "totalIssuers",
    chainId: targetChainId,
    query: { enabled: hasDeployedBytecode },
  });

  const { data: isPaused } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "paused",
    chainId: targetChainId,
    query: { enabled: hasDeployedBytecode },
  });

  const refreshMetrics = () => {
    void refetchTotalCreds();
    void refetchTotalIssuers();
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header & Live On-Chain Telemetry */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Tamper-Evident Credential Registry
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-slate-600 sm:text-sm">
            Verify academic diplomas and professional licenses instantly using on-chain Keccak-256
            document digests and off-chain IPFS metadata.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Anchored Credentials</p>
            <p className="mt-0.5 font-mono text-base font-bold text-slate-900">
              {hasDeployedBytecode && totalCredentials !== undefined
                ? totalCredentials.toString()
                : "—"}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Active Issuers</p>
            <p className="mt-0.5 font-mono text-base font-bold text-slate-900">
              {hasDeployedBytecode && totalIssuers !== undefined ? totalIssuers.toString() : "—"}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Protocol State</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-900">
              {!hasDeployedBytecode
                ? "Unconfigured"
                : isPaused
                  ? "Paused"
                  : "Operational"}
            </p>
          </div>
        </div>
      </section>

      {/* Actionable Setup Notice when Contract is Not Yet Deployed on Selected Chain */}
      {!isCheckingBytecode && !hasDeployedBytecode && (
        <div
          role="region"
          aria-label="Contract setup instructions"
          className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">
              No <code className="font-mono">CredentialRegistry</code> bytecode detected at{" "}
              <code className="font-mono">
                {contractAddress === ZERO_ADDRESS ? "0x0000...0000" : contractAddress}
              </code>{" "}
              on {targetChainId === sepolia.id ? "Sepolia Testnet" : "Localhost 8545"}.
            </p>
            <p className="text-amber-900">
              {targetChainId === sepolia.id
                ? "Deploy to Sepolia with `npm run deploy:sepolia` and click 'Set Contract' in the top bar (or set NEXT_PUBLIC_SEPOLIA_CONTRACT_ADDRESS)."
                : "Start Hardhat locally (`npm run chain`) and run `npm --prefix packages/contracts run seed:local` to deploy and populate demo credentials."}
            </p>
          </div>
        </div>
      )}

      {/* Accessible WAI-ARIA Tab Navigation */}
      <div
        role="tablist"
        aria-label="CertiChain application sections"
        className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold transition ${
                selected
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        {activeTab === "verify" && <VerifyPanel initialHash={inspectHash} />}
        {activeTab === "portfolio" && (
          <PortfolioPanel
            onInspectHash={(hash) => {
              setInspectHash(hash);
              setActiveTab("verify");
            }}
          />
        )}
        {activeTab === "issue" && <IssuePanel onSuccess={refreshMetrics} />}
        {activeTab === "governance" && <GovernancePanel onStateChanged={refreshMetrics} />}
        {activeTab === "events" && <EventAuditFeed />}
      </div>
    </main>
  );
}
