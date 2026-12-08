"use client";

import React from "react";
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, X } from "lucide-react";
import { getExplorerUrl } from "@/config/contract";
import { shortenHex } from "@/lib/hash";

interface TransactionBannerProps {
  chainId: number;
  isSigning: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  txHash?: `0x${string}`;
  blockNumber?: bigint;
  error?: Error | null;
  onDismiss?: () => void;
}

export function TransactionBanner({
  chainId,
  isSigning,
  isConfirming,
  isConfirmed,
  txHash,
  blockNumber,
  error,
  onDismiss,
}: TransactionBannerProps) {
  if (!isSigning && !isConfirming && !isConfirmed && !error) {
    return null;
  }

  const explorerTxUrl = txHash ? getExplorerUrl(chainId, txHash, "tx") : null;

  if (error) {
    const cleanMsg =
      (error as { shortMessage?: string }).shortMessage ||
      error.message ||
      "Transaction failed or was rejected.";
    return (
      <div
        role="alert"
        className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">Transaction Error</p>
            <p className="mt-0.5 text-xs text-rose-800">{cleanMsg}</p>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss transaction alert"
            className="rounded p-1 text-rose-700 hover:bg-rose-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  if (isSigning) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-3 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950"
      >
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-700" aria-hidden="true" />
        <div>
          <p className="font-semibold">Awaiting Wallet Signature</p>
          <p className="text-xs text-sky-800">
            Confirm the transaction prompt in MetaMask or your connected wallet.
          </p>
        </div>
      </div>
    );
  }

  if (isConfirming) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
      >
        <div className="flex items-center gap-3">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">Pending On-Chain Confirmation</p>
            <p className="text-xs text-amber-800">
              Transaction {txHash ? <code className="font-mono">{shortenHex(txHash, 8, 6)}</code> : ""}{" "}
              broadcasted. Waiting for block inclusion...
            </p>
          </div>
        </div>
        {explorerTxUrl && (
          <a
            href={explorerTxUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 underline hover:text-amber-700"
          >
            Etherscan <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"
    >
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
        <div>
          <p className="font-semibold">
            Confirmed on Blockchain {blockNumber ? `(Block #${blockNumber.toString()})` : ""}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-emerald-800">
            {txHash && <span className="font-mono">Tx: {shortenHex(txHash, 10, 8)}</span>}
            {explorerTxUrl && (
              <a
                href={explorerTxUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium underline hover:text-emerald-950"
              >
                View on Sepolia Etherscan <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss confirmation banner"
          className="rounded p-1 text-emerald-700 hover:bg-emerald-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
