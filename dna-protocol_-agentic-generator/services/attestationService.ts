
import {
    getCreateCredentialInstruction,
    getCreateSchemaInstruction,
    getCreateAttestationInstruction,
    serializeAttestationData,
} from "../sas-client";
import {
    deriveCredentialPda,
    deriveSchemaPda,
    deriveAttestationPda,
} from "../sas-client";
import {
    generateKeyPairSigner,
    createSolanaClient,
    address,
} from "gill";
import { Buffer } from 'buffer';

export const ATTESTATION_CONFIG = {
    CLUSTER_OR_RPC: 'https://api.devnet.solana.com',
    CREDENTIAL_NAME: 'DNA-PROTOCOL-V1',
    SCHEMA_NAME: 'DNA-ANALYSIS-PROOF',
    SCHEMA_LAYOUT: Buffer.from([12, 0, 0, 12]), // hash (string), gc_content (u8), utility (u8), model (string)
    SCHEMA_FIELDS: ["hash", "gc_content", "utility", "model"],
    SCHEMA_VERSION: 1,
    SCHEMA_DESCRIPTION: 'Verified DNA Sequence Generation and Analysis Proof'
};

export async function createDnaAttestation(
    payer: any,
    userAddress: string,
    dnaData: { hash: string, gc_content: number, utility: number, model: string }
) {
    const client = createSolanaClient({ urlOrMoniker: ATTESTATION_CONFIG.CLUSTER_OR_RPC });

    // 1. Derive PDAs
    const [credentialPda] = await deriveCredentialPda({
        authority: payer.address,
        name: ATTESTATION_CONFIG.CREDENTIAL_NAME
    });

    const [schemaPda] = await deriveSchemaPda({
        credential: credentialPda,
        name: ATTESTATION_CONFIG.SCHEMA_NAME,
        version: ATTESTATION_CONFIG.SCHEMA_VERSION
    });

    const [attestationPda] = await deriveAttestationPda({
        credential: credentialPda,
        schema: schemaPda,
        nonce: address(userAddress)
    });

    console.log("Derived Attestation PDAs:", {
        credential: credentialPda,
        schema: schemaPda,
        attestation: attestationPda
    });

    // In a real application, we would check if these accounts exist on-chain
    // and issue the attestation instruction if we have signer authority.

    return {
        credentialPda,
        schemaPda,
        attestationPda
    };
}
