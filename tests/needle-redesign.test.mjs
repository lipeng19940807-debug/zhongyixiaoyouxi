import test from 'node:test';
import assert from 'node:assert/strict';
import { ACUPUNCTURE_ENABLED } from '../qa/test-build/content.js';
import { ACTIVE_STORY_CASES, createGame } from '../qa/test-build/model.js';
import { clinicalNeedleRule, QINGHE_NEEDLE } from '../qa/test-build/clinical.js';
import { UNIFIED_CLINICAL_SEEDS } from '../qa/test-build/unified-clinical-cases.js';
import { acupointInfo, needleMasterBonuses, recommendedTechniqueFor } from '../qa/test-build/acupoint-guide.js';
import { comicRewardId } from '../qa/test-build/comic-reading.js';

test('acupuncture feature is enabled and needle-only cases return to queue', () => {
  assert.equal(ACUPUNCTURE_ENABLED, true);
  assert.ok(ACTIVE_STORY_CASES.some(c => c.id === 'story-bai-weiyang'));
  assert.ok(ACTIVE_STORY_CASES.some(c => c.id === 'story-lu-qian'));
});

test('every acupoint in QINGHE_NEEDLE and unified needle cases has copper coordinates and plain role', () => {
  const allPoints = [
    ...QINGHE_NEEDLE.options,
    ...UNIFIED_CLINICAL_SEEDS.flatMap(seed => (clinicalNeedleRule(seed.id)?.options ?? [])),
  ];
  assert.ok(allPoints.length > 20);
  for (const pt of allPoints) {
    const info = acupointInfo(pt.id, pt.name);
    assert.ok(info.x >= 25 && info.x <= 75, `${pt.id} x out of copper bounds: ${info.x}`);
    assert.ok(info.y >= 15 && info.y <= 82, `${pt.id} y out of copper bounds: ${info.y}`);
    assert.ok(info.role.length >= 6, `${pt.id} missing plain role`);
    assert.notEqual(info.zone, '经络', `${pt.id} fell back to generic zone`);
  }
});

test('deficiency maps cleanly to bu/xie/ping needle techniques', () => {
  assert.equal(recommendedTechniqueFor('虚'), 'bu');
  assert.equal(recommendedTechniqueFor('实'), 'xie');
  assert.equal(recommendedTechniqueFor('虚实夹杂'), 'ping');
  assert.equal(recommendedTechniqueFor(undefined), 'ping');
});

test('reading acupuncture masters unlocks corresponding bonuses', () => {
  const g = createGame();
  assert.deepEqual(needleMasterBonuses(g).unlockedNames, []);
  g.learning = {
    ...g.learning,
    claimed: [
      comicRewardId('huangfu_mi-comic12-v1'),
      comicRewardId('cheng_danan-comic12-v1'),
      comicRewardId('cheng_xinnong-comic12-v1'),
    ],
  };
  const b = needleMasterBonuses(g);
  assert.equal(b.meridianHint, true);
  assert.equal(b.widerWindow, true);
  assert.equal(b.masterNote, true);
  assert.equal(b.unlockedNames.length, 3);
});
