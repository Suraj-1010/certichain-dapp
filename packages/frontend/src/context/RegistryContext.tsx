"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, useAccount, usePublicClient } from "wagmi";
import { hardhat, sepolia } from "wagmi/chains";
import { isAddress } from "viem";
import { wagmiConfig } from "@/config/wagmi";
import { DEFAULT_ADDRESSES, ZERO_ADDRESS } from "@/config/contract";

interface RegistrySettingsContextValue {
  targetChainId: number;
  setTargetChainId: (chainId: number) => void;
  contractAddress: `0x${string}`;
  setCustomContractAddress: (chainId: number, address: string) => void;
  hasDeployedBytecode: boolean;
  isCheckingBytecode: boolean;
  refreshBytecodeCheck: () => void;
}

const RegistrySettingsContext = createContext<RegistrySettingsContextValue | null>(null);

function RegistrySettingsInner({ children }: { children: React.ReactNode }) {
  const { chainId: walletChainId } = useAccount();
  const defaultChain =
    process.env.NEXT_PUBLIC_DEFAULT_CHAIN === "localhost" ? hardhat.id : sepolia.id;

  const [targetChainId, setTargetChainId] = useState<number>(defaultChain);
  const [overrides, setOverrides] = useState<Record<number, `0x${string}`>>({});
  const [hasDeployedBytecode, setHasDeployedBytecode] = useState<boolean>(false);
  const [isCheckingBytecode, setIsCheckingBytecode] = useState<boolean>(true);
  const [checkNonce, setCheckNonce] = useState<number>(0);

  // Sync saved custom contract overrides from localStorage on client mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("certichain_address_overrides");
      if (raw) {
        setOverrides(JSON.parse(raw));
      }
      const savedChain = window.localStorage.getItem("certichain_target_chain");
      if (savedChain === String(hardhat.id) || savedChain === String(sepolia.id)) {
        setTargetChainId(Number(savedChain));
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  // Follow wallet chain automatically when user switches between Sepolia and Localhost
  useEffect(() => {
    if (walletChainId === sepolia.id || walletChainId === hardhat.id) {
      setTargetChainId(walletChainId);
    }
  }, [walletChainId]);

  const handleSetTargetChain = (nextChainId: number) => {
    setTargetChainId(nextChainId);
    try {
      window.localStorage.setItem("certichain_target_chain", String(nextChainId));
    } catch {
      // Ignore
    }
  };

  const contractAddress: `0x${string}` =
    overrides[targetChainId] || DEFAULT_ADDRESSES[targetChainId] || ZERO_ADDRESS;

  const publicClient = usePublicClient({ chainId: targetChainId });

  useEffect(() => {
    let cancelled = false;
    async function checkCode() {
      if (!publicClient || contractAddress === ZERO_ADDRESS || !isAddress(contractAddress)) {
        if (!cancelled) {
          setHasDeployedBytecode(false);
          setIsCheckingBytecode(false);
        }
        return;
      }
      setIsCheckingBytecode(true);
      try {
        const code = await publicClient.getBytecode({ address: contractAddress });
        if (!cancelled) {
          setHasDeployedBytecode(Boolean(code && code !== "0x"));
        }
      } catch {
        if (!cancelled) {
          setHasDeployedBytecode(false);
        }
      } finally {
        if (!cancelled) {
          setIsCheckingBytecode(false);
        }
      }
    }
    checkCode();
    return () => {
      cancelled = true;
    };
  }, [publicClient, contractAddress, checkNonce]);

  const setCustomContractAddress = (chainId: number, address: string) => {
    const trimmed = address.trim();
    const next = { ...overrides };
    if (!trimmed) {
      delete next[chainId];
    } else if (isAddress(trimmed)) {
      next[chainId] = trimmed as `0x${string}`;
    }
    setOverrides(next);
    try {
      window.localStorage.setItem("certichain_address_overrides", JSON.stringify(next));
    } catch {
      // Ignore
    }
    setCheckNonce((n) => n + 1);
  };

  return (
    <RegistrySettingsContext.Provider
      value={{
        targetChainId,
        setTargetChainId: handleSetTargetChain,
        contractAddress,
        setCustomContractAddress,
        hasDeployedBytecode,
        isCheckingBytecode,
        refreshBytecodeCheck: () => setCheckNonce((n) => n + 1),
      }}
    >
      {children}
    </RegistrySettingsContext.Provider>
  );
}

export function Web3Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RegistrySettingsInner>{children}</RegistrySettingsInner>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export function useRegistrySettings() {
  const ctx = useContext(RegistrySettingsContext);
  if (!ctx) {
    throw new Error("useRegistrySettings must be used inside Web3Providers");
  }
  return ctx;
}
