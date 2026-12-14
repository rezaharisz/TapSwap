import fixtures from './fixtures.json';
import { checkSwap, decodeTransaction } from '.';

const { maker, taker, give, get, solGet, tx } = fixtures;
const expected = { maker, taker, give, get };

describe('decodeTransaction', () => {
  it('reads signers, fee payer and instructions', () => {
    const decoded = decodeTransaction(tx.good);
    expect(decoded.signers).toBe(2);
    expect(decoded.keys[0]).toBe(taker);
    expect(decoded.keys.slice(0, 2)).toEqual(expect.arrayContaining([maker, taker]));
    expect(decoded.instructions).toHaveLength(6);
  });
});

describe('checkSwap', () => {
  it('accepts the swap exactly as shown', () => {
    expect(checkSwap(tx.good, expected)).toEqual([]);
  });

  it('accepts a Token-2022 transfer', () => {
    expect(checkSwap(tx.token2022, expected)).toEqual([]);
  });

  it('accepts SOL as one side', () => {
    expect(checkSwap(tx.solGet, { ...expected, get: solGet })).toEqual([]);
  });

  it('refuses when the maker pays the fee', () => {
    expect(checkSwap(tx.makerPaysFee, expected)).toContain('the fee payer is not the taker');
  });

  it('refuses a different amount than shown', () => {
    const problems = checkSwap(tx.wrongGiveAmount, expected);
    expect(problems.some(p => p.startsWith('unexpected transfer of 99999999'))).toBe(true);
    expect(problems.some(p => p.includes(`found 0`))).toBe(true);
  });

  it('refuses when one side is missing', () => {
    expect(checkSwap(tx.missingGet, expected)).toContain(`expected one transfer of ${get.raw} ${get.mint} from ${taker}, found 0`);
  });

  it('refuses the same transfer twice', () => {
    expect(checkSwap(tx.duplicateGet, expected)).toContain(`expected one transfer of ${get.raw} ${get.mint} from ${taker}, found 2`);
  });

  it('refuses an extra token transfer to someone else', () => {
    expect(checkSwap(tx.extraTransfer, expected).some(p => p.startsWith('unexpected transfer of 1 '))).toBe(true);
  });

  it('refuses an extra SOL transfer', () => {
    expect(checkSwap(tx.solDrain, expected)).toContain(`unexpected system instruction from ${taker}`);
  });

  it('refuses an unknown program', () => {
    expect(checkSwap(tx.unknownProgram, expected)).toContain(`unexpected program ${fixtures.attacker}`);
  });

  it('refuses a token account paid by the maker or owned by a stranger', () => {
    expect(checkSwap(tx.makerPaysAta, expected)).toContain('unexpected token account creation');
    expect(checkSwap(tx.ataForStranger, expected)).toContain('unexpected token account creation');
  });

  it('refuses when the roles are swapped', () => {
    const problems = checkSwap(tx.good, { ...expected, maker: taker, taker: maker });
    expect(problems).toContain('the fee payer is not the taker');
    expect(problems.length).toBeGreaterThan(1);
  });

  it('never accepts something that is not a transaction', () => {
    for (const junk of ['', 'gA==', 'AAAA', 'not base64 at all', tx.good.slice(0, 40)]) {
      expect(checkSwap(junk, expected).length).toBeGreaterThan(0);
    }
  });
});
