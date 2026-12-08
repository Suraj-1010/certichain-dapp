"use client";

import React, { useEffect, useState } from "react";
import { usePublicClient } from "wagmi";
import { isHex } from "viem";
import { FileCheck2, Search, UploadCloud } from "lucide-react";
import { CREDENTIAL_REGISTRY_ABI } from "@/config/contract";
import { useRegistrySettings } from "@/context/RegistryContext";
import { hashFileKeccak256, hashTextKeccak256 } from "@/lib/hash";
import { StatusBadge } from "./StatusBadge";
import type { OffChainCredentialMetadata } from "@/app/api/ipfs/route";

interface VerificationState {
  exists: boolean;
  isValid: boolean;
  status: string;
  credential: {
    id: bigint;
    documentHash: `0x${string}`;
    issuer: `0x${string}`;
    issuedAt: bigint;
    recipient: `0x${string}`;
    expiresAt: bigint;
    revoked: boolean;
    revokedAt: bigint;
    credentialTitle: string;
    ipfsCid: string;
    revocationReason: string;
  };
  issuerProfile: {
    name: string;
    websiteUri: string;
    active: boolean;
  };
}

export function VerifyPanel({ initialHash }: { initialHash?: string }) {
  const { targetChainId, contractAddress, hasDeployedBytecode } = useRegistrySettings();
  const publicClient = usePublicClient({ chainId: targetChainId });

  const [queryInput, setQueryInput] = useState(initialHash || "");
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationState | null>(null);
  const [ipfsMeta, setIpfsMeta] = useState<OffChainCredentialMetadata | null>(null);

  useEffect(() => {
    if (initialHash) {
      setQueryInput(initialHash);
      void executeLookup(initialHash);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialHash]);

  async function executeLookup(rawQuery: string) {
    if (!publicClient || !hasDeployedBytecode) {
      setErrorMsg("Connect to a deployed CredentialRegistry contract first.");
      return;
    }

    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    setIsVerifying(true);
    setErrorMsg(null);
    setIpfsMeta(null);

    try {
      let data: readonly [
        boolean,
        boolean,
        string,
        VerificationState["credential"],
        VerificationState["issuerProfile"]
      ];

      if (/^\d+$/.test(trimmed)) {
        data = (await publicClient.readContract({
          address: contractAddress,
          abi: CREDENTIAL_REGISTRY_ABI,
          functionName: "verifyById",
          args: [BigInt(trimmed)],
        })) as typeof data;
      } else {
        const hashValue: `0x${string}` =
          isHex(trimmed) && trimmed.length === 66
            ? (trimmed as `0x${string}`)
            : hashTextKeccak256(trimmed);

        data = (await publicClient.readContract({
          address: contractAddress,
          abi: CREDENTIAL_REGISTRY_ABI,
          functionName: "verifyByHash",
          args: [hashValue],
        })) as typeof data;
      }

      const parsed: VerificationState = {
        exists: data[0],
        isValid: data[1],
        status: data[2],
        credential: data[3],
        issuerProfile: data[4],
      };
      setResult(parsed);

      if (parsed.exists && parsed.credential.ipfsCid) {
        try {
          const res = await fetch(
            `/api/ipfs?cid=${encodeURIComponent(parsed.credential.ipfsCid)}`
          );
          if (res.ok) {
            const json = await res.json();
            setIpfsMeta(json.metadata);
          }
        } catch {
          // Off-chain metadata optional
        }
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to query blockchain.");
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleFileChange(file: File | undefined) {
    if (!file) return;
    setSelectedFileName(file.name);
    const digest = await hashFileKeccak256(file);
    setQueryInput(digest);
    await executeLookup(digest);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: File Hash Dropzone & Manual Lookup */}
      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Instant Cryptographic Verification
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Drop a candidate&apos;s certificate file to compute its Keccak-256 hash locally in your
            browser—no sensitive files are uploaded to any server.
          </p>
        </div>

        <label
          htmlFor="verify-file-upload"
          className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-7 text-center transition hover:border-sky-600 hover:bg-sky-50/40"
        >
          <UploadCloud className="h-7 w-7 text-slate-500" aria-hidden="true" />
          <span className="mt-2 text-xs font-semibold text-slate-800">
            {selectedFileName ? `Selected: ${selectedFileName}` : "Select or drop certificate file"}
          </span>
          <span className="mt-1 text-[11px] text-slate-500">
            PDF, TXT, or JSON — hashed client-side via Keccak-256
          </span>
          <input
            id="verify-file-upload"
            type="file"
            className="sr-only"
            onChange={(e) => void handleFileChange(e.target.files?.[0])}
          />
        </label>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void executeLookup(queryInput);
          }}
          className="space-y-2.5 pt-2"
        >
          <label htmlFor="verify-query-input" className="block text-xs font-medium text-slate-700">
            Or verify by Document Hash (0x...) or Credential ID (#)
          </label>
          <div className="flex gap-2">
            <input
              id="verify-query-input"
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="0x... or 1"
              className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isVerifying || !queryInput.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              {isVerifying ? "Checking..." : "Verify"}
            </button>
          </div>
        </form>

        {errorMsg && (
          <p role="alert" className="rounded-md bg-rose-50 p-3 text-xs text-rose-800">
            {errorMsg}
          </p>
        )}
      </section>

      {/* Right Column: Verification Report */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
        {!result ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
            <FileCheck2 className="h-10 w-10 text-slate-300" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-semibold text-slate-800">
              Awaiting Credential Input
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Upload a credential file or enter Credential ID <code className="font-mono">1</code>{" "}
              (after seeding demo data) to inspect its live on-chain authenticity record.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-medium text-slate-500">On-Chain Verification Status</p>
                <h3 className="mt-0.5 text-base font-bold text-slate-900">
                  {result.exists
                    ? result.credential.credentialTitle
                    : "No Matching Record on Registry"}
                </h3>
              </div>
              <StatusBadge status={result.status} />
            </div>

            {result.exists ? (
              <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-md bg-slate-50 p-3">
                  <dt className="text-slate-500">Issuing Institution</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {result.issuerProfile.name || "Authorized Issuer"}
                  </dd>
                  <dd className="mt-0.5 font-mono text-[11px] text-slate-600 break-all">
                    {result.credential.issuer}
                  </dd>
                </div>

                <div className="rounded-md bg-slate-50 p-3">
                  <dt className="text-slate-500">Recipient Holder Wallet</dt>
                  <dd className="mt-1 font-mono text-[11px] font-medium text-slate-900 break-all">
                    {result.credential.recipient}
                  </dd>
                </div>

                <div className="rounded-md bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-slate-500">Anchored Document Keccak-256 Digest</dt>
                  <dd className="mt-1 font-mono text-[11px] text-slate-900 break-all">
                    {result.credential.documentHash}
                  </dd>
                </div>

                <div className="rounded-md bg-slate-50 p-3">
                  <dt className="text-slate-500">Issued Timestamp</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {new Date(Number(result.credential.issuedAt) * 1000).toUTCString()}
                  </dd>
                </div>

                <div className="rounded-md bg-slate-50 p-3">
                  <dt className="text-slate-500">Expiration Policy</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {result.credential.expiresAt === 0n
                      ? "Permanent (Does Not Expire)"
                      : new Date(Number(result.credential.expiresAt) * 1000).toUTCString()}
                  </dd>
                </div>

                {result.credential.revoked && (
                  <div className="rounded-md border border-rose-200 bg-rose-50 p-3 sm:col-span-2">
                    <dt className="font-semibold text-rose-900">Revocation Audit Reason</dt>
                    <dd className="mt-0.5 text-rose-800">{result.credential.revocationReason}</dd>
                  </div>
                )}

                <div className="rounded-md border border-slate-200 p-3 sm:col-span-2">
                  <dt className="font-medium text-slate-700">
                    Off-Chain IPFS Metadata (<code className="font-mono">{result.credential.ipfsCid}</code>)
                  </dt>
                  {ipfsMeta ? (
                    <dd className="mt-1.5 space-y-2 text-slate-700">
                      <p>{ipfsMeta.programDescription}</p>
                      {ipfsMeta.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {ipfsMeta.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </dd>
                  ) : (
                    <dd className="mt-1 text-slate-500">
                      Anchored off-chain CID verified on ledger.
                    </dd>
                  )}
                </div>
              </dl>
            ) : (
              <p className="text-xs text-slate-600">
                This file hash does not match any credential anchored in{" "}
                <code className="font-mono">CredentialRegistry</code>. Even a 1-byte modification to
                an authentic PDF produces a completely different Keccak-256 hash.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
