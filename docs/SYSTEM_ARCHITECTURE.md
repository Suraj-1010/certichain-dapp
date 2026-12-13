
# CertiChain – System Architecture

## 1. Overview

CertiChain is a full-stack decentralized application for issuing, storing, and verifying academic and professional certificates.

The system combines a web frontend, blockchain smart contracts, and decentralized file storage.

## 2. Technology Stack

| Component | Technology |
|---|---|
| Smart Contracts | Solidity 0.8.24 |
| Development Framework | Hardhat |
| Smart Contract Libraries | OpenZeppelin |
| Frontend | Next.js 14 |
| Styling | Tailwind CSS |
| Wallet Integration | Wagmi and Viem |
| Blockchain Network | Ethereum Sepolia |
| Decentralized Storage | IPFS |
| IPFS Service | Pinata |
| Wallet | MetaMask |

## 3. Main System Components

### 3.1 Frontend

The frontend is developed using Next.js.

It provides the user interface for certificate issuance, portfolio access, governance, and certificate verification.

### 3.2 Smart Contracts

The smart contract is implemented in Solidity.

The main contract file is:

`packages/contracts/contracts/CredentialRegistry.sol`

It contains the blockchain logic for the credential registry.

### 3.3 Decentralized Storage

IPFS is used for decentralized file storage. Pinata is included as the IPFS service.

### 3.4 Blockchain Network

Ethereum Sepolia is used as the test network for blockchain interaction and smart contract deployment.

## 4. Project Folder Structure

```text
certichain-dapp/
│
├── docs/
│   └── Documentation files
│
├── packages/
│   ├── contracts/
│   │   ├── contracts/
│   │   ├── scripts/
│   │   └── test/
│   │
│   └── frontend/
│       └── src/
│           ├── app/
│           ├── components/
│           ├── config/
│           ├── context/
│           └── lib/
│
├── README.md
└── package.json
```

## 5. General Data Flow

1. A user interacts with the Next.js frontend.
2. The frontend connects to a Web3 wallet when required.
3. The frontend communicates with the smart contract.
4. Certificate-related files can be stored using IPFS.
5. Blockchain records support certificate verification.

## 6. Conclusion

CertiChain combines blockchain technology, smart contracts, Web3 integration, and decentralized storage to build a certificate management and verification application.
