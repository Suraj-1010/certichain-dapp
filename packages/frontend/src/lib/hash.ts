import { keccak256, toBytes } from "viem";

/**
 * Computes the Keccak-256 hash of a raw File directly inside the user's browser.
 * Private documents (diploma PDFs, transcripts) never leave the client device.
 */
export async function hashFileKeccak256(file: File): Promise<`0x${string}`> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  return keccak256(bytes);
}

/**
 * Computes Keccak-256 of deterministic UTF-8 text content.
 */
export function hashTextKeccak256(content: string): `0x${string}` {
  return keccak256(toBytes(content));
}

/**
 * Generates a standardized, human-readable verifiable credential document
 * that issuers can download and hand to graduates so employers can drag-and-drop verify it.
 */
export function buildCanonicalCertificateDocument(params: {
  credentialTitle: string;
  recipientAddress: string;
  recipientLabel: string;
  issuerName: string;
  programDetails: string;
  issuedDateIso: string;
}): string {
  return [
    "================================================================",
    "         CERTICHAIN VERIFIABLE CREDENTIAL CERTIFICATE           ",
    "================================================================",
    `Credential Title : ${params.credentialTitle.trim()}`,
    `Issuing Authority: ${params.issuerName.trim()}`,
    `Recipient Name   : ${params.recipientLabel.trim() || "Confidential Holder"}`,
    `Recipient Wallet : ${params.recipientAddress.trim().toLowerCase()}`,
    `Program / Scope  : ${params.programDetails.trim()}`,
    `Issue Date (UTC) : ${params.issuedDateIso}`,
    "----------------------------------------------------------------",
    "TAMPER NOTICE: Changing even a single character or whitespace in",
    "this file alters its Keccak-256 cryptographic digest and causes",
    "on-chain verification against CredentialRegistry to fail.",
    "================================================================",
  ].join("\n");
}

export function shortenHex(value: string, startChars = 6, endChars = 4): string {
  if (!value || value.length <= startChars + endChars + 2) return value;
  return `${value.slice(0, startChars)}...${value.slice(-endChars)}`;
}
