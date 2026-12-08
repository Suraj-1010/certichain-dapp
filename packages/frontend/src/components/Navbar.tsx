"use client";

import React, { useState } from "react";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useReadContract,
  useSwitchChain,
} from "wagmi";
import { hardhat, sepolia } from "wagmi/chains";
import { isAddress, keccak256, toBytes } from "viem";
import {
  ExternalLink,
  LogOut,
  Settings,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { CREDENTIAL_REGISTRY_ABI, ZERO_ADDRESS, getExplorerUrl } from "@/config/contract";
import { useRegistrySettings } from "@/context/RegistryContext";
import { shortenHex } from "@/lib/hash";

const ADMIN_ROLE = "0x0000000000000000000000000000000000000000000000000000000000000000" as const;
const ISSUER_ROLE = keccak256(toBytes("ISSUER_ROLE"));

export function Navbar() {
  const { address, isConnected, chainId: walletChainId } = useAccount();
  const { connectors, connect, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  const {
    targetChainId,
    setTargetChainId,
    contractAddress,
    setCustomContractAddress,
    hasDeployedBytecode,
  } = useRegistrySettings();

  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [addressDraft, setAddressDraft] = useState("");

  const { data: isAdmin } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "hasRole",
    args: address ? [ADMIN_ROLE, address] : undefined,
    chainId: targetChainId,
    query: { enabled: Boolean(address && hasDeployedBytecode) },
  });

  const { data: isIssuer } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "hasRole",
    args: address ? [ISSUER_ROLE, address] : undefined,
    chainId: targetChainId,
    query: { enabled: Boolean(address && hasDeployedBytecode) },
  });

  const handleChainSelect = (nextChainId: number) => {
    setTargetChainId(nextChainId);
    if (isConnected && walletChainId !== nextChainId && switchChain) {
      switchChain({ chainId: nextChainId });
    }
  };

  const openConfig = () => {
    setAddressDraft(contractAddress === ZERO_ADDRESS ? "" : contractAddress);
    setIsConfigOpen(true);
  };

  const saveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (addressDraft.trim() && !isAddress(addressDraft.trim())) {
      return;
    }
    setCustomContractAddress(targetChainId, addressDraft);
    setIsConfigOpen(false);
  };

  const explorerContractUrl =
    contractAddress !== ZERO_ADDRESS
      ? getExplorerUrl(targetChainId, contractAddress, "address")
      : null;

  return (
    <header className="border-b border-slate-800 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-500/15 text-sky-400">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">CertiChain</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-sky-300">
                v1.0
              </span>
            </div>
            <p className="text-xs text-slate-400">Verifiable Credentials Registry</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Network Selector */}
          <label htmlFor="chain-selector" className="sr-only">
            Select Blockchain Network
          </label>
          <select
            id="chain-selector"
            value={targetChainId}
            onChange={(e) => handleChainSelect(Number(e.target.value))}
            className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value={sepolia.id}>Sepolia Testnet (11155111)</option>
            <option value={hardhat.id}>Localhost Hardhat (31337)</option>
          </select>

          {/* Contract Config Button */}
          <button
            type="button"
            onClick={openConfig}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                hasDeployedBytecode ? "bg-emerald-400" : "bg-amber-400"
              }`}
              aria-hidden="true"
            />
            <span className="font-mono">
              {contractAddress === ZERO_ADDRESS
                ? "Set Contract"
                : shortenHex(contractAddress, 6, 4)}
            </span>
            <Settings className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </button>

          {/* Wallet Connection Controls */}
          {!isConnected ? (
            <button
              type="button"
              disabled={isConnecting || connectors.length === 0}
              onClick={() => connectors[0] && connect({ connector: connectors[0] })}
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
            >
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              {isConnecting ? "Connecting..." : "Connect Wallet"}
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-md border border-slate-700 bg-slate-800 py-1 pl-2.5 pr-1.5">
              {Boolean(isAdmin) && (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  ADMIN
                </span>
              )}
              {Boolean(isIssuer) && (
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  ISSUER
                </span>
              )}
              <span className="font-mono text-xs text-slate-200">
                {address ? shortenHex(address, 6, 4) : ""}
              </span>
              {walletChainId !== targetChainId && switchChain && (
                <button
                  type="button"
                  onClick={() => switchChain({ chainId: targetChainId })}
                  className="rounded bg-amber-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-amber-500"
                >
                  Switch Network
                </button>
              )}
              <button
                type="button"
                onClick={() => disconnect()}
                aria-label="Disconnect wallet"
                title="Disconnect wallet"
                className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Contract Configuration Modal */}
      {isConfigOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contract-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <form
            onSubmit={saveConfig}
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 text-slate-900 shadow-lg"
          >
            <h2 id="contract-modal-title" className="text-base font-semibold">
              Registry Contract Endpoint
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Configure the deployed <code className="font-mono">CredentialRegistry</code> address
              for {targetChainId === sepolia.id ? "Sepolia Testnet" : "Localhost 8545"}.
            </p>
            <label htmlFor="contract-addr-input" className="mt-4 block text-xs font-medium text-slate-700">
              Contract Address (0x...)
            </label>
            <input
              id="contract-addr-input"
              type="text"
              value={addressDraft}
              onChange={(e) => setAddressDraft(e.target.value)}
              placeholder="0x5FbDB2315678afecb367f032d93F642f64180aa3"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            {explorerContractUrl && (
              <a
                href={explorerContractUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
              >
                Inspect on Sepolia Etherscan <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsConfigOpen(false)}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Save Address
              </button>
            </div>
          </form>
        </div>
      )}
    </header>
  );
}
