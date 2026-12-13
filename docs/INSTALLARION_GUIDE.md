
# CertiChain – Installation Guide

## 1. Introduction

This guide explains how developers can set up the CertiChain project on their local computers.

## 2. Requirements

Before starting, install:

- Node.js and npm
- Git
- MetaMask browser extension
- A code editor such as Visual Studio Code

## 3. Download the Project

Clone the repository:

```bash
git clone https://github.com/Suraj-1010/certichain-dapp.git
```

Open the project folder:

```bash
cd certichain-dapp
```

## 4. Install Dependencies

Run:

```bash
npm run install:all
```

## 5. Run Smart Contract Tests

Run:

```bash
npm test
```

## 6. Start the Local Blockchain

Open a terminal and run:

```bash
npm run chain
```

Keep this terminal running.

## 7. Start the Frontend

Open another terminal and run:

```bash
npm run dev
```

Follow the local address displayed in the terminal to open the application.

## 8. Important Notes

- Follow the project's README for environment variables and configuration.
- Never share private wallet keys or secret API credentials.
- Use test accounts and test networks during development.
- Check the project documentation before deploying smart contracts.

## 9. Conclusion

These steps provide the basic setup process for developing and testing CertiChain locally.
