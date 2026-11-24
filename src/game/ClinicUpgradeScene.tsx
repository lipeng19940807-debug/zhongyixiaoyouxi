import { Check, Coins, House, LockSimple, Sparkle, Users } from '@phosphor-icons/react';
import { cumulativeVirtue } from './learning';
import {
  ASSISTANT_OPTIONS,
  CLINIC_FACILITIES,
  clinicBrand,
  facilityRequirement,
  type FacilityDef,
} from './clinic-facilities';
import { level, type Game } from './model';
import '../clinic-upgrade.css';

const ART = import.meta.env.BASE_URL + 'assets/game/';

type Props = {
  game: Game;
  tab: 'facility' | 'assistant';
  onTabChange: (tab: 'facility' | 'assistant') => void;
  onBuyFacility: (def: FacilityDef) => void;
  onSelectAssistant: (id: '接待' | '库存提醒' | '病案整理') => void;
};

const LINE_ORDER: readonly FacilityDef['line'][] = ['pharmacy', 'seating', 'reputation', 'study'];

export default function ClinicUpgradeScene({
  game: g,
  tab,
  onTabChange,
  onBuyFacility,
  onSelectAssistant,
}: Props) {
  const brand = clinicBrand(g.facilities);
  const medLevel = level(g);
  const totalVirtue = cumulativeVirtue(g);
  const owned = g.facilities.length;
  const nextTierGoal = brand.tier === 1 ? 2 : brand.tier === 2 ? 5 : null;

  return (
    <div className="clinic-upgrade-scene">
      <section className="upgrade-banner">
        <img src={ART + brand.sceneFile} alt={brand.name + '实景'} draggable={false} />
        <div className="upgrade-banner-copy">
          <span className="upgrade-tier-pill">Lv.{brand.tier} · {brand.subtitle}</span>
          <h2>{brand.name}</h2>
          <p>
            已改善 <strong>{owned} / {CLINIC_FACILITIES.length}</strong> 项 · 每日开销 {brand.operatingCost} 文
          </p>
          <small>
            {nextTierGoal
              ? `再完成 ${nextTierGoal - owned} 项改善，医馆首页将进阶至 Lv.${brand.tier + 1} 新风貌`
              : '已进阶至「杏林名医堂」最高风貌'}
          </small>
        </div>
      </section>

      <div className="upgrade-wallet-bar">
        <span><Coins size={17} weight="fill" /> 可用资金 <strong>{g.cash} 文</strong></span>
        <span>医术 {medLevel} 级 · 累计医德 {totalVirtue}</span>
      </div>

      <div className="segmented upgrade-tabs">
        <button type="button" className={tab === 'facility' ? 'active' : ''} onClick={() => onTabChange('facility')}>
          <House size={17} /> 医馆设施
        </button>
        <button type="button" className={tab === 'assistant' ? 'active' : ''} onClick={() => onTabChange('assistant')}>
          <Users size={17} /> 助手留意
        </button>
      </div>

      {tab === 'assistant' ? (
        <section className="upgrade-assistant-panel">
          <h3>今天请助手优先留意什么？</h3>
          <p className="upgrade-assistant-tip">随时可切换，当日接诊与采购即刻生效。</p>
          <div className="upgrade-assistant-list">
            {ASSISTANT_OPTIONS.map(opt => {
              const selected = g.assistant === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={'upgrade-assistant-card' + (selected ? ' selected' : '')}
                  aria-pressed={selected}
                  onClick={() => onSelectAssistant(opt.id)}
                >
                  <div>
                    <strong>{opt.title}</strong>
                    <small>{opt.effect}</small>
                  </div>
                  <span className="upgrade-assistant-check">{selected ? <Check size={18} weight="bold" /> : '选用'}</span>
                </button>
              );
            })}
          </div>
          {g.facilities.length === 0 && (
            <p className="upgrade-assistant-note">提示：「接待」的 +4 文茶水赏将在完成首项医馆改善后正式生效；「库存提醒」与「病案整理」即刻生效。</p>
          )}
        </section>
      ) : (
        <div className="upgrade-lines">
          {LINE_ORDER.map(line => {
            const items = CLINIC_FACILITIES.filter(f => f.line === line);
            return (
              <section key={line} className="upgrade-line-group">
                <h3>{items[0].lineName}</h3>
                <div className="upgrade-card-list">
                  {items.map(def => {
                    const isOwned = g.facilities.includes(def.id);
                    const req = isOwned ? undefined : facilityRequirement(g, def.id, medLevel, totalVirtue);
                    const lackCash = !isOwned && !req && g.cash < def.price;
                    const disabled = isOwned || !!req || lackCash;
                    return (
                      <article key={def.id} className={'upgrade-facility-card' + (isOwned ? ' owned' : req ? ' locked' : '')}>
                        <div className="upgrade-facility-head">
                          <strong>{def.name}</strong>
                          <span className="upgrade-price-tag">
                            {isOwned ? <><Check size={14} weight="bold" /> 已改善</> : `${def.price} 文`}
                          </span>
                        </div>
                        <p className="upgrade-facility-summary">{def.summary}</p>
                        <p className="upgrade-facility-effect">
                          <Sparkle size={14} weight="fill" /> {def.effect}
                        </p>
                        {!isOwned && (
                          <button
                            type="button"
                            className={'upgrade-buy-btn' + (disabled ? ' disabled' : '')}
                            disabled={disabled}
                            onClick={() => onBuyFacility(def)}
                          >
                            {req ? <><LockSimple size={15} /> {req}</> : lackCash ? `还差 ${def.price - g.cash} 文` : `投入 ${def.price} 文改善`}
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
