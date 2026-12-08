"use client";

import React, { useState } from "react";
import {
  useAccount,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { isAddress, keccak256, toBytes } from "viem";
import { Download, FilePlus2, ShieldAlert } from "lucide-react";
import { CREDENTIAL_REGISTRY_ABI } from "@/config/contract";
import { useRegistrySettings } from "@/context/RegistryContext";
import {
  buildCanonicalCertificateDocument,
  hashFileKeccak256,
  hashTextKeccak256,
} from "@/lib/hash";
import { TransactionBanner } from "./TransactionBanner";

const ISSUER_ROLE = keccak256(toBytes("ISSUER_ROLE"));

export function IssuePanel({ onSuccess }: { onSuccess?: () => void }) {
  const { address, isConnected } = useAccount();
  const { targetChainId, contractAddress, hasDeployedBytecode } = useRegistrySettings();

  const [recipient, setRecipient] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [title, setTitle] = useState("B.Sc. Computer Science (Honors)");
  const [programDetails, setProgramDetails] = useState(
    "Accredited undergraduate program in distributed systems, cryptography, and software engineering."
  );
  const [skillsCsv, setSkillsCsv] = useState("Solidity, Distributed Systems, Cryptography");
  const [expiryDays, setExpiryDays] = useState("0");
  const [documentHash, setDocumentHash] = useState<`0x${string}` | "">("");
  const [generatedCertText, setGeneratedCertText] = useState<string>("");
  const [isPinningIpfs, setIsPinningIpfs] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Revocation form state
  const [revokeId, setRevokeId] = useState("");
  const [revokeReason, setRevokeReason] = useState("");

  const { data: hasIssuerRole } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "hasRole",
    args: address ? [ISSUER_ROLE, address] : undefined,
    chainId: targetChainId,
    query: { enabled: Boolean(address && hasDeployedBytecode) },
  });

  const { data: issuerProfile } = useReadContract({
    address: contractAddress,
    abi: CREDENTIAL_REGISTRY_ABI,
    functionName: "getIssuer",
    args: address ? [address] : undefined,
    chainId: targetChainId,
    query: { enabled: Boolean(address && hasDeployedBytecode) },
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
  } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: targetChainId,
  });

  const handleGenerateCanonicalFile = () => {
    if (!isAddress(recipient.trim())) {
      setLocalError("Enter a valid recipient 0x wallet address before generating the certificate.");
      return;
    }
    setLocalError(null);
    const certContent = buildCanonicalCertificateDocument({
      credentialTitle: title,
      recipientAddress: recipient,
      recipientLabel: recipientName,
      issuerName: issuerProfile?.name || "Authorized Institution",
      programDetails,
      issuedDateIso: new Date().toISOString().slice(0, 10),
    });
    setGeneratedCertText(certContent);
    setDocumentHash(hashTextKeccak256(certContent));
  };

  const handleDownloadGeneratedFile = () => {
    if (!generatedCertText) return;
    const blob = new Blob([generatedCertText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CertiChain-${recipient.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadExistingPdf = async (file: File | undefined) => {
    if (!file) return;
    setGeneratedCertText("");
    const digest = await hashFileKeccak256(file);
    setDocumentHash(digest);
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!isAddress(recipient.trim())) {
      setLocalError("Recipient must be a valid Ethereum wallet address.");
      return;
    }
    if (!documentHash) {
      setLocalError("Attach a PDF/document or click 'Generate Certificate Digest' first.");
      return;
    }

    setIsPinningIpfs(true);
    try {
      const ipfsRes = await fetch("/api/ipfs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credentialTitle: title,
          issuerName: issuerProfile?.name || "Authorized University",
          programDescription: programDetails,
          skills: skillsCsv.split(",").map((s) => s.trim()),
          documentHash,
        }),
      });
      const ipfsData = await ipfsRes.json();
      if (!ipfsRes.ok) {
        throw new Error(ipfsData.error || "IPFS upload failed");
      }

      const days = Number(expiryDays || 0);
      const expiresAt =
        days > 0 ? BigInt(Math.floor(Date.now() / 1000) + days * 86400) : 0n;

      writeContract(
        {
          address: contractAddress,
          abi: CREDENTIAL_REGISTRY_ABI,
          functionName: "issueCredential",
          args: [
            recipient.trim() as `0x${string}`,
            documentHash,
            ipfsData.cid,
            title.trim(),
            expiresAt,
          ],
          chainId: targetChainId,
        },
        { onSuccess: () => onSuccess?.() }
      );
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : "Failed to prepare issuance.");
    } finally {
      setIsPinningIpfs(false);
    }
  };

  const handleRevokeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeId.trim() || !revokeReason.trim()) return;
    writeContract({
      address: contractAddress,
      abi: CREDENTIAL_REGISTRY_ABI,
      functionName: "revokeCredential",
      args: [BigInt(revokeId.trim()), revokeReason.trim()],
      chainId: targetChainId,
    });
  };

  return (
    <div className="space-y-5">
      <TransactionBanner
        chainId={targetChainId}
        isSigning={isSigning || isPinningIpfs}
        isConfirming={isConfirming}
        isConfirmed={isConfirmed}
        txHash={txHash}
        blockNumber={receipt?.blockNumber}
        error={writeError}
        onDismiss={resetTx}
      />

      {!isConnected || !hasIssuerRole ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="font-semibold">ISSUER_ROLE Required to Mint Credentials</p>
          <p className="mt-1">
            Connect an approved institution wallet—or visit the{" "}
            <strong>Governance &amp; Issuers</strong> tab to request or grant{" "}
            <code className="font-mono">ISSUER_ROLE</code>.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Issue Form */}
        <form
          onSubmit={handleIssueSubmit}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-8"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <FilePlus2 className="h-4 w-4 text-sky-700" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Anchor New Credential (IPFS + On-Chain Digest)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="recipient-wallet" className="block text-xs font-medium text-slate-700">
                Recipient Wallet Address *
              </label>
              <input
                id="recipient-wallet"
                type="text"
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="recipient-name" className="block text-xs font-medium text-slate-700">
                Recipient Name (Off-Chain Certificate Only)
              </label>
              <input
                id="recipient-name"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Alice Park (Kept off-chain for privacy)"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="cred-title" className="block text-xs font-medium text-slate-700">
                Credential Title *
              </label>
              <input
                id="cred-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="expiry-days" className="block text-xs font-medium text-slate-700">
                Validity (Days, 0 = Permanent)
              </label>
              <input
                id="expiry-days"
                type="number"
                min="0"
                value={expiryDays}
                onChange={(e) => setExpiryDays(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="program-desc" className="block text-xs font-medium text-slate-700">
              IPFS Public Program Metadata &amp; Skills
            </label>
            <textarea
              id="program-desc"
              rows={2}
              value={programDetails}
              onChange={(e) => setProgramDetails(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              aria-label="Comma-separated skills"
              value={skillsCsv}
              onChange={(e) => setSkillsCsv(e.target.value)}
              placeholder="Skills (comma-separated)"
              className="mt-2 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs"
            />
          </div>

          <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <p className="text-xs font-medium text-slate-800">
              Step 1: Compute Document Keccak-256 Digest
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                Hash Existing PDF / File
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e) => void handleUploadExistingPdf(e.target.files?.[0])}
                />
              </label>
              <button
                type="button"
                onClick={handleGenerateCanonicalFile}
                className="rounded-md border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
              >
                Or Generate Canonical Certificate
              </button>
              {generatedCertText && (
                <button
                  type="button"
                  onClick={handleDownloadGeneratedFile}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                >
                  <Download className="h-3.5 w-3.5" /> Download Certificate (.txt)
                </button>
              )}
            </div>
            {documentHash && (
              <p className="font-mono text-[11px] text-slate-700 break-all">
                Digest: {documentHash}
              </p>
            )}
          </div>

          {localError && <p className="text-xs font-medium text-rose-700">{localError}</p>}

          <button
            type="submit"
            disabled={!hasIssuerRole || isSigning || isConfirming || isPinningIpfs}
            className="w-full rounded-md bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {isPinningIpfs
              ? "Pinning Metadata to IPFS..."
              : "Pin Metadata to IPFS & Issue Credential On-Chain"}
          </button>
        </form>

        {/* Revoke Form */}
        <form
          onSubmit={handleRevokeSubmit}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <ShieldAlert className="h-4 w-4 text-rose-600" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">Revoke Credential</h2>
          </div>
          <p className="text-xs text-slate-600">
            Only the original issuing institution or Registry Admin can permanently mark a
            credential as revoked.
          </p>
          <div>
            <label htmlFor="revoke-id" className="block text-xs font-medium text-slate-700">
              Credential ID (#)
            </label>
            <input
              id="revoke-id"
              type="number"
              min="1"
              required
              value={revokeId}
              onChange={(e) => setRevokeId(e.target.value)}
              placeholder="1"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs"
            />
          </div>
          <div>
            <label htmlFor="revoke-reason" className="block text-xs font-medium text-slate-700">
              Audit Reason *
            </label>
            <textarea
              id="revoke-reason"
              rows={3}
              required
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              placeholder="e.g., Reissued with updated specialization"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={!isConnected || isSigning || isConfirming}
            className="w-full rounded-md border border-rose-300 bg-rose-50 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
          >
            Submit On-Chain Revocation
          </button>
        </form>
      </div>
    </div>
  );
}
