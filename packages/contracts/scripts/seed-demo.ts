import { ethers, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const signers = await ethers.getSigners();
  const admin = signers[0];
  const university = signers[1] || signers[0];
  const studentAlice = signers[2] || signers[0];
  const studentBob = signers[3] || signers[0];

  const deploymentFile = path.join(__dirname, "..", "deployments", `${network.name}.json`);
  let contractAddress = process.env.CONTRACT_ADDRESS || "";

    if (!contractAddress && fs.existsSync(deploymentFile)) {
    const data = JSON.parse(fs.readFileSync(deploymentFile, "utf-8"));
    const savedAddress = data.contractAddress;

    // A local chain reset can leave the saved address pointing to an empty account.
    if (typeof savedAddress === "string" && ethers.isAddress(savedAddress)) {
      const code = await ethers.provider.getCode(savedAddress);
      if (code !== "0x") {
        contractAddress = savedAddress;
      }
    }
  }

  if (!contractAddress) {
    console.log("No existing deployment found — deploying fresh CredentialRegistry...");
    const Factory = await ethers.getContractFactory("CredentialRegistry");
    const deployed = await Factory.deploy(admin.address);
    await deployed.waitForDeployment();
    contractAddress = await deployed.getAddress();
  }

  const registry = await ethers.getContractAt("CredentialRegistry", contractAddress);
  console.log(`Seeding demo state on ${network.name} at ${contractAddress}...`);

  // 1. Approve Demo University + Admin as Issuers
  const tx1 = await registry
    .connect(admin)
    .approveIssuer(
      university.address,
      "Global Institute of Blockchain & CS",
      "https://certs.gibcs.edu"
    );
  await tx1.wait();

  if (university.address.toLowerCase() !== admin.address.toLowerCase()) {
    const txAdminIssuer = await registry
      .connect(admin)
      .approveIssuer(admin.address, "University Registrar Office", "https://registrar.edu");
    await txAdminIssuer.wait();
  }

  // 2. Issue Sample Valid Credential for Alice
  const aliceContent = "CERTICHAIN-DEMO-DIPLOMA::ALICE::BSC-CS-HONORS::2026";
  const aliceHash = ethers.keccak256(ethers.toUtf8Bytes(aliceContent));
  const tx2 = await registry
    .connect(university)
    .issueCredential(
      studentAlice.address,
      aliceHash,
      "bafkreidemoalicebsccs2026certichainmetadatajsoncid000001",
      "B.Sc. Computer Science (Summa Cum Laude)",
      0
    );
  await tx2.wait();

  // 3. Issue & Revoke Sample Credential for Bob (to demonstrate revocation audit trail)
  const bobContent = "CERTICHAIN-DEMO-LICENSE::BOB::SECURITY-AUDITOR::2026";
  const bobHash = ethers.keccak256(ethers.toUtf8Bytes(bobContent));
  const tx3 = await registry
    .connect(university)
    .issueCredential(
      studentBob.address,
      bobHash,
      "bafkreidemobobsecurityauditor2026certichainmetadata0002",
      "Certified Smart Contract Security Auditor",
      0
    );
  await tx3.wait();

  const tx4 = await registry
    .connect(university)
    .revokeCredential(2n, "Superseded by updated 2027 Security Lead Certification");
  await tx4.wait();

  console.log("Demo data seeded successfully!");
  console.log(`- Contract Address : ${contractAddress}`);
  console.log(`- Valid Demo Hash  : ${aliceHash}`);
  console.log(`- Revoked Demo Hash: ${bobHash}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
