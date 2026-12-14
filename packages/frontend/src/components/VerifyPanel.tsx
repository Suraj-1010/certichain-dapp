"use client";
import { useState } from "react";
import type { Hex } from "viem";
import { useReadContract } from "wagmi";
import { hashFile } from "../lib/hash";
import { registryAbi, useRegistryAddress } from "../lib/registry";
import { CredentialCard } from "./CredentialCard";

export default function VerifyPanel() {
  const address = useRegistryAddress();
  const [hash, setHash] = useState<Hex>();
  const [idText, setIdText] = useState("");
  const [id, setId] = useState<bigint>();
  const [fileError, setFileError] = useState("");

  const byHash = useReadContract({
    address, abi: registryAbi, functionName: "verifyByHash",
    args: hash ? [hash] : undefined,
    query: { enabled: !!address && !!hash },
  });
  const byId = useReadContract({
    address, abi: registryAbi, functionName: "verifyById",
    args: id !== undefined ? [id] : undefined,
    query: { enabled: !!address && id !== undefined },
  });

  async function onFile(file?: File) {
    setFileError("");
    setId(undefined);
    setHash(undefined);
    if (!file) return;
    try {
      setHash(await hashFile(file));
    } catch (e) {
      setFileError(e instanceof Error ? e.message : "Could not read the file.");
    }
  }

  function onIdSubmit() {
    if (!/^\d+$/.test(idText.trim())) return setFileError("Enter a numeric credential ID.");
    setFileError("");
    setHash(undefined);
    setId(BigInt(idText.trim()));
  }

  const active = hash ? byHash : byId;

  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold">Verify a credential</h2>
      {!address && <p role="alert">No contract address is set for this network.</p>}

      <label className="grid gap-1">
        Certificate file (checked in your browser, never uploaded)
        <input type="file" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>

      <div className="flex gap-2">
        <input className="min-w-0 flex-1 rounded border border-gray-300 bg-transparent px-3 py-2"
          aria-label="Credential ID" placeholder="Or enter a credential ID" value={idText}
          onChange={(e) => setIdText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onIdSubmit()} />
        <button className="rounded border border-gray-300 px-4 py-2" onClick={onIdSubmit}>Verify ID</button>
      </div>

      {hash && <p className="text-sm break-all">File hash: {hash}</p>}
      {fileError && <p role="alert" className="text-red-600">{fileError}</p>}
      {active.isFetching && <p>Checking the blockchain…</p>}
      {active.isError && (
        <p role="alert" className="text-red-600">
          The lookup failed. Check the network and contract address.
        </p>
      )}

      {active.data && (hash || id !== undefined) && (active.data[0]
        ? <CredentialCard result={active.data} />
        : <p role="alert">{hash
            ? "No credential matches this file. It may have been altered or never issued."
            : "No credential has this ID."}</p>)}
    </section>
  );
}
