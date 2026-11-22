import { useState } from 'react';
import { ArrowRight, Check, X } from '@phosphor-icons/react';
import { DREAM_ACUPOINT_CHOICES, DREAM_ACUPOINT_XP, type DreamAcupointChoice } from './dream-acupoint';
import '../needle-recognition.css';

type Props = {
  identified: boolean;
  rewarded: boolean;
  onGuess: (choice: DreamAcupointChoice) => boolean;
  onContinue: () => boolean;
};

export default function NeedleRecognition({ identified, rewarded, onGuess, onContinue }: Props) {
  const [choice, setChoice] = useState<DreamAcupointChoice | null>(null);
  const [saveError, setSaveError] = useState<'guess' | 'continue' | null>(null);
  const [firstReward, setFirstReward] = useState(false);
  const wrong = !identified && choice !== null && choice !== 'st36';

  function pick(candidate: DreamAcupointChoice) {
    setChoice(candidate);
    setSaveError(null);
    if (candidate !== 'st36') return;
    setFirstReward(!rewarded);
    if (!onGuess(candidate)) setSaveError('guess');
  }

  return <section className="needle-identification">
    <h3>铜人身上哪一处是足三里？</h3>
    <p className="needle-identification-feedback" role="status" data-state={identified ? 'correct' : wrong || saveError === 'guess' ? 'retry' : 'ready'}>
      {identified ? '找对了 · 足三里 ST36'
        : saveError === 'guess' ? '这次认穴还没存好，请重试保存。'
        : wrong ? '再看看膝盖下方，留意小腿前外侧。'
        : '点选铜人身上的一处位置。'}
    </p>
    <div className="needle-identification-plate">
      <div className="needle-identification-art">
        <img src={import.meta.env.BASE_URL + 'assets/game/light3d/copper-model.webp'} alt="正面教学铜人，可在手、足和小腿上选择位置" width={853} height={1844} draggable={false}/>
        {DREAM_ACUPOINT_CHOICES.map(point => {
          const correct = identified && point.id === 'st36';
          const incorrect = wrong && choice === point.id;
          return <button type="button" key={point.id} className="needle-identification-choice"
            style={{ left: point.x + '%', top: point.y + '%' }}
            data-result={correct ? 'correct' : incorrect ? 'wrong' : identified ? 'muted' : undefined}
            aria-label={correct ? '足三里 · 已识别' : '候选' + point.label + ' · ' + point.area}
            disabled={identified} onClick={() => pick(point.id)}>
            <span aria-hidden="true">{correct ? <Check size={18} weight="bold"/> : incorrect ? <X size={18} weight="bold"/> : point.label}</span>
          </button>;
        })}
      </div>
    </div>
    {identified && <div className="needle-identification-result">
      <strong>足三里 · 足阳明胃经</strong>
      <p>膝下，小腿前外侧。</p>
      <b>{firstReward ? '医术经验 +' + DREAM_ACUPOINT_XP : '该穴位的认穴经验已领取'}</b>
      <button type="button" className="dream-action" onClick={() => setSaveError(onContinue() ? null : 'continue')}>
        依据已对照，练习时机 <ArrowRight size={20} aria-hidden="true"/>
      </button>
      {saveError === 'continue' && <p role="status">练习进度还没存好，请重试保存。</p>}
    </div>}
  </section>;
}
