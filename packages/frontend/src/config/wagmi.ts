import { createConfig, http } from "wagmi";
import { hardhat, sepolia } from "wagmi/chains";
import { injected, walletConnect } from "wagmi/connectors";

const sepoliaRpc =
  process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";

const wcProjectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "";

const connectors = wcProjectId
  ? [
      injected({ shimDisconnect: true }),
      walletConnect({
        projectId: wcProjectId,
        showQrModal: true,
        metadata: {
          name: "CertiChain Verifiable Credentials",
          description: "Tamper-evident academic & professional credential registry",
          url: "https://certichain.vercel.app",
          icons: [],
        },
      }),
    ]
  : [injected({ shimDisconnect: true })];

export const wagmiConfig = createConfig({
  chains: [sepolia, hardhat],
  connectors,
  transports: {
    [sepolia.id]: http(sepoliaRpc),
    [hardhat.id]: http("http://127.0.0.1:8545"),
  },
  ssr: true,
});
