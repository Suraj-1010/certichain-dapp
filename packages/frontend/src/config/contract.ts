export const CREDENTIAL_REGISTRY_ABI = [
  {
    inputs: [{ internalType: "address", name: "initialAdmin", type: "address" }],
    stateMutability: "nonpayable",
    type: "constructor",
  },
  { inputs: [], name: "AccessControlBadConfirmation", type: "error" },
  {
    inputs: [
      { internalType: "address", name: "account", type: "address" },
      { internalType: "bytes32", name: "neededRole", type: "bytes32" },
    ],
    name: "AccessControlUnauthorizedAccount",
    type: "error",
  },
  { inputs: [], name: "ArrayLengthMismatch", type: "error" },
  {
    inputs: [
      { internalType: "uint256", name: "provided", type: "uint256" },
      { internalType: "uint256", name: "maxAllowed", type: "uint256" },
    ],
    name: "BatchSizeExceeded",
    type: "error",
  },
  {
    inputs: [{ internalType: "uint256", name: "credentialId", type: "uint256" }],
    name: "CredentialAlreadyRevoked",
    type: "error",
  },
  {
    inputs: [{ internalType: "uint256", name: "credentialId", type: "uint256" }],
    name: "CredentialNotFound",
    type: "error",
  },
  {
    inputs: [
      { internalType: "bytes32", name: "documentHash", type: "bytes32" },
      { internalType: "uint256", name: "existingCredentialId", type: "uint256" },
    ],
    name: "DuplicateDocumentHash",
    type: "error",
  },
  { inputs: [], name: "EmptyField", type: "error" },
  { inputs: [], name: "EnforcedPause", type: "error" },
  { inputs: [], name: "ExpectedPause", type: "error" },
  { inputs: [], name: "InvalidAddress", type: "error" },
  { inputs: [], name: "InvalidDocumentHash", type: "error" },
  { inputs: [], name: "InvalidExpirationTimestamp", type: "error" },
  {
    inputs: [{ internalType: "address", name: "issuer", type: "address" }],
    name: "IssuerAlreadyApproved",
    type: "error",
  },
  {
    inputs: [{ internalType: "address", name: "issuer", type: "address" }],
    name: "IssuerNotApproved",
    type: "error",
  },
  {
    inputs: [
      { internalType: "uint256", name: "credentialId", type: "uint256" },
      { internalType: "address", name: "caller", type: "address" },
    ],
    name: "NotCredentialIssuer",
    type: "error",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "credentialId", type: "uint256" },
      { indexed: true, internalType: "bytes32", name: "documentHash", type: "bytes32" },
      { indexed: true, internalType: "address", name: "issuer", type: "address" },
      { indexed: false, internalType: "address", name: "recipient", type: "address" },
      { indexed: false, internalType: "string", name: "credentialTitle", type: "string" },
      { indexed: false, internalType: "string", name: "ipfsCid", type: "string" },
      { indexed: false, internalType: "uint64", name: "expiresAt", type: "uint64" },
    ],
    name: "CredentialIssued",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "credentialId", type: "uint256" },
      { indexed: true, internalType: "bytes32", name: "documentHash", type: "bytes32" },
      { indexed: true, internalType: "address", name: "revokedBy", type: "address" },
      { indexed: false, internalType: "string", name: "reason", type: "string" },
    ],
    name: "CredentialRevoked",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "issuer", type: "address" },
      { indexed: false, internalType: "string", name: "name", type: "string" },
      { indexed: false, internalType: "string", name: "websiteUri", type: "string" },
      { indexed: true, internalType: "address", name: "approvedBy", type: "address" },
    ],
    name: "IssuerApproved",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "issuer", type: "address" },
      { indexed: true, internalType: "address", name: "deactivatedBy", type: "address" },
    ],
    name: "IssuerDeactivated",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "applicant", type: "address" },
      { indexed: false, internalType: "string", name: "name", type: "string" },
      { indexed: false, internalType: "string", name: "websiteUri", type: "string" },
    ],
    name: "IssuerRegistrationRequested",
    type: "event",
  },
  {
    inputs: [],
    name: "DEFAULT_ADMIN_ROLE",
    outputs: [{ internalType: "bytes32", name: "", type: "bytes32" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "ISSUER_ROLE",
    outputs: [{ internalType: "bytes32", name: "", type: "bytes32" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "issuer", type: "address" },
      { internalType: "string", name: "name", type: "string" },
      { internalType: "string", name: "websiteUri", type: "string" },
    ],
    name: "approveIssuer",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address[]", name: "recipients", type: "address[]" },
      { internalType: "bytes32[]", name: "documentHashes", type: "bytes32[]" },
      { internalType: "string[]", name: "ipfsCids", type: "string[]" },
      { internalType: "string[]", name: "credentialTitles", type: "string[]" },
      { internalType: "uint64", name: "expiresAt", type: "uint64" },
    ],
    name: "batchIssueCredentials",
    outputs: [{ internalType: "uint256[]", name: "credentialIds", type: "uint256[]" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "issuer", type: "address" }],
    name: "deactivateIssuer",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "getAllIssuerAddresses",
    outputs: [{ internalType: "address[]", name: "", type: "address[]" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "credentialId", type: "uint256" }],
    name: "getCredential",
    outputs: [
      {
        components: [
          { internalType: "uint256", name: "id", type: "uint256" },
          { internalType: "bytes32", name: "documentHash", type: "bytes32" },
          { internalType: "address", name: "issuer", type: "address" },
          { internalType: "uint64", name: "issuedAt", type: "uint64" },
          { internalType: "address", name: "recipient", type: "address" },
          { internalType: "uint64", name: "expiresAt", type: "uint64" },
          { internalType: "bool", name: "revoked", type: "bool" },
          { internalType: "uint64", name: "revokedAt", type: "uint64" },
          { internalType: "string", name: "credentialTitle", type: "string" },
          { internalType: "string", name: "ipfsCid", type: "string" },
          { internalType: "string", name: "revocationReason", type: "string" },
        ],
        internalType: "struct CredentialRegistry.Credential",
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "issuer", type: "address" }],
    name: "getIssuer",
    outputs: [
      {
        components: [
          { internalType: "string", name: "name", type: "string" },
          { internalType: "string", name: "websiteUri", type: "string" },
          { internalType: "bool", name: "active", type: "bool" },
          { internalType: "bool", name: "pendingRequest", type: "bool" },
          { internalType: "uint64", name: "registeredAt", type: "uint64" },
          { internalType: "uint64", name: "approvedAt", type: "uint64" },
        ],
        internalType: "struct CredentialRegistry.IssuerProfile",
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "issuer", type: "address" }],
    name: "getIssuerCredentialIds",
    outputs: [{ internalType: "uint256[]", name: "", type: "uint256[]" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "recipient", type: "address" }],
    name: "getRecipientCredentialIds",
    outputs: [{ internalType: "uint256[]", name: "", type: "uint256[]" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "bytes32", name: "role", type: "bytes32" },
      { internalType: "address", name: "account", type: "address" },
    ],
    name: "hasRole",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "recipient", type: "address" },
      { internalType: "bytes32", name: "documentHash", type: "bytes32" },
      { internalType: "string", name: "ipfsCid", type: "string" },
      { internalType: "string", name: "credentialTitle", type: "string" },
      { internalType: "uint64", name: "expiresAt", type: "uint64" },
    ],
    name: "issueCredential",
    outputs: [{ internalType: "uint256", name: "credentialId", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "pause",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "paused",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "string", name: "name", type: "string" },
      { internalType: "string", name: "websiteUri", type: "string" },
    ],
    name: "requestIssuerRegistration",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "credentialId", type: "uint256" },
      { internalType: "string", name: "reason", type: "string" },
    ],
    name: "revokeCredential",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "totalCredentials",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "totalIssuers",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "unpause",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "bytes32", name: "documentHash", type: "bytes32" }],
    name: "verifyByHash",
    outputs: [
      { internalType: "bool", name: "exists", type: "bool" },
      { internalType: "bool", name: "isValid", type: "bool" },
      { internalType: "string", name: "status", type: "string" },
      {
        components: [
          { internalType: "uint256", name: "id", type: "uint256" },
          { internalType: "bytes32", name: "documentHash", type: "bytes32" },
          { internalType: "address", name: "issuer", type: "address" },
          { internalType: "uint64", name: "issuedAt", type: "uint64" },
          { internalType: "address", name: "recipient", type: "address" },
          { internalType: "uint64", name: "expiresAt", type: "uint64" },
          { internalType: "bool", name: "revoked", type: "bool" },
          { internalType: "uint64", name: "revokedAt", type: "uint64" },
          { internalType: "string", name: "credentialTitle", type: "string" },
          { internalType: "string", name: "ipfsCid", type: "string" },
          { internalType: "string", name: "revocationReason", type: "string" },
        ],
        internalType: "struct CredentialRegistry.Credential",
        name: "credential",
        type: "tuple",
      },
      {
        components: [
          { internalType: "string", name: "name", type: "string" },
          { internalType: "string", name: "websiteUri", type: "string" },
          { internalType: "bool", name: "active", type: "bool" },
          { internalType: "bool", name: "pendingRequest", type: "bool" },
          { internalType: "uint64", name: "registeredAt", type: "uint64" },
          { internalType: "uint64", name: "approvedAt", type: "uint64" },
        ],
        internalType: "struct CredentialRegistry.IssuerProfile",
        name: "issuerProfile",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "credentialId", type: "uint256" }],
    name: "verifyById",
    outputs: [
      { internalType: "bool", name: "exists", type: "bool" },
      { internalType: "bool", name: "isValid", type: "bool" },
      { internalType: "string", name: "status", type: "string" },
      {
        components: [
          { internalType: "uint256", name: "id", type: "uint256" },
          { internalType: "bytes32", name: "documentHash", type: "bytes32" },
          { internalType: "address", name: "issuer", type: "address" },
          { internalType: "uint64", name: "issuedAt", type: "uint64" },
          { internalType: "address", name: "recipient", type: "address" },
          { internalType: "uint64", name: "expiresAt", type: "uint64" },
          { internalType: "bool", name: "revoked", type: "bool" },
          { internalType: "uint64", name: "revokedAt", type: "uint64" },
          { internalType: "string", name: "credentialTitle", type: "string" },
          { internalType: "string", name: "ipfsCid", type: "string" },
          { internalType: "string", name: "revocationReason", type: "string" },
        ],
        internalType: "struct CredentialRegistry.Credential",
        name: "credential",
        type: "tuple",
      },
      {
        components: [
          { internalType: "string", name: "name", type: "string" },
          { internalType: "string", name: "websiteUri", type: "string" },
          { internalType: "bool", name: "active", type: "bool" },
          { internalType: "bool", name: "pendingRequest", type: "bool" },
          { internalType: "uint64", name: "registeredAt", type: "uint64" },
          { internalType: "uint64", name: "approvedAt", type: "uint64" },
        ],
        internalType: "struct CredentialRegistry.IssuerProfile",
        name: "issuerProfile",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
] as const;

export const DEFAULT_ADDRESSES: Record<number, `0x${string}`> = {
  // Hardhat deterministic first deployment address
  31337: (process.env.NEXT_PUBLIC_LOCAL_CONTRACT_ADDRESS ||
    "0x5FbDB2315678afecb367f032d93F642f64180aa3") as `0x${string}`,
  // Sepolia Testnet contract address (set via .env or UI Contract Config modal)
  11155111: (process.env.NEXT_PUBLIC_SEPOLIA_CONTRACT_ADDRESS ||
    "0x0000000000000000000000000000000000000000") as `0x${string}`,
};

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as const;

export function getExplorerUrl(chainId: number, hashOrAddress: string, type: "tx" | "address"): string | null {
  if (chainId === 11155111) {
    return `https://sepolia.etherscan.io/${type}/${hashOrAddress}`;
  }
  return null;
}
