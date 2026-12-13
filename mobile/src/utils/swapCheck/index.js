import { Buffer } from 'buffer';
import bs58 from 'bs58';

const PROGRAMS = {
  computeBudget: 'ComputeBudget111111111111111111111111111111',
  token: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  token2022: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
  associatedToken: 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
  system: '11111111111111111111111111111111',
  memo: 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',
};
const TRANSFER_CHECKED = 12;
const SYSTEM_TRANSFER = 2;
const WSOL = 'So11111111111111111111111111111111111111112';

const readU32LE = (bytes, at) => (bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16)) + bytes[at + 3] * 0x1000000;
const readU64LE = (bytes, at) => {
  let value = 0n;
  for (let i = 7; i >= 0; i -= 1) value = (value << 8n) | BigInt(bytes[at + i]);
  return value;
};

const readCompactU16 = (buf, offset) => {
  let value = 0;
  let size = 0;
  for (;;) {
    const byte = buf[offset + size];
    value |= (byte & 0x7f) << (size * 7);
    size += 1;
    if ((byte & 0x80) === 0) return [value, offset + size];
  }
};

export const decodeTransaction = base64 => {
  const buf = Buffer.from(base64, 'base64');
  let [sigCount, o] = readCompactU16(buf, 0);
  o += sigCount * 64;
  if (buf[o] & 0x80) throw new Error('versioned transactions are not expected');
  const signers = buf[o];
  o += 3;
  let keyCount;
  [keyCount, o] = readCompactU16(buf, o);
  const keys = [];
  for (let i = 0; i < keyCount; i += 1, o += 32) keys.push(bs58.encode(buf.subarray(o, o + 32)));
  o += 32;
  let ixCount;
  [ixCount, o] = readCompactU16(buf, o);
  const instructions = [];
  for (let i = 0; i < ixCount; i += 1) {
    const program = keys[buf[o]];
    o += 1;
    let n;
    [n, o] = readCompactU16(buf, o);
    const accounts = [...buf.subarray(o, o + n)].map(index => keys[index]);
    o += n;
    [n, o] = readCompactU16(buf, o);
    instructions.push({ program, accounts, data: buf.subarray(o, o + n) });
    o += n;
  }
  return { signers, keys, instructions };
};

export const checkSwap = (base64, { maker, taker, give, get }) => {
  let tx;
  try {
    tx = decodeTransaction(base64);
  } catch (e) {
    return [`cannot read the transaction: ${e.message}`];
  }
  const problems = [];
  if (tx.keys[0] !== taker) problems.push('the fee payer is not the taker');
  const signers = tx.keys.slice(0, tx.signers);
  if (signers.length !== 2 || !signers.includes(maker) || !signers.includes(taker)) problems.push('the signers are not the maker and the taker');

  const legs = [
    { from: maker, to: taker, mint: give.mint, raw: BigInt(give.raw), seen: 0 },
    { from: taker, to: maker, mint: get.mint, raw: BigInt(get.raw), seen: 0 },
  ];
  const owners = [maker, taker];

  for (const ix of tx.instructions) {
    switch (ix.program) {
      case PROGRAMS.computeBudget:
      case PROGRAMS.memo:
        break;
      case PROGRAMS.token:
      case PROGRAMS.token2022: {
        if (ix.data[0] !== TRANSFER_CHECKED) {
          problems.push(`unexpected token instruction ${ix.data[0]}`);
          break;
        }
        const [, mint, , owner] = ix.accounts;
        const amount = readU64LE(ix.data, 1);
        const leg = legs.find(l => l.from === owner && l.mint === mint && l.raw === amount);
        if (leg) leg.seen += 1;
        else problems.push(`unexpected transfer of ${amount} ${mint} by ${owner}`);
        break;
      }
      case PROGRAMS.system: {
        const [from, to] = ix.accounts;
        const amount = ix.data.length >= 12 && readU32LE(ix.data, 0) === SYSTEM_TRANSFER ? readU64LE(ix.data, 4) : null;
        const leg = legs.find(l => l.mint === WSOL && l.from === from && l.to === to && l.raw === amount);
        if (leg) leg.seen += 1;
        else problems.push(`unexpected system instruction from ${from}`);
        break;
      }
      case PROGRAMS.associatedToken: {
        const [payer, , owner] = ix.accounts;
        if (payer !== taker || !owners.includes(owner)) problems.push('unexpected token account creation');
        break;
      }
      default:
        problems.push(`unexpected program ${ix.program}`);
    }
  }
  for (const leg of legs) {
    if (leg.seen !== 1) problems.push(`expected one transfer of ${leg.raw} ${leg.mint} from ${leg.from}, found ${leg.seen}`);
  }
  return problems;
};
