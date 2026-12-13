
# CertiChain – User Guide

## 1. Introduction

CertiChain is a decentralized application (dApp) designed to help issue, store, and verify academic and professional certificates using blockchain technology.

## 2. Project Overview

CertiChain uses Ethereum blockchain technology and IPFS to support certificate verification.

The project uses:
- Solidity for smart contracts
- Ethereum Sepolia for blockchain deployment
- Next.js for the frontend
- MetaMask for wallet connection
- IPFS for decentralized file storage
- Wagmi and Viem for Web3 integration

## 3. Main Project Users

### Issuing Institutions
Authorized institutions can use the application to issue certificates.

### Certificate Holders
Certificate holders can connect their wallet and access their credential information.

### Certificate Verifiers
Verifiers can use the application to check whether a certificate is authentic.

## 4. Certificate Verification

The general verification process is:

1. Open the CertiChain application.
2. Connect a wallet if the application requests it.
3. Open the certificate verification section.
4. Provide the original certificate file if requested.
5. The application calculates a cryptographic hash.
6. The result can be checked against the blockchain registry.

## 5. Security and Privacy

- Smart contracts help manage certificate permissions.
- Cryptographic hashes help detect document changes.
- Blockchain records support transparent verification.
- Sensitive personal information should not be stored directly on-chain.

## 6. Conclusion

CertiChain demonstrates how blockchain and decentralized storage can support secure and transparent academic and professional certificate verification.
