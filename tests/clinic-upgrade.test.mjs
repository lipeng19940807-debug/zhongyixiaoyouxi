import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buyFacility,
  buyStock,
  clinicalArrivalLimit,
  createGame,
  dailyOperatingCharge,
  purchaseCost,
  restockCommonMaterials,
  standardVisitFee,
  useSingleVisitResults,
} from '../qa/test-build/model.js';
import {
  CLINIC_FACILITIES,
  clinicBrand,
  facilityDiscountLabel,
} from '../qa/test-build/clinic-facilities.js';

test('clinic facilities scale brand tier, scene, operating cost, and discounts cleanly', () => {
  let g = createGame();
  g.cash = 2000;
  g.xp = 300;
  g.learning = {
    ...g.learning,
    experience: 300,
    virtue: 15,
    entries: [
      { id: 'v1', day: 1, currency: 'virtue', amount: 15, title: 'test', source: 'visit' },
      { id: 'e1', day: 1, currency: 'experience', amount: 300, title: 'test', source: 'reading' },
    ],
  };

  assert.equal(clinicBrand(g.facilities).tier, 1);
  assert.equal(clinicBrand(g.facilities).operatingCost, 4);
  const baseLimit = clinicalArrivalLimit(g);

  // Tier 1 upgrades: herb-cabinet-1 (9折) + tea-bench-1 (+1 capacity) -> Tier 2 scene
  g = buyFacility(g, 'herb-cabinet-1');
  assert.equal(facilityDiscountLabel(g.facilities), '9折');
  assert.ok(purchaseCost('renshen', 50, g) < purchaseCost('renshen', 50));

  g = buyFacility(g, 'tea-bench-1');
  assert.equal(clinicalArrivalLimit(g), baseLimit + 1);
  assert.equal(clinicBrand(g.facilities).tier, 2);
  assert.equal(clinicBrand(g.facilities).sceneFile, 'light3d/clinic-interior-lv2.webp');
  assert.equal(dailyOperatingCharge(g), 6);

  // Prerequisite enforcement
  assert.throws(() => buyFacility(g, 'plaque-2'), /需先完成/);

  // Continue upgrades to Tier 3 ("杏林名医堂")
  g = buyFacility(g, 'herb-cabinet-2');
  assert.equal(facilityDiscountLabel(g.facilities), '8折');
  g = buyFacility(g, 'plaque-1');
  g = buyFacility(g, 'plaque-2');
  assert.equal(clinicBrand(g.facilities).tier, 3);
  assert.equal(clinicBrand(g.facilities).name, '仁心济世 · 青禾堂');
  assert.equal(clinicBrand(g.facilities).sceneFile, 'light3d/clinic-interior-lv3.webp');
  assert.equal(dailyOperatingCharge(g), 8);

  // Plaque boosts standard visit fee
  const mockDraft = { caseId: 'clinic-qinghe', route: 'formula' };
  assert.equal(standardVisitFee(mockDraft, 1, g.facilities), standardVisitFee(mockDraft, 1, []) + 12);

  // Camphor cabinet one-tap common restock works
  g.stock.renshen = 0;
  g.stock.needle = 0;
  const beforeCash = g.cash;
  g = restockCommonMaterials(g, 'common-test-1');
  assert.equal(g.stock.renshen, 20);
  assert.equal(g.stock.needle, 4);
  assert.ok(g.cash < beforeCash);
});

test('assistant inventory reminder gives extra discount and low-cash clinic never soft-locks', () => {
  const g = createGame();
  g.cash = 100;
  g.assistant = '库存提醒';
  assert.equal(purchaseCost('renshen', 10, g), purchaseCost('renshen', 10) - 1);
  const bought = buyStock(g, 'renshen', 10, 'assist-buy-1');
  assert.equal(bought.cash, 100 - (purchaseCost('renshen', 10) - 1));

  // Low cash waives daily operating cost in trial campaign
  const poor = useSingleVisitResults(createGame());
  poor.cash = 2;
  assert.equal(dailyOperatingCharge(poor), 0);
  assert.equal(CLINIC_FACILITIES.length, 8);
});
