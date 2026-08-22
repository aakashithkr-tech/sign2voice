// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title RecordRegistry
/// @notice Minimal append-only registry that lets Sign2Voice's backend prove
///         a communication/service record existed, unmodified, at a given
///         time — without ever storing the record's content on-chain. Only
///         its keccak256 hash is recorded.
/// @dev ABI matches backend/src/services/blockchain.service.ts exactly:
///      recordHash(bytes32), verifyRecord(bytes32) -> (bool, uint256),
///      event RecordRegistered(bytes32 indexed, uint256, address indexed).
///      If you change this contract, update that ABI to match.
contract RecordRegistry {
    struct Record {
        bool exists;
        uint256 timestamp;
        address sender;
    }

    mapping(bytes32 => Record) private records;

    event RecordRegistered(bytes32 indexed hash, uint256 timestamp, address indexed sender);

    error RecordAlreadyExists(bytes32 hash);

    /// @notice Registers a hash on-chain. Reverts if already recorded —
    ///         the registry is append-only and a given hash should only
    ///         ever be timestamped once.
    /// @param hash keccak256 hash of the off-chain record.
    function recordHash(bytes32 hash) external {
        if (records[hash].exists) {
            revert RecordAlreadyExists(hash);
        }

        records[hash] = Record({exists: true, timestamp: block.timestamp, sender: msg.sender});

        emit RecordRegistered(hash, block.timestamp, msg.sender);
    }

    /// @notice Looks up whether a hash has been recorded.
    /// @param hash keccak256 hash to look up.
    /// @return verified Whether this hash has been recorded.
    /// @return timestamp Unix timestamp it was recorded at (0 if not found).
    function verifyRecord(bytes32 hash) external view returns (bool verified, uint256 timestamp) {
        Record storage record = records[hash];
        return (record.exists, record.timestamp);
    }
}
