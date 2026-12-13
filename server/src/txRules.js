import { ComputeBudgetProgram } from '@solana/web3.js';

export const MAX_PRIORITY_FEE_LAMPORTS = 100_000;
export const SIGNATURE_FEE_LAMPORTS = 5000;

const isComputeBudget = ix => ix.programId.equals(ComputeBudgetProgram.programId);

export const priorityFeeLamports = tx => {
  let units = 200_000;
  let microLamports = 0n;
  for (const ix of tx.instructions.filter(isComputeBudget)) {
    if (ix.data[0] === 2) units = ix.data.readUInt32LE(1);
    if (ix.data[0] === 3) microLamports = ix.data.readBigUInt64LE(1);
  }
  return Number((BigInt(units) * microLamports + 999_999n) / 1_000_000n);
};

export const onlyComputeBudgetChanged = (before, after) => {
  if (!after.feePayer?.equals(before.feePayer) || after.recentBlockhash !== before.recentBlockhash) return false;
  const a = before.instructions.filter(ix => !isComputeBudget(ix));
  const b = after.instructions.filter(ix => !isComputeBudget(ix));
  return (
    a.length === b.length &&
    a.every(
      (ix, i) =>
        ix.programId.equals(b[i].programId) &&
        ix.data.equals(b[i].data) &&
        ix.keys.length === b[i].keys.length &&
        ix.keys.every(
          (k, j) => k.pubkey.equals(b[i].keys[j].pubkey) && k.isSigner === b[i].keys[j].isSigner && k.isWritable === b[i].keys[j].isWritable,
        ),
    )
  );
};

export const toBase64 = tx => tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64');
