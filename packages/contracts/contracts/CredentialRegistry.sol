// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title CredentialRegistry
 * @notice Tamper-evident academic & professional credential registry.
 * @dev Anchors cryptographic document hashes (Keccak-256 / SHA-256) and IPFS metadata CIDs
 *      on-chain with role-based issuer governance, expiration checks, and auditable revocation.
 */
contract CredentialRegistry is AccessControl, Pausable {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");
    uint256 public constant MAX_BATCH_SIZE = 50;

    // -------------------------------------------------------------------------
    // Custom Errors (Gas-optimized over revert strings)
    // -------------------------------------------------------------------------
    error InvalidAddress();
    error InvalidDocumentHash();
    error EmptyField();
    error InvalidExpirationTimestamp();
    error IssuerAlreadyApproved(address issuer);
    error IssuerNotApproved(address issuer);
    error DuplicateDocumentHash(bytes32 documentHash, uint256 existingCredentialId);
    error CredentialNotFound(uint256 credentialId);
    error CredentialAlreadyRevoked(uint256 credentialId);
    error NotCredentialIssuer(uint256 credentialId, address caller);
    error ArrayLengthMismatch();
    error BatchSizeExceeded(uint256 provided, uint256 maxAllowed);

    // -------------------------------------------------------------------------
    // Data Structures (Packed storage slots where applicable)
    // -------------------------------------------------------------------------
    struct IssuerProfile {
        string name;
        string websiteUri;
        bool active;
        bool pendingRequest;
        uint64 registeredAt;
        uint64 approvedAt;
    }

    struct Credential {
        uint256 id;
        bytes32 documentHash;
        address issuer; // 20 bytes + uint64 issuedAt (8 bytes) = 28 bytes (Slot 3)
        uint64 issuedAt;
        address recipient; // 20 bytes + uint64 expiresAt (8 bytes) + bool revoked (1 byte) = 29 bytes (Slot 4)
        uint64 expiresAt;
        bool revoked;
        uint64 revokedAt;
        string credentialTitle;
        string ipfsCid;
        string revocationReason;
    }

    // -------------------------------------------------------------------------
    // State Variables
    // -------------------------------------------------------------------------
    uint256 public totalCredentials;
    uint256 public totalIssuers;

    mapping(address => IssuerProfile) private _issuers;
    mapping(address => bool) private _knownIssuerAddress;
    address[] private _issuerDirectory;

    mapping(uint256 => Credential) private _credentials;
    mapping(bytes32 => uint256) private _hashToCredentialId;
    mapping(address => uint256[]) private _recipientCredentials;
    mapping(address => uint256[]) private _issuerCredentials;

    // -------------------------------------------------------------------------
    // Events (Indexed for off-chain UI dynamic history & audit logs)
    // -------------------------------------------------------------------------
    event IssuerRegistrationRequested(
        address indexed applicant,
        string name,
        string websiteUri
    );

    event IssuerApproved(
        address indexed issuer,
        string name,
        string websiteUri,
        address indexed approvedBy
    );

    event IssuerDeactivated(
        address indexed issuer,
        address indexed deactivatedBy
    );

    event CredentialIssued(
        uint256 indexed credentialId,
        bytes32 indexed documentHash,
        address indexed issuer,
        address recipient,
        string credentialTitle,
        string ipfsCid,
        uint64 expiresAt
    );

    event CredentialRevoked(
        uint256 indexed credentialId,
        bytes32 indexed documentHash,
        address indexed revokedBy,
        string reason
    );

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------
    constructor(address initialAdmin) {
        if (initialAdmin == address(0)) revert InvalidAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);
    }

    // -------------------------------------------------------------------------
    // Issuer Governance & Role Management
    // -------------------------------------------------------------------------

    /**
     * @notice Submit an on-chain request for an institution wallet to receive ISSUER_ROLE.
     */
    function requestIssuerRegistration(
        string calldata name,
        string calldata websiteUri
    ) external whenNotPaused {
        if (bytes(name).length == 0) revert EmptyField();
        IssuerProfile storage profile = _issuers[msg.sender];
        if (profile.active) revert IssuerAlreadyApproved(msg.sender);

        if (!_knownIssuerAddress[msg.sender]) {
            _knownIssuerAddress[msg.sender] = true;
            _issuerDirectory.push(msg.sender);
        }

        profile.name = name;
        profile.websiteUri = websiteUri;
        profile.pendingRequest = true;
        profile.registeredAt = uint64(block.timestamp);

        emit IssuerRegistrationRequested(msg.sender, name, websiteUri);
    }

    /**
     * @notice Approve an institution and grant ISSUER_ROLE. Restricted to DEFAULT_ADMIN_ROLE.
     */
    function approveIssuer(
        address issuer,
        string calldata name,
        string calldata websiteUri
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (issuer == address(0)) revert InvalidAddress();
        if (bytes(name).length == 0) revert EmptyField();

        IssuerProfile storage profile = _issuers[issuer];
        if (!profile.active) {
            totalIssuers += 1;
        }

        if (!_knownIssuerAddress[issuer]) {
            _knownIssuerAddress[issuer] = true;
            _issuerDirectory.push(issuer);
        }

        profile.name = name;
        profile.websiteUri = websiteUri;
        profile.active = true;
        profile.pendingRequest = false;
        if (profile.registeredAt == 0) {
            profile.registeredAt = uint64(block.timestamp);
        }
        profile.approvedAt = uint64(block.timestamp);

        _grantRole(ISSUER_ROLE, issuer);
        emit IssuerApproved(issuer, name, websiteUri, msg.sender);
    }

    /**
     * @notice Deactivate an institution and revoke ISSUER_ROLE. Previously issued credentials
     *         remain verifiable unless individually revoked.
     */
    function deactivateIssuer(address issuer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        IssuerProfile storage profile = _issuers[issuer];
        if (!profile.active) revert IssuerNotApproved(issuer);

        profile.active = false;
        totalIssuers -= 1;

        _revokeRole(ISSUER_ROLE, issuer);
        emit IssuerDeactivated(issuer, msg.sender);
    }

    // -------------------------------------------------------------------------
    // Credential Issuance & Revocation
    // -------------------------------------------------------------------------

    /**
     * @notice Anchor a single verifiable credential on-chain.
     * @param recipient Graduate or credential holder wallet address.
     * @param documentHash Cryptographic hash (Keccak-256 / SHA-256) of the off-chain file.
     * @param ipfsCid IPFS Content Identifier for off-chain badge & metadata JSON.
     * @param credentialTitle Concise human-readable title (e.g., "B.Sc. Computer Science").
     * @param expiresAt Unix timestamp for expiration, or 0 if permanent.
     */
    function issueCredential(
        address recipient,
        bytes32 documentHash,
        string calldata ipfsCid,
        string calldata credentialTitle,
        uint64 expiresAt
    ) external onlyRole(ISSUER_ROLE) whenNotPaused returns (uint256 credentialId) {

        // Validate certificate title
        require(
            bytes(credentialTitle).length > 0,
            "Credential title cannot be empty"
        );
        credentialId = _issueSingle(
            recipient,
            documentHash,
            ipfsCid,
            credentialTitle,
            expiresAt
        );
    }

    /**
     * @notice Batch-issue up to MAX_BATCH_SIZE (50) credentials in one transaction.
     */
    function batchIssueCredentials(
        address[] calldata recipients,
        bytes32[] calldata documentHashes,
        string[] calldata ipfsCids,
        string[] calldata credentialTitles,
        uint64 expiresAt
    ) external onlyRole(ISSUER_ROLE) whenNotPaused returns (uint256[] memory credentialIds) {
        uint256 count = recipients.length;
        if (
            count == 0 ||
            count != documentHashes.length ||
            count != ipfsCids.length ||
            count != credentialTitles.length
        ) {
            revert ArrayLengthMismatch();
        }
        if (count > MAX_BATCH_SIZE) {
            revert BatchSizeExceeded(count, MAX_BATCH_SIZE);
        }

        credentialIds = new uint256[](count);
        for (uint256 i = 0; i < count; ++i) {
            credentialIds[i] = _issueSingle(
                recipients[i],
                documentHashes[i],
                ipfsCids[i],
                credentialTitles[i],
                expiresAt
            );
        }
    }

    /**
     * @notice Revoke a previously issued credential with an auditable reason.
     *         Only callable by the original issuing institution or DEFAULT_ADMIN_ROLE.
     *         Intentionally remains callable while paused for emergency incident response.
     */
    function revokeCredential(uint256 credentialId, string calldata reason) external {
        Credential storage cred = _credentials[credentialId];
        if (cred.id == 0) revert CredentialNotFound(credentialId);
        if (cred.revoked) revert CredentialAlreadyRevoked(credentialId);
        if (bytes(reason).length == 0) revert EmptyField();

        bool isOriginalIssuer = cred.issuer == msg.sender;
        bool isAdmin = hasRole(DEFAULT_ADMIN_ROLE, msg.sender);
        if (!isOriginalIssuer && !isAdmin) {
            revert NotCredentialIssuer(credentialId, msg.sender);
        }

        cred.revoked = true;
        cred.revokedAt = uint64(block.timestamp);
        cred.revocationReason = reason;

        emit CredentialRevoked(credentialId, cred.documentHash, msg.sender, reason);
    }

    // -------------------------------------------------------------------------
    // Emergency Circuit Breaker
    // -------------------------------------------------------------------------

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    // -------------------------------------------------------------------------
    // Public Verification & Portfolio Read Functions
    // -------------------------------------------------------------------------

    /**
     * @notice Trustlessly verify a credential using its cryptographic document hash.
     */
    function verifyByHash(
        bytes32 documentHash
    )
        external
        view
        returns (
            bool exists,
            bool isValid,
            string memory status,
            Credential memory credential,
            IssuerProfile memory issuerProfile
        )
    {
        uint256 credentialId = _hashToCredentialId[documentHash];
        return _evaluateCredential(credentialId);
    }

    /**
     * @notice Verify a credential by its sequential on-chain ID.
     */
    function verifyById(
        uint256 credentialId
    )
        external
        view
        returns (
            bool exists,
            bool isValid,
            string memory status,
            Credential memory credential,
            IssuerProfile memory issuerProfile
        )
    {
        return _evaluateCredential(credentialId);
    }

    function getCredential(uint256 credentialId) external view returns (Credential memory) {
        if (_credentials[credentialId].id == 0) revert CredentialNotFound(credentialId);
        return _credentials[credentialId];
    }

    function getIssuer(address issuer) external view returns (IssuerProfile memory) {
        return _issuers[issuer];
    }

    function getAllIssuerAddresses() external view returns (address[] memory) {
        return _issuerDirectory;
    }

    function getRecipientCredentialIds(
        address recipient
    ) external view returns (uint256[] memory) {
        return _recipientCredentials[recipient];
    }

    function getIssuerCredentialIds(address issuer) external view returns (uint256[] memory) {
        return _issuerCredentials[issuer];
    }

    // -------------------------------------------------------------------------
    // Internal Helpers
    // -------------------------------------------------------------------------

    function _issueSingle(
        address recipient,
        bytes32 documentHash,
        string calldata ipfsCid,
        string calldata credentialTitle,
        uint64 expiresAt
    ) internal returns (uint256 credentialId) {
        if (recipient == address(0)) revert InvalidAddress();
        if (documentHash == bytes32(0)) revert InvalidDocumentHash();
        if (bytes(ipfsCid).length == 0 || bytes(credentialTitle).length == 0) {
            revert EmptyField();
        }
        if (expiresAt != 0 && expiresAt <= block.timestamp) {
            revert InvalidExpirationTimestamp();
        }

        uint256 existingId = _hashToCredentialId[documentHash];
        if (existingId != 0) {
            revert DuplicateDocumentHash(documentHash, existingId);
        }

        credentialId = ++totalCredentials;

        _credentials[credentialId] = Credential({
            id: credentialId,
            documentHash: documentHash,
            issuer: msg.sender,
            issuedAt: uint64(block.timestamp),
            recipient: recipient,
            expiresAt: expiresAt,
            revoked: false,
            revokedAt: 0,
            credentialTitle: credentialTitle,
            ipfsCid: ipfsCid,
            revocationReason: ""
        });

        _hashToCredentialId[documentHash] = credentialId;
        _recipientCredentials[recipient].push(credentialId);
        _issuerCredentials[msg.sender].push(credentialId);

        emit CredentialIssued(
            credentialId,
            documentHash,
            msg.sender,
            recipient,
            credentialTitle,
            ipfsCid,
            expiresAt
        );
    }

    function _evaluateCredential(
        uint256 credentialId
    )
        internal
        view
        returns (
            bool exists,
            bool isValid,
            string memory status,
            Credential memory credential,
            IssuerProfile memory issuerProfile
        )
    {
        if (credentialId == 0 || _credentials[credentialId].id == 0) {
            return (false, false, "NOT_FOUND", credential, issuerProfile);
        }

        credential = _credentials[credentialId];
        issuerProfile = _issuers[credential.issuer];
        exists = true;

        if (credential.revoked) {
            return (true, false, "REVOKED", credential, issuerProfile);
        }

        // Check whether the credential has expired
        if (
            credential.expiresAt != 0 &&
            block.timestamp >= credential.expiresAt
        ) {
            return (true, false, "EXPIRED", credential, issuerProfile);
        }
}
