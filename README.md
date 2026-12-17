# CertiChain — Verifiable Credentials & Certificate Registry dApp

A full-stack decentralized application (**dApp**) for issuing, holding, and trustlessly verifying academic diplomas, bootcamp certificates, and professional licenses on **Ethereum Sepolia** and **IPFS**.

---

## 1. Problem Statement & Blockchain Justification

### Why Traditional Verification Breaks Down
* **Trivial Document Forgery:** Static PDF diplomas and paper licenses are easily altered, forcing employers to manually contact university registrars or pay centralized verification brokers.
* **Platform Lock-In & Silent Revocation:** Centralized SaaS credential portals charge ongoing fees, create single points of failure, and provide no public cryptographic standard to check whether a professional license was subsequently revoked or expired.

### Why Blockchain Is the Right Tool
Multiple independent parties—**Issuing Institutions**, **Credential Holders**, and **Third-Party Employers**—must verify critical state without trusting a single central operator:
1. **Issuers** prove cryptographic authorship via role-gated smart contract permissions (`ISSUER_ROLE`).
2. **Holders** own portable, permanent proof tied to their wallet that survives independent of any vendor UI.
3. **Employers** hash a candidate's PDF locally in their browser (`Keccak-256`) and verify integrity, issuer authenticity, expiration, and revocation status in a single trustless RPC read.

### On-Chain vs. Off-Chain Data Architecture

| Storage Layer | Data Stored | Architectural Justification |
| :--- | :--- | :--- |
| **On-Chain (`CredentialRegistry.sol`)** | • `AccessControl` roles (`DEFAULT_ADMIN_ROLE`, `ISSUER_ROLE`)<br>• Institution status (`name`, `websiteUri`, `active`)<br>• `bytes32 documentHash` (Keccak-256 file digest)<br>• `string ipfsCid` & `credentialTitle`<br>• `issuedAt`, `expiresAt`, `revoked`, `revocationReason`<br>• Indexed lifecycle events | Requires tamper-evident consensus, verifiable role enforcement, and public auditability. Fixed-size `bytes32` digests keep gas usage low. |
| **Off-Chain (IPFS via Pinata + Client Browser)** | • Raw certificate PDF/document bytes (hashed locally in browser)<br>• Sensitive student PII (e.g., recipient full name, GPA, student ID)<br>• Public program metadata JSON & skill tags on IPFS<br>• UI state, search inputs, and wallet session | Avoids prohibitive L1/testnet storage gas costs and protects personal student records from public ledger exposure (GDPR/privacy best practice). |

---

## 2. System Architecture

```mermaid
flowchart LR
    subgraph Client["Layer 1: Client (Next.js 14 + Tailwind + Wagmi)"]
        VerifyUI["Public Verifier (Local File Hasher)"]
        IssuerUI["Issuer Portal (Mint & Revoke)"]
        HolderUI["Holder Portfolio"]
        EventUI["Live Event Audit Feed"]
    end

    subgraph Bridge["Layer 2: Web3 Bridge & Off-Chain Storage"]
        Viem["Wagmi v2 + Viem RPC"]
        IPFS["Pinata IPFS Gateway (/api/ipfs)"]
    end

    subgraph Protocol["Layer 3: Ethereum Sepolia Testnet"]
        Registry["CredentialRegistry.sol (OpenZeppelin v5)"]
        Logs["Indexed Contract Events"]
    end

    IssuerUI -->|"1. Pin public JSON"| IPFS
    IssuerUI -->|"2. issueCredential(hash, cid)"| Viem
    Viem -->|"3. Signed Tx"| Registry
    Registry -->|"4. Emit Logs"| Logs
    Logs -->|"5. getLogs + watchContractEvent"| EventUI
    VerifyUI -->|"Keccak-256(PDF) -> verifyByHash()"| Viem
    HolderUI -->|"getRecipientCredentialIds()"| Viem
```

---

## 3. Deployed Contract & Live Links

