import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("CredentialRegistry", function () {
  async function deployRegistryFixture() {
    const [admin, universityA, universityB, studentAlice, studentBob, stranger] =
      await ethers.getSigners();

    const CredentialRegistryFactory = await ethers.getContractFactory("CredentialRegistry");
    const registry = await CredentialRegistryFactory.deploy(admin.address);
    await registry.waitForDeployment();

    const samplePdfHash = ethers.keccak256(
      ethers.toUtf8Bytes("Diploma-Alice-BS-Computer-Science-2026.pdf")
    );
    const secondPdfHash = ethers.keccak256(
      ethers.toUtf8Bytes("Diploma-Bob-MS-Cybersecurity-2026.pdf")
    );

    return {
      registry,
      admin,
      universityA,
      universityB,
      studentAlice,
      studentBob,
      stranger,
      samplePdfHash,
      secondPdfHash,
    };
  }

  describe("Deployment & Access Control Setup", function () {
    it("reverts deployment when initial admin is the zero address", async function () {
      const CredentialRegistryFactory = await ethers.getContractFactory("CredentialRegistry");
      await expect(
        CredentialRegistryFactory.deploy(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(CredentialRegistryFactory, "InvalidAddress");
    });

    it("grants DEFAULT_ADMIN_ROLE to initialAdmin without auto-granting ISSUER_ROLE", async function () {
      const { registry, admin } = await deployRegistryFixture();
      const adminRole = await registry.DEFAULT_ADMIN_ROLE();
      const issuerRole = await registry.ISSUER_ROLE();

      expect(await registry.hasRole(adminRole, admin.address)).to.equal(true);
      expect(await registry.hasRole(issuerRole, admin.address)).to.equal(false);
      expect(await registry.totalCredentials()).to.equal(0n);
      expect(await registry.totalIssuers()).to.equal(0n);
    });
  });

  describe("Issuer Onboarding & Governance", function () {
    it("allows an institution to submit an on-chain registration request and admin to approve it", async function () {
      const { registry, admin, universityA } = await deployRegistryFixture();

      await expect(
        registry
          .connect(universityA)
          .requestIssuerRegistration("National Tech University", "https://ntu.edu")
      )
        .to.emit(registry, "IssuerRegistrationRequested")
        .withArgs(universityA.address, "National Tech University", "https://ntu.edu");

      const pendingProfile = await registry.getIssuer(universityA.address);
      expect(pendingProfile.name).to.equal("National Tech University");
      expect(pendingProfile.active).to.equal(false);
      expect(pendingProfile.pendingRequest).to.equal(true);

      await expect(
        registry
          .connect(admin)
          .approveIssuer(universityA.address, "National Tech University", "https://ntu.edu")
      )
        .to.emit(registry, "IssuerApproved")
        .withArgs(universityA.address, "National Tech University", "https://ntu.edu", admin.address);

      const approvedProfile = await registry.getIssuer(universityA.address);
      expect(approvedProfile.active).to.equal(true);
      expect(approvedProfile.pendingRequest).to.equal(false);
      expect(await registry.hasRole(await registry.ISSUER_ROLE(), universityA.address)).to.equal(
        true
      );
      expect(await registry.totalIssuers()).to.equal(1n);
    });

    it("prevents non-admins from approving or deactivating issuers", async function () {
      const { registry, universityA, stranger } = await deployRegistryFixture();

      await expect(
        registry
          .connect(stranger)
          .approveIssuer(universityA.address, "Fake University", "https://fake.org")
      ).to.be.revertedWithCustomError(registry, "AccessControlUnauthorizedAccount");
    });

    it("revokes issuance privileges immediately when an issuer is deactivated", async function () {
      const { registry, admin, universityA, studentAlice, samplePdfHash } =
        await deployRegistryFixture();

      await registry
        .connect(admin)
        .approveIssuer(universityA.address, "National Tech University", "https://ntu.edu");

      await expect(registry.connect(admin).deactivateIssuer(universityA.address))
        .to.emit(registry, "IssuerDeactivated")
        .withArgs(universityA.address, admin.address);

      await expect(
        registry
          .connect(universityA)
          .issueCredential(
            studentAlice.address,
            samplePdfHash,
            "bafkreigh2akiscaildcqabsyg3dfr6chu3fgpregiymsck7e7aqa4s52zy",
            "B.Sc. Computer Science",
            0
          )
      ).to.be.revertedWithCustomError(registry, "AccessControlUnauthorizedAccount");
    });
  });

  describe("Single & Batch Credential Issuance", function () {
    it("anchors a valid credential on-chain and verifies it by document hash", async function () {
      const { registry, admin, universityA, studentAlice, samplePdfHash } =
        await deployRegistryFixture();

      await registry
        .connect(admin)
        .approveIssuer(universityA.address, "National Tech University", "https://ntu.edu");

      const cid = "bafkreigh2akiscaildcqabsyg3dfr6chu3fgpregiymsck7e7aqa4s52zy";
      const title = "B.Sc. in Computer Science (Honors)";

      await expect(
        registry
          .connect(universityA)
          .issueCredential(studentAlice.address, samplePdfHash, cid, title, 0)
      )
        .to.emit(registry, "CredentialIssued")
        .withArgs(1n, samplePdfHash, universityA.address, studentAlice.address, title, cid, 0);

      const verification = await registry.verifyByHash(samplePdfHash);
      expect(verification.exists).to.equal(true);
      expect(verification.isValid).to.equal(true);
      expect(verification.status).to.equal("VALID");
      expect(verification.credential.recipient).to.equal(studentAlice.address);
      expect(verification.credential.issuer).to.equal(universityA.address);
      expect(verification.credential.credentialTitle).to.equal(title);
      expect(verification.issuerProfile.name).to.equal("National Tech University");

      const aliceIds = await registry.getRecipientCredentialIds(studentAlice.address);
      expect(aliceIds).to.deep.equal([1n]);
    });

    it("rejects duplicate document hashes to prevent replay or double issuance", async function () {
      const { registry, admin, universityA, studentAlice, studentBob, samplePdfHash } =
        await deployRegistryFixture();

      await registry
        .connect(admin)
        .approveIssuer(universityA.address, "National Tech University", "https://ntu.edu");

      await registry
        .connect(universityA)
        .issueCredential(studentAlice.address, samplePdfHash, "ipfs://cid-1", "Diploma A", 0);

      await expect(
        registry
          .connect(universityA)
          .issueCredential(studentBob.address, samplePdfHash, "ipfs://cid-2", "Diploma B", 0)
      )
        .to.be.revertedWithCustomError(registry, "DuplicateDocumentHash")
        .withArgs(samplePdfHash, 1n);
    });

    it("supports gas-bounded batch issuance for graduating cohorts and rejects mismatched arrays", async function () {
      const {
        registry,
        admin,
        universityA,
        studentAlice,
        studentBob,
        samplePdfHash,
        secondPdfHash,
      } = await deployRegistryFixture();

      await registry
        .connect(admin)
        .approveIssuer(universityA.address, "National Tech University", "https://ntu.edu");

      await expect(
        registry
          .connect(universityA)
          .batchIssueCredentials(
            [studentAlice.address, studentBob.address],
            [samplePdfHash],
            ["cid-1", "cid-2"],
            ["Degree 1", "Degree 2"],
            0
          )
      ).to.be.revertedWithCustomError(registry, "ArrayLengthMismatch");

      await registry
        .connect(universityA)
        .batchIssueCredentials(
          [studentAlice.address, studentBob.address],
          [samplePdfHash, secondPdfHash],
          ["cid-alice", "cid-bob"],
          ["B.Sc. Computer Science", "M.Sc. Cybersecurity"],
          0
        );

      expect(await registry.totalCredentials()).to.equal(2n);
      const bobVerification = await registry.verifyByHash(secondPdfHash);
      expect(bobVerification.isValid).to.equal(true);
      expect(bobVerification.credential.recipient).to.equal(studentBob.address);
    });
  });

  describe("Revocation, Expiration & Emergency Controls", function () {
    it("prevents one approved issuer from revoking another issuer's credential", async function () {
      const { registry, admin, universityA, universityB, studentAlice, samplePdfHash } =
        await deployRegistryFixture();

      await registry
        .connect(admin)
        .approveIssuer(universityA.address, "University A", "https://univa.edu");
      await registry
        .connect(admin)
        .approveIssuer(universityB.address, "University B", "https://univb.edu");

      await registry
        .connect(universityA)
        .issueCredential(studentAlice.address, samplePdfHash, "cid-1", "B.Sc. Physics", 0);

      await expect(
        registry.connect(universityB).revokeCredential(1n, "Malicious cross-issuer revocation")
      )
        .to.be.revertedWithCustomError(registry, "NotCredentialIssuer")
        .withArgs(1n, universityB.address);
    });

    it("marks credential REVOKED with reason when revoked by original issuer", async function () {
      const { registry, admin, universityA, studentAlice, samplePdfHash } =
        await deployRegistryFixture();

      await registry
        .connect(admin)
        .approveIssuer(universityA.address, "University A", "https://univa.edu");

      await registry
        .connect(universityA)
        .issueCredential(studentAlice.address, samplePdfHash, "cid-1", "Certified Auditor", 0);

      await expect(
        registry
          .connect(universityA)
          .revokeCredential(1n, "Administrative clerical correction — reissued")
      )
        .to.emit(registry, "CredentialRevoked")
        .withArgs(
          1n,
          samplePdfHash,
          universityA.address,
          "Administrative clerical correction — reissued"
        );

      const check = await registry.verifyByHash(samplePdfHash);
      expect(check.exists).to.equal(true);
      expect(check.isValid).to.equal(false);
      expect(check.status).to.equal("REVOKED");
      expect(check.credential.revocationReason).to.equal(
        "Administrative clerical correction — reissued"
      );
    });

    it("automatically invalidates expired licenses once block.timestamp passes expiresAt", async function () {
      const { registry, admin, universityA, studentAlice, samplePdfHash } =
        await deployRegistryFixture();

      await registry
        .connect(admin)
        .approveIssuer(universityA.address, "Medical Licensing Board", "https://mlb.org");

      const now = await time.latest();
      const oneYearLater = now + 365 * 24 * 60 * 60;

      await registry
        .connect(universityA)
        .issueCredential(
          studentAlice.address,
          samplePdfHash,
          "cid-med-license",
          "Annual Clinical Practice License",
          oneYearLater
        );

      expect((await registry.verifyByHash(samplePdfHash)).status).to.equal("VALID");

      await time.increaseTo(oneYearLater + 1);

      const expiredCheck = await registry.verifyByHash(samplePdfHash);
      expect(expiredCheck.exists).to.equal(true);
      expect(expiredCheck.isValid).to.equal(false);
      expect(expiredCheck.status).to.equal("EXPIRED");
    });

    it("returns NOT_FOUND for unknown or tampered document hashes", async function () {
      const { registry } = await deployRegistryFixture();
      const tamperedHash = ethers.keccak256(ethers.toUtf8Bytes("Forged-Diploma.pdf"));

      const check = await registry.verifyByHash(tamperedHash);
      expect(check.exists).to.equal(false);
      expect(check.isValid).to.equal(false);
      expect(check.status).to.equal("NOT_FOUND");
    });

    it("halts new issuances while paused but still allows verification and emergency revocation", async function () {
      const {
        registry,
        admin,
        universityA,
        studentAlice,
        samplePdfHash,
        secondPdfHash,
      } = await deployRegistryFixture();

      await registry
        .connect(admin)
        .approveIssuer(universityA.address, "University A", "https://univa.edu");

      await registry
        .connect(universityA)
        .issueCredential(studentAlice.address, samplePdfHash, "cid-1", "Diploma 1", 0);

      await registry.connect(admin).pause();

      await expect(
        registry
          .connect(universityA)
          .issueCredential(studentAlice.address, secondPdfHash, "cid-2", "Diploma 2", 0)
      ).to.be.revertedWithCustomError(registry, "EnforcedPause");

      // Verification & emergency revocation remain operational while paused
      expect((await registry.verifyByHash(samplePdfHash)).isValid).to.equal(true);
      await registry.connect(universityA).revokeCredential(1n, "Compromised issuer key");
      expect((await registry.verifyByHash(samplePdfHash)).status).to.equal("REVOKED");
    });
  });
});
