// Devnet signing test for the two-signer swap (draft §5.1), with the demo wallet as the other party.
// Remove once the real swap flow works.
import bs58 from 'bs58';
import { PublicKey, Transaction, TransactionExpiredBlockheightExceededError, TransactionInstruction } from '@solana/web3.js';
import { getConnection, getDemoWallet } from './solana.js';

const MEMO_PROGRAM = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
const TEST_TTL_MS = 5 * 60 * 1000;
const FEE_LAMPORTS = 2 * 5000;
// The app matches these texts (mobile/src/utils/errors).
const NO_SOL_USER = 'Your wallet has no devnet SOL to pay the fee';
const NO_SOL_DEMO = 'The demo wallet has no devnet SOL to pay the fee';
const NOT_LANDED = 'The transaction never reached devnet';
const WALLET_SEND_WAIT_MS = 20 * 1000;
const tests = new Map();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const fail = message => Object.assign(new Error(message), { status: 400 });
const toBase64 = tx => tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64');

const prune = () => {
  const now = Date.now();
  for (const [id, t] of tests) if (now - t.createdAt > TEST_TTL_MS) tests.delete(id);
};

export const startSigningTest = async ({ wallet, role }) => {
  const demo = getDemoWallet();
  if (!demo) throw fail('Demo wallet not set up: run npm run demo-wallet in server/');
  if (!['maker', 'taker'].includes(role)) throw fail('role must be maker or taker');
  let user;
  try {
    user = new PublicKey(wallet);
  } catch {
    throw fail('Invalid wallet address');
  }
  prune();

  const id = crypto.randomUUID().slice(0, 8);
  const feePayer = role === 'maker' ? demo.publicKey : user;
  if ((await getConnection().getBalance(feePayer)) < FEE_LAMPORTS) {
    throw fail(role === 'maker' ? NO_SOL_DEMO : NO_SOL_USER);
  }
  const { blockhash, lastValidBlockHeight } = await getConnection().getLatestBlockhash();
  const tx = new Transaction({ feePayer, blockhash, lastValidBlockHeight }).add(
    new TransactionInstruction({
      programId: MEMO_PROGRAM,
      keys: [
        { pubkey: user, isSigner: true, isWritable: false },
        { pubkey: demo.publicKey, isSigner: true, isWritable: false },
      ],
      data: Buffer.from(`TapSwap signing test ${role} ${id}`),
    }),
  );
  if (role === 'taker') tx.partialSign(demo);

  tests.set(id, {
    role,
    wallet: user,
    message: tx.serializeMessage().toString('base64'),
    transaction: toBase64(tx),
    blockhash,
    lastValidBlockHeight,
    createdAt: Date.now(),
  });
  console.log(`[signing test ${id}] ${role} for ${user.toBase58()}`);
  return { id, role, transaction: toBase64(tx), feePayer: feePayer.toBase58() };
};

const waitForStatus = async (connection, signature, ms) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(2000)) {
    const [status] = (await connection.getSignatureStatuses([signature])).value;
    if (status) return status;
  }
  return null;
};

export const finishSigningTest = async (id, body) => {
  const test = tests.get(id);
  if (!test) throw fail('Unknown or expired test; start again');
  tests.delete(id);
  const connection = getConnection();

  if (test.role === 'maker') {
    if (!body.transaction) throw fail('transaction is required');
    const tx = Transaction.from(Buffer.from(body.transaction, 'base64'));
    if (tx.serializeMessage().toString('base64') !== test.message) {
      throw fail('The wallet changed the transaction while signing (maker path breaks)');
    }
    const userSig = tx.signatures.find(s => s.publicKey.equals(test.wallet))?.signature;
    if (!userSig) throw fail('The wallet returned the transaction without its signature');
    tx.partialSign(getDemoWallet());
    if (!tx.verifySignatures()) throw fail('A signature does not verify');
    const signature = await connection.sendRawTransaction(tx.serialize());
    const result = await connection.confirmTransaction(
      { signature, blockhash: test.blockhash, lastValidBlockHeight: test.lastValidBlockHeight },
      'confirmed',
    );
    if (result.value.err) throw fail(`Transaction failed on chain: ${JSON.stringify(result.value.err)}`);
    console.log(`[signing test ${id}] maker OK ${signature}`);
    return { ok: true, signature, sentBy: 'server' };
  }

  if (!body.signature) throw fail('signature is required');
  const { signature } = body;
  let sigBytes;
  try {
    sigBytes = Buffer.from(bs58.decode(signature));
  } catch {
    throw fail('Invalid signature');
  }
  if (sigBytes.length !== 64) throw fail('Invalid signature');

  const tx = Transaction.from(Buffer.from(test.transaction, 'base64'));
  tx.addSignature(test.wallet, sigBytes);
  if (!tx.verifySignatures()) throw fail('The wallet changed the transaction while signing (taker path breaks)');

  // Fake Wallet only simulates sending, so if the wallet's send doesn't show up, the server sends it.
  let sentBy = 'wallet';
  let status = await waitForStatus(connection, signature, WALLET_SEND_WAIT_MS);
  if (!status) {
    sentBy = 'server';
    console.log(`[signing test ${id}] wallet's send not seen on devnet; server sends it`);
    try {
      await connection.sendRawTransaction(tx.serialize());
    } catch (e) {
      if (!/already been processed/i.test(e.message)) throw e;
    }
    try {
      status = (
        await connection.confirmTransaction(
          { signature, blockhash: test.blockhash, lastValidBlockHeight: test.lastValidBlockHeight },
          'confirmed',
        )
      ).value;
    } catch (e) {
      if (!(e instanceof TransactionExpiredBlockheightExceededError)) throw e;
      const balance = await connection.getBalance(test.wallet);
      throw fail(balance < FEE_LAMPORTS ? NO_SOL_USER : `${NOT_LANDED}. Check that the wallet is set to devnet.`);
    }
  }
  if (status.err) throw fail(`Transaction failed on chain: ${JSON.stringify(status.err)}`);
  console.log(`[signing test ${id}] taker OK (sent by ${sentBy}) ${signature}`);
  return { ok: true, signature, sentBy };
};