| Environment | Network / Chain ID | Address / URL |
| :--- | :--- | :--- |
| **Local Development** | Hardhat (`31337`) | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| **Public Testnet** | Ethereum Sepolia (`11155111`) | [`0x00a91ff48c31B158A78051DAd83fB4F16aF9bFF3`](https://sepolia.etherscan.io/address/0x00a91ff48c31B158A78051DAd83fB4F16aF9bFF3) |
| **Live Frontend Demo** | Vercel Production | [https://certichain-dapp-delta.vercel.app](https://certichain-dapp-delta.vercel.app) |

---

## 4. Monorepo Structure

```text
certichain-dapp/
├── packages/
│   ├── contracts/                 # Solidity 0.8.24 + Hardhat + OpenZeppelin v5
│   │   ├── contracts/
│   │   │   └── CredentialRegistry.sol
│   │   ├── scripts/
│   │   │   ├── deploy.ts          # Testnet deployment + Etherscan source verification
│   │   │   └── seed-demo.ts       # Seeds sample issuers, valid & revoked credentials
│   │   └── test/
│   │       └── CredentialRegistry.test.ts  # 13 unit & security edge-case tests
│   └── frontend/                  # Next.js 14 App Router + Wagmi v2 + Viem + IPFS API
│       └── src/
│           ├── app/               # Main UI + /api/ipfs Pinata off-chain route
│           ├── components/        # VerifyPanel, IssuePanel, PortfolioPanel, GovernancePanel, EventAuditFeed
│           ├── config/            # Contract ABI & Wagmi multi-chain config
│           ├── context/           # Network & runtime contract address state
│           └── lib/               # Browser-native Keccak-256 file & certificate hashing
└── docs/
    └── PITCH_DECK_AND_DEMO_SCRIPT.md
```

---

## 5. Local Setup & Reproduction Guide

### Prerequisites
* **Node.js** v18+ (tested up to v26) & **npm**
* **MetaMask** (or any injected EVM browser wallet)

### Step 1: Install Dependencies
```bash
npm run install:all
```

### Step 2: Compile & Run Smart Contract Security Tests
```bash
npm test
```
Runs all **13 automated unit & integration tests** covering `AccessControl`, issuer onboarding/deactivation, single & bounded batch issuance, duplicate hash replay protection, cross-issuer revocation prevention, expiration timestamps, and emergency pause behavior.

### Step 3: Run Full Stack Locally (3 Terminals)
1. **Terminal 1 — Start Local Hardhat Blockchain:**
   ```bash
   npm run chain
   ```
2. **Terminal 2 — Deploy Contract & Seed Demo Credentials:**
   ```bash
   npm --prefix packages/contracts run seed:local
   ```
3. **Terminal 3 — Launch Next.js Web Application:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`, switch the top-right network selector to **Localhost Hardhat (31337)**, and enter Credential ID `1` (Valid) or `2` (Revoked) in **Verify Credential**—or issue and download a new verifiable certificate in **Issuer Portal**.

---

## 6. Deploying to Sepolia Testnet & Vercel

### Deploy & Verify Smart Contract on Sepolia
1. Copy `packages/contracts/.env.example` to `packages/contracts/.env` and set:
   * `SEPOLIA_RPC_URL` (e.g., Alchemy, Infura, or `https://ethereum-sepolia-rpc.publicnode.com`)
   * `DEPLOYER_PRIVATE_KEY` (funded with free Sepolia ETH from Google Cloud or Alchemy Faucet)
   * `ETHERSCAN_API_KEY` (for automatic source code verification on Sepolia Etherscan)
2. Run:
   ```bash
   npm run deploy:sepolia
   ```
3. Copy the printed `CredentialRegistry` address into `packages/frontend/.env.local` as `NEXT_PUBLIC_SEPOLIA_CONTRACT_ADDRESS` (or paste it directly in the UI's **Set Contract** dialog).

### Deploy Frontend to Vercel
1. Push this monorepo to a **public GitHub repository**.
2. Import the repository into **Vercel** and set **Root Directory** to `packages/frontend`.
3. Add environment variables:
   * `NEXT_PUBLIC_DEFAULT_CHAIN=sepolia`
   * `NEXT_PUBLIC_SEPOLIA_CONTRACT_ADDRESS=<your_sepolia_contract_address>`
   * `PINATA_JWT=<optional_pinata_jwt_for_live_ipfs_pinning>`
4. Deploy and add the live URL to Section 3 of this README.

---

## 7. Team Organization (7 Members)

| Member | Role | Primary Ownership |
| :--- | :--- | :--- |
| **Sah Suraj Kumar** | Smart Contract Lead 1 | `CredentialRegistry.sol` role hierarchy, issuer directory, & `Pausable` controls |
| **Yadav Rajmani** | Smart Contract Lead 2 | Single/batch credential issuance, revocation audit trail, & hash verification views |
| **Adhikari Santosh** | Testing & Security Lead | `CredentialRegistry.test.ts` 13-test suite, gas checks, & `deploy.ts` / `seed-demo.ts` |
| **Giri Om Prakash** | Frontend & Web3 Engineer 1 | `Navbar.tsx`, `IssuePanel.tsx`, `GovernancePanel.tsx`, & `TransactionBanner.tsx` UX |
| **Shrestha Roman** | Frontend & Web3 Engineer 2 | `VerifyPanel.tsx`, `PortfolioPanel.tsx`, `EventAuditFeed.tsx`, & `hash.ts` |
| **Thapa Sugam** | Architecture & Docs Lead | `/api/ipfs/route.ts` off-chain storage, `README.md`, Vercel deploy, & 10-min Pitch Deck |
| **Rai Simana** | Architecture & Docs Lead | `/api/ipfs/route.ts` off-chain storage, `README.md`, Vercel deploy, & 10-min Pitch Deck |
