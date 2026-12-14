import { writeFileSync } from 'node:fs';
import {
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import { ComputeBudgetProgram, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';

const OUT = new URL('../../mobile/src/utils/swapCheck/fixtures.json', import.meta.url);
const MEMO = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
const WSOL = 'So11111111111111111111111111111111111111112';

const key = n => Keypair.fromSeed(new Uint8Array(32).fill(n)).publicKey;
const maker = key(1);
const taker = key(2);
const attacker = key(3);
const giveMint = key(4);
const getMint = key(5);
const blockhash = key(6).toBase58();
const GIVE_RAW = 100_000_000n;
const GET_RAW = 830_000n;

const ata = (owner, mint, program = TOKEN_PROGRAM_ID) => getAssociatedTokenAddressSync(mint, owner, true, program);
const transfer = (from, to, mint, raw, program = TOKEN_PROGRAM_ID) =>
  createTransferCheckedInstruction(ata(from, mint, program), mint, ata(to, mint, program), from, raw, 6, [], program);
const createAta = (payer, owner, mint) => createAssociatedTokenAccountIdempotentInstruction(payer, ata(owner, mint), owner, mint);
const memo = new TransactionInstruction({ programId: MEMO, keys: [], data: Buffer.from('TapSwap fixture') });

const build = ({ payer = taker, give, get, extra = [], ataPayer = taker }) => {
  const tx = new Transaction({ feePayer: payer, recentBlockhash: blockhash });
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }));
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000 }));
  tx.add(createAta(ataPayer, maker, getMint));
  if (give) tx.add(give);
  if (get) tx.add(get);
  tx.add(memo);
  for (const ix of extra) tx.add(ix);
  return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64');
};

const giveLeg = transfer(maker, taker, giveMint, GIVE_RAW);
const getLeg = transfer(taker, maker, getMint, GET_RAW);

const fixtures = {
  maker: maker.toBase58(),
  taker: taker.toBase58(),
  attacker: attacker.toBase58(),
  give: { mint: giveMint.toBase58(), raw: GIVE_RAW.toString() },
  get: { mint: getMint.toBase58(), raw: GET_RAW.toString() },
  solGet: { mint: WSOL, raw: '50000000' },
  tx: {
    good: build({ give: giveLeg, get: getLeg }),
    token2022: build({ give: transfer(maker, taker, giveMint, GIVE_RAW, TOKEN_2022_PROGRAM_ID), get: getLeg }),
    solGet: build({ give: giveLeg, get: SystemProgram.transfer({ fromPubkey: taker, toPubkey: maker, lamports: 50_000_000 }) }),
    makerPaysFee: build({ payer: maker, give: giveLeg, get: getLeg }),
    wrongGiveAmount: build({ give: transfer(maker, taker, giveMint, GIVE_RAW - 1n), get: getLeg }),
    missingGet: build({ give: giveLeg }),
    duplicateGet: build({ give: giveLeg, get: getLeg, extra: [getLeg] }),
    extraTransfer: build({ give: giveLeg, get: getLeg, extra: [transfer(taker, attacker, getMint, 1n)] }),
    solDrain: build({ give: giveLeg, get: getLeg, extra: [SystemProgram.transfer({ fromPubkey: taker, toPubkey: attacker, lamports: 1_000_000 })] }),
    unknownProgram: build({ give: giveLeg, get: getLeg, extra: [new TransactionInstruction({ programId: attacker, keys: [], data: Buffer.from([1]) })] }),
    makerPaysAta: build({ give: giveLeg, get: getLeg, ataPayer: maker }),
    ataForStranger: build({ give: giveLeg, get: getLeg, extra: [createAta(taker, attacker, getMint)] }),
  },
};

writeFileSync(OUT, `${JSON.stringify(fixtures, null, 2)}\n`);
console.log(`Wrote ${Object.keys(fixtures.tx).length} transactions to ${OUT.pathname}`);
