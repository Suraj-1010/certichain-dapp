import { ethers, network, run } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);

  console.log("----------------------------------------------------");
  console.log(`Deploying CredentialRegistry on network: ${network.name}`);
  console.log(`Deployer / Initial Admin: ${deployer.address}`);
  console.log(`Account Balance: ${ethers.formatEther(balance)} ETH`);
  console.log("----------------------------------------------------");

  const CredentialRegistry = await ethers.getContractFactory("CredentialRegistry");
  const registry = await CredentialRegistry.deploy(deployer.address);
  await registry.waitForDeployment();

  const contractAddress = await registry.getAddress();
  console.log(`CredentialRegistry deployed to: ${contractAddress}`);

  // Persist deployment metadata for README and frontend sync
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const deploymentInfo = {
    network: network.name,
    chainId: Number(network.config.chainId || 0),
    contractAddress,
    adminAddress: deployer.address,
    deployedAt: new Date().toISOString(),
  };

  fs.writeFileSync(
    path.join(deploymentsDir, `${network.name}.json`),
    JSON.stringify(deploymentInfo, null, 2)
  );

  // Verify on Etherscan when deployed to Sepolia with an API key
  if (network.name === "sepolia" && process.env.ETHERSCAN_API_KEY) {
    console.log("Waiting 5 block confirmations before Etherscan verification...");
    const deployTx = registry.deploymentTransaction();
    if (deployTx) {
      await deployTx.wait(5);
    }
    try {
      await run("verify:verify", {
        address: contractAddress,
        constructorArguments: [deployer.address],
      });
      console.log("Contract verified on Sepolia Etherscan!");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn("Etherscan verification note:", msg);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
