import { calculateShopkeeperBill, calculateShopkeeperChange, calculateShopkeeperTarget, matchesShopkeeperPayment, nextShopkeeperChallenge } from './shopkeeper.service';
import { ShopkeeperChallenge, isShopkeeperPack } from '../../core/content.models';
import shopkeeperData from '../../../../public/assets/content/phase2-shopkeeper.json';

const challenge: ShopkeeperChallenge = {
  id: 'change-test', mode: 'change', prompt: 'Give the change.', hint: 'Count on from the price to the amount paid.', explanation: 'Change is what remains after the price is paid.', tendered: 50,
  items: [{ label: 'Mangoes', icon: '🥭', unitPrice: 18, quantity: 1 }],
};

type MutableShopkeeperChallenge = Record<string, unknown>;
interface MutableShopkeeperPack {
  version: number;
  id: string;
  denominations: number[];
  grades: { grade: string; title: string; challenges: MutableShopkeeperChallenge[] }[];
}
function mutablePack(): MutableShopkeeperPack {
  return structuredClone(shopkeeperData) as unknown as MutableShopkeeperPack;
}

describe('ShopkeeperService', () => {
  it('calculates exact bills and customer change as integer rupees', () => {
    expect(calculateShopkeeperBill(challenge)).toBe(18);
    expect(calculateShopkeeperChange(50, 18)).toBe(32);
    expect(calculateShopkeeperTarget(challenge)).toBe(32);
    expect(calculateShopkeeperChange(10, 18)).toBeNull();
  });

  it('adds multi-item bills and applies a whole-percent discount', () => {
    const discounted: ShopkeeperChallenge = {
      id: 'discount-test', mode: 'budget', prompt: 'Build the bill.', hint: 'Add prices, then find the discount.', explanation: 'The discount lowers the bill.', budget: 100, discountPercent: 10,
      items: [{ label: 'Biscuit boxes', icon: '🍪', unitPrice: 40, quantity: 2 }, { label: 'Mango', icon: '🥭', unitPrice: 8, quantity: 1 }],
    };
    expect(calculateShopkeeperBill(discounted)).toBe(79);
    expect(calculateShopkeeperTarget(discounted)).toBe(79);
  });

  it('checks the selected denominations against the required amount', () => {
    expect(matchesShopkeeperPayment(challenge, [20, 10, 2])).toBe(true);
    expect(matchesShopkeeperPayment(challenge, [20, 10])).toBe(false);
  });

  it('advances one challenge at a time and returns null at round end', () => {
    expect(nextShopkeeperChallenge(0, 5)).toBe(1);
    expect(nextShopkeeperChallenge(3, 5)).toBe(4);
    expect(nextShopkeeperChallenge(4, 5)).toBeNull();
  });

  it('validates a seven-grade content pack with five to eight spoiler-safe challenges in each round', () => {
    expect(isShopkeeperPack(shopkeeperData)).toBe(true);
    if (!isShopkeeperPack(shopkeeperData)) return;
    expect(shopkeeperData.grades.map(round => round.grade)).toEqual(['LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5']);
    expect(shopkeeperData.denominations).toEqual([1, 2, 5, 10, 20, 50, 100]);
    expect(shopkeeperData.grades.every(round => round.challenges.length >= 5 && round.challenges.length <= 8)).toBe(true);
  });

  it('rejects duplicate grade bands and duplicate challenge IDs', () => {
    const duplicateGrade = mutablePack();
    duplicateGrade.grades[1].grade = duplicateGrade.grades[0].grade;
    expect(isShopkeeperPack(duplicateGrade)).toBe(false);

    const duplicateId = mutablePack();
    duplicateId.grades[0].challenges[1]['id'] = duplicateId.grades[0].challenges[0]['id'];
    expect(isShopkeeperPack(duplicateId)).toBe(false);
  });

  it.each([
    ['missing hint', (pack: MutableShopkeeperPack) => { delete pack.grades[0].challenges[0]['hint']; }],
    ['empty hint', (pack: MutableShopkeeperPack) => { pack.grades[0].challenges[0]['hint'] = '  '; }],
    ['missing explanation', (pack: MutableShopkeeperPack) => { delete pack.grades[0].challenges[0]['explanation']; }],
    ['empty explanation', (pack: MutableShopkeeperPack) => { pack.grades[0].challenges[0]['explanation'] = ''; }],
  ])('rejects a challenge with an %s', (_label, corrupt) => {
    const pack = mutablePack();
    corrupt(pack);
    expect(isShopkeeperPack(pack)).toBe(false);
  });

  it('rejects missing, duplicate, or unsupported currency denominations', () => {
    const missing = mutablePack(); missing.denominations.pop();
    const duplicate = mutablePack(); duplicate.denominations[0] = duplicate.denominations[1];
    const unsupported = mutablePack(); unsupported.denominations[0] = 3;
    expect(isShopkeeperPack(missing)).toBe(false);
    expect(isShopkeeperPack(duplicate)).toBe(false);
    expect(isShopkeeperPack(unsupported)).toBe(false);
  });

  it.each([
    ['unit price', (challenge: MutableShopkeeperChallenge) => { challenge['unitPrice'] = 2.5; }],
    ['quantity', (challenge: MutableShopkeeperChallenge) => { challenge['quantity'] = 1.5; }],
    ['tendered amount', (challenge: MutableShopkeeperChallenge) => { challenge['tendered'] = 50.5; }],
    ['budget amount', (challenge: MutableShopkeeperChallenge) => { challenge['budget'] = 100.5; }],
    ['discount percentage', (challenge: MutableShopkeeperChallenge) => { challenge['discountPercent'] = 10.5; }],
  ])('rejects fractional %s values', (_label, corrupt) => {
    const pack = mutablePack();
    const candidate = pack.grades.flatMap(round => round.challenges).find(item => item['mode'] === (_label === 'budget amount' || _label === 'discount percentage' ? 'budget' : 'change'))!;
    if (_label === 'unit price' || _label === 'quantity') corrupt((candidate['items'] as MutableShopkeeperChallenge[])[0]);
    else corrupt(candidate);
    expect(isShopkeeperPack(pack)).toBe(false);
  });

  it('rejects invalid change, budget, and discount combinations', () => {
    const invalidChange = mutablePack();
    const change = invalidChange.grades.flatMap(round => round.challenges).find(item => item['mode'] === 'change')!;
    change['tendered'] = (change['items'] as MutableShopkeeperChallenge[]).reduce((sum, item) => sum + Number(item['unitPrice']) * Number(item['quantity']), 0);

    const invalidBudget = mutablePack();
    const budget = invalidBudget.grades.flatMap(round => round.challenges).find(item => item['mode'] === 'budget')!;
    budget['budget'] = 1;

    const invalidDiscount = mutablePack();
    const discount = invalidDiscount.grades.flatMap(round => round.challenges).find(item => item['mode'] === 'budget')!;
    discount['discountPercent'] = 95;

    expect(isShopkeeperPack(invalidChange)).toBe(false);
    expect(isShopkeeperPack(invalidBudget)).toBe(false);
    expect(isShopkeeperPack(invalidDiscount)).toBe(false);
  });
});
