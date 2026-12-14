import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ComputeBudgetProgram, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import { MAX_PRIORITY_FEE_LAMPORTS, onlyComputeBudgetChanged, priorityFeeLamports, toBase64 } from '../src/txRules.js';

const MEMO = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
const taker = Keypair.fromSeed(new Uint8Array(32).fill(1)).publicKey;
const maker = Keypair.fromSeed(new Uint8Array(32).fill(2)).publicKey;
const blockhash = Keypair.fromSeed(new Uint8Array(32).fill(3)).publicKey.toBase58();

const swapTx = ({ units = 200_000, microLamports = 1_000, payer = taker, hash = blockhash, extra = [] } = {}) => {
  const tx = new Transaction({ feePayer: payer, recentBlockhash: hash });
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units }));
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports }));
  tx.add(SystemProgram.transfer({ fromPubkey: maker, toPubkey: taker, lamports: 1_000 }));
  tx.add(new TransactionInstruction({ programId: MEMO, keys: [], data: Buffer.from('TapSwap test') }));
  for (const ix of extra) tx.add(ix);
  return tx;
};

test('priorityFeeLamports: units times price, rounded up', () => {
  assert.equal(priorityFeeLamports(swapTx({ units: 200_000, microLamports: 1_000 })), 200);
  assert.equal(priorityFeeLamports(swapTx({ units: 300_000, microLamports: 1 })), 1);
  assert.equal(priorityFeeLamports(swapTx({ units: 100_000, microLamports: 0 })), 0);
});

test('priorityFeeLamports: defaults to 200,000 units without a limit instruction', () => {
  const tx = new Transaction({ feePayer: taker, recentBlockhash: blockhash });
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 5_000 }));
  assert.equal(priorityFeeLamports(tx), 1_000);
});

test('a big fee from the wallet is above the cap', () => {
  assert.ok(priorityFeeLamports(swapTx({ units: 400_000, microLamports: 1_000_000 })) > MAX_PRIORITY_FEE_LAMPORTS);
});

test('onlyComputeBudgetChanged: a new priority fee is accepted', () => {
  assert.equal(onlyComputeBudgetChanged(swapTx(), swapTx({ microLamports: 50_000 })), true);
  assert.equal(onlyComputeBudgetChanged(swapTx(), swapTx()), true);
});

test('onlyComputeBudgetChanged: an added instruction is refused', () => {
  const drain = SystemProgram.transfer({ fromPubkey: taker, toPubkey: Keypair.generate().publicKey, lamports: 1_000_000 });
  assert.equal(onlyComputeBudgetChanged(swapTx(), swapTx({ extra: [drain] })), false);
});

test('onlyComputeBudgetChanged: a changed fee payer or blockhash is refused', () => {
  assert.equal(onlyComputeBudgetChanged(swapTx(), swapTx({ payer: maker })), false);
  assert.equal(onlyComputeBudgetChanged(swapTx(), swapTx({ hash: Keypair.generate().publicKey.toBase58() })), false);
});

test('onlyComputeBudgetChanged: a changed amount or receiver is refused', () => {
  const changed = (lamports, toPubkey) => {
    const tx = new Transaction({ feePayer: taker, recentBlockhash: blockhash });
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 }));
    tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000 }));
    tx.add(SystemProgram.transfer({ fromPubkey: maker, toPubkey, lamports }));
    tx.add(new TransactionInstruction({ programId: MEMO, keys: [], data: Buffer.from('TapSwap test') }));
    return tx;
  };
  assert.equal(onlyComputeBudgetChanged(swapTx(), changed(2_000, taker)), false);
  assert.equal(onlyComputeBudgetChanged(swapTx(), changed(1_000, Keypair.generate().publicKey)), false);
});

test('toBase64 serializes an unsigned transaction', () => {
  const back = Transaction.from(Buffer.from(toBase64(swapTx()), 'base64'));
  assert.equal(back.feePayer.toBase58(), taker.toBase58());
  assert.equal(back.instructions.length, 4);
});
