/** 仕入れ試算、一次判定、サンプル履歴の整合性を確認する。 */
import { describe, expect, it } from 'vitest';
import { calculateProfitSummary, DEMO_PRODUCTS, evaluateRuleBasedScreening, findDemoProduct } from '../demo-data';

const [kettle, charger, controller, storage] = DEMO_PRODUCTS;

describe('calculateProfitSummary', () => {
  it('各手数料と仕入れ額を差し引き、仕入れ額に対するROIを返す', () => {
    expect(calculateProfitSummary(kettle)).toEqual({
      cost: 2200, totalFees: 951, netProfit: 1129, roi: 51.3,
    });
    expect(calculateProfitSummary(kettle, 2800)).toMatchObject({ netProfit: 529, roi: 18.9 });
  });

  it('仕入れ額が0円の場合はROIを空とする', () => {
    expect(calculateProfitSummary(kettle, 0)).toMatchObject({ netProfit: 3329, roi: null });
  });
});

describe('evaluateRuleBasedScreening', () => {
  it('出品可能で利益基準を満たす商品を有望とする', () => {
    expect(evaluateRuleBasedScreening(kettle).verdict).toBe('有望');
  });

  it('出品規制と赤字を除外する', () => {
    expect(evaluateRuleBasedScreening(controller).verdict).toBe('NG除外');
    expect(evaluateRuleBasedScreening(kettle, 3500).verdict).toBe('NG除外');
  });

  it('薄利、競合多数、出品可否不明を要注意とする', () => {
    expect(evaluateRuleBasedScreening(kettle, 3000).verdict).toBe('要注意');
    expect(evaluateRuleBasedScreening(charger, 1500)).toMatchObject({ verdict: '要注意', reason: expect.stringContaining('出品者') });
    expect(evaluateRuleBasedScreening(storage)).toMatchObject({ verdict: '要注意', reason: expect.stringContaining('出品可否') });
  });
});

it('全角コードを検索でき、30日平均が価格履歴と一致する', () => {
  expect(findDemoProduct(' ｂ０ｄｅｍｏ０００１ ')).toBe(kettle);
  expect(kettle.history[7]).toEqual(kettle.history[90].slice(-7));
  expect(kettle.history[30]).toEqual(kettle.history[90].slice(-30));
  expect(kettle.averagePrice30d).toBe(Math.round(kettle.history[30].reduce((sum, point) => sum + point.buyBox, 0) / 30));
});
