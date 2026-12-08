# CertiChain — 10-Minute Capstone Pitch Deck & Live Demo Script

This guide structures your required **10-Minute Pitch Presentation** around the course grading rubric (**35% Smart Contract & Security**, **25% Full-Stack UX & Integration**, **20% Blockchain Justification**, **20% GitHub & Live Pitch**) and gives all 6 team members a clear speaking turn.

---

## Slide-by-Slide Deck Outline (8 Slides)

### Slide 1 — Title & Team Roles (0:00 – 0:45)
* **Headline:** CertiChain — Tamper-Evident Academic & Professional Credential Registry
* **Visual:** Live Vercel URL + Sepolia Etherscan Verified Contract QR code + 6-member role table.
* **Speaker (Member 6 — Docs Lead):** Introduce the narrow scope: instant, zero-middleman cryptographic verification of diplomas and professional licenses.

### Slide 2 — The Real-World Trust Problem (0:45 – 2:00)
* **Headline:** Why Static PDFs & Centralized Portals Fail
* **Key Points:**
  * Forged PDFs force employers into slow manual registrar checks.
  * Centralized credential vendors create vendor lock-in and hide revocation history.
  * **Multi-Party Question:** *What critical data must Issuers, Graduates, and Employers verify independently?* -> Authorship, document integrity, expiration, and active revocation status.
* **Speaker (Member 6):** Emphasize why a narrow registry beats trying to put an entire university ERP on-chain.

### Slide 3 — On-Chain vs. Off-Chain Architecture (2:00 – 3:15)
* **Headline:** Privacy-Preserving Hybrid Architecture
* **Key Points:**
  * **On-Chain (Sepolia):** `ISSUER_ROLE` governance, `bytes32` Keccak-256 document digests, IPFS CIDs, expiration & revocation state.
  * **Off-Chain (IPFS + Browser):** Public program metadata JSON pinned to IPFS via Pinata; candidate PDFs hashed **100% locally in browser** so private PII (GPA, student ID) never touches the public blockchain.
* **Speaker (Member 1 — Smart Contract Lead 1):** Walk through the 3-layer diagram from `README.md`.

### Slide 4 — Smart Contract Security & Gas Design (3:15 – 4:45)
* **Headline:** Defense-in-Depth Solidity Engineering (`CredentialRegistry.sol`)
* **Key Points:**
  * OpenZeppelin v5 `AccessControl` (`DEFAULT_ADMIN_ROLE` vs `ISSUER_ROLE`) + `Pausable` emergency circuit breaker.
  * Replay/duplicate protection (`DuplicateDocumentHash`) and cross-issuer isolation (`NotCredentialIssuer` — University B can never revoke University A's diplomas).
  * Bounded `batchIssueCredentials` (`MAX_BATCH_SIZE = 50`) preventing block gas-limit DoS + packed `uint64` timestamps and custom errors.
* **Speaker (Member 2 — Smart Contract Lead 2):** Highlight emergency design: even when paused, `verifyByHash` and `revokeCredential` remain active so compromised credentials can still be revoked!

### Slide 5 — Automated Testing & Testnet Verification (4:45 – 5:45)
* **Headline:** 13 Automated Hardhat Unit & Edge-Case Tests
* **Key Points:**
  * Role reverts, duplicate hash rejection, cross-issuer attack simulation, and Hardhat time-travel (`time.increaseTo`) proving automatic license expiration.
  * Verified source code on **Sepolia Etherscan**.
* **Speaker (Member 3 — Testing & Security Lead):** Show screenshot of `13 passing` test output and verified Sepolia contract checkmark.

### Slide 6 & 7 — Live End-to-End Product Demo (5:45 – 8:45)
* **Speakers (Member 4 & Member 5 — Frontend & Web3 Engineers):** Run this exact 3-minute live walkthrough on stage:
  1. **Connect & Role Detection (Member 4):** Connect MetaMask on Sepolia -> point out automatic `ADMIN` / `ISSUER` role badges in the top navbar.
  2. **Issue & Download Certificate (Member 4):** Open **Issuer Portal** -> enter graduate address -> click **Generate Canonical Certificate** -> click **Download Certificate (.txt)** -> click **Pin Metadata to IPFS & Issue Credential On-Chain** -> highlight the live `TransactionBanner` (`Awaiting Signature -> Pending -> Confirmed in Block #...`).
  3. **Instant Verification & Tamper Detection (Member 5):**
     * Switch to **Verify Credential** (works even with wallet disconnected!).
     * Drop the downloaded certificate file -> instant green **Verified Authentic** badge + resolved **Off-Chain IPFS Metadata** skills.
     * **Crowd-Pleaser Moment:** Open that downloaded `.txt` file in Notepad, change a single character, save, and drop it into the Verifier again -> instant **Not Found / Unregistered**! Prove in 10 seconds why cryptographic hashing defeats forgery.
  4. **Live Event Indexing & Revocation (Member 5):** Open **Live Event Log** (`viem.getLogs` + `watchContractEvent`) showing the newly mined `CredentialIssued` log with its Etherscan link, or revoke a demo credential and watch its badge flip to **Revoked by Issuer**.

### Slide 8 — Git Collaboration, Takeaways & Q&A (8:45 – 10:00)
* **Headline:** Reproducible Monorepo & Team Contributions
* **Key Points:** Single public monorepo, clean PR/commit history across all 6 teammates, 3-command local setup.
* **All Members:** Open floor for instructor Q&A.

---

## Git Commit Checklist for All 6 Team Members

> **Mandatory Rubric Check:** *"All 6 team members must have verifiable Git commit history in the repository."*

To ensure every teammate has clear, authentic commits on GitHub:
1. One member initializes the GitHub repo and pushes the base scaffold (`main`).
2. Each of the 6 members creates a feature branch (`git checkout -b feat/<role-area>`) configured with their own GitHub email (`git config user.email "..."`), commits/refines their owned module + documentation/tests, and opens a Pull Request into `main`:
   * `feat/contracts-governance` (Member 1)
   * `feat/contracts-issuance` (Member 2)
   * `feat/security-tests-deploy` (Member 3)
   * `feat/frontend-issuer-governance` (Member 4)
   * `feat/frontend-verifier-events` (Member 5)
   * `feat/ipfs-docs-pitch` (Member 6)
3. Verify on GitHub under **Insights -> Contributors** that all **6** GitHub accounts appear before submitting!
