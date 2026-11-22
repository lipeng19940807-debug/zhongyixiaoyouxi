import {ACUPUNCTURE_ENABLED,FORMULAS} from './content.js';
import {AXES,clinicalCase,completeDecision,patternById} from './clinical.js';
import {inquiryProgress} from './dialogue.js';
import {optionalMealGuidance} from './inquiry-flow.js';
import {followupBookingBlock} from './care-progress.js';
import {getCase,prescriptionShortage,visitTask,type Game} from './model.js';
import {clinicalTongue,patientAsset,patientObservationKey} from './observation.js';
import {confirmedObservation,lockedObservationDescriptions,observationPositionIssue,observationProgress,observationTargets} from './observation-targets.js';
import {PULSE_REFERENCE_SCORE,pulseSamplingResult} from './pulse.js';
import {mealComparison} from './clinical.js';
import {scoredInquiryComplete,scoredInquiryMaxScore,scoredInquiryOf,scoredInquiryRounds} from './qinghe-inquiry.js';

const FIRST_PATIENT = 'clinic-qinghe';
const TOTAL_STEPS = 8 as const;

export type FirstVisitTarget = {
  selector: string;
  dialogSelector?: string;
  label: string;
  placement?: 'auto' | 'top' | 'bottom';
};

export type FirstVisitLesson = {
  id: string;
  step: number;
  total: typeof TOTAL_STEPS;
  mode: 'banner' | 'floating';
  title: string;
  hint: string;
  action: string;
  tips: string[];
  steps?: string[];
  guideTarget?: FirstVisitTarget;
};

const lesson = (
  id: string,
  step: number,
  title: string,
  hint: string,
  action: string,
  tips: string[],
  extra?: Partial<Pick<FirstVisitLesson, 'mode' | 'steps' | 'guideTarget'>>,
): FirstVisitLesson => ({
  id,
  step,
  total: TOTAL_STEPS,
  mode: extra?.mode ?? 'banner',
  title,
  hint,
  action,
  tips,
  ...(extra?.steps ? {steps: extra.steps} : {}),
  ...(extra?.guideTarget ? {guideTarget: extra.guideTarget} : {}),
});

export function firstVisitLesson(game: Game): FirstVisitLesson | undefined {
  if (game.contentEdition !== 2 || game.practice !== 'none') return;
  const {draft, route, visits} = game;
  if (route === 'title' || route === 'saves' || route === 'settings' || route === 'pause') return;

  if (route === 'settlement') {
    const [visit] = visits;
    if (
      game.returnTo === 'careDiary' ||
      draft ||
      visits.length !== 1 ||
      !visit ||
      visit.caseId !== FIRST_PATIENT ||
      visit.followupRecord ||
      visit.id !== game.lastVisitId ||
      (game.selectedRecord ?? game.lastVisitId) !== visit.id ||
      visit.day !== game.day ||
      visit.period !== game.period
    ) {
      return;
    }
    const canBook = !followupBookingBlock(game, visit);
    const booked = game.careTimeline?.appointments.some(
      appointment => appointment.visitId === visit.id && appointment.status === 'scheduled',
    );
    if (canBook && booked) {
      return lesson(
        'settlement-booked',
        8,
        '首诊复盘',
        '复诊已约好，可以展开各项评分回看四诊表现，也可结束今日营业。',
        '查看评分复盘或返回医馆',
        [
          '后续患者将随游戏日期和医术等级陆续来访。',
          '获得感悟后可在「书房」研读经典、提升医术等级。',
        ],
        {guideTarget: {selector: '.treatment-button.primary', label: '点这里完成首诊'}},
      );
    }
    return lesson(
      'settlement-recap',
      8,
      '首诊结案与复盘',
      '先看「这次为什么是这个结果」与已入账的诊金、感悟，再查看完整复盘或去书房研读。',
      '点击「查看完整复盘」「去书房研读」或底部主按钮结束首诊',
      [
        '「方案判定」看所选方药是否契合本例规则，不会因漏采线索把正确方判无效。',
        '「你手里的依据」会显示四诊与问诊完整度，区分“凭充分依据选对”与“缺资料靠经验押对”。',
        '回到医馆后可去「书房」用感悟研读，或点右上角日期结束今日营业进入第 2 天。',
      ],
      {guideTarget: {selector: '.treatment-button.primary', label: '点这里完成首诊'}},
    );
  }

  if (visits.length) return;

  if (!draft) {
    if (route === 'home') {
      return lesson(
        'home-welcome',
        1,
        '开启第一天坐诊',
        '今天迎来第一位街坊沈青禾！点击门口的「候诊簿」或底部「去接诊」开始看诊。',
        '点击「去接诊」或「候诊簿」',
        [
          '顶部依次显示当前游戏日期、可用资金和医术等级；右下有「感悟」与「医德」资源。',
          '接待完今日患者后，可通过「书房」研读或拜访「名医故事」积累成长。',
        ],
        {guideTarget: {selector: '.trainee-task .game-button.primary', label: '点这里去接诊'}},
      );
    }
    if (route === 'queue') {
      return lesson(
        'queue-pick',
        1,
        '接待第一位患者',
        '点击候诊栏中的「沈青禾 · 初诊」，即可倾听她的主诉并进入正式四诊。',
        '点击「沈青禾 · 初诊」',
        [
          '每位患者都会经过：问诊 → 人物望诊 → 舌象 → 切脉 → 八纲与证治辨证 → 选方处置 → 结案。',
          '接诊过程中随时可以暂存草稿，不会丢失进度。',
        ],
        {guideTarget: {selector: '.patient-row', label: '点这里接待沈青禾'}},
      );
    }
    if (route === 'comic' && game.selectedCase === FIRST_PATIENT) {
      return lesson(
        'comic-opening',
        1,
        '倾听主诉',
        '先读沈青禾的开场自述（近一月乏力、吃一点就不想吃），然后点底部「开始接诊」。',
        '点击底部「开始接诊」',
        [
          '主诉会自动作为第一条线索写入病案，后面的问诊和望诊将在此基础上补充细节。',
        ],
        {guideTarget: {selector: '.game-footer .game-button.primary', label: '点这里开始接诊'}},
      );
    }
    return;
  }

  if (draft.caseId !== FIRST_PATIENT || draft.previousVisitId) return;

  if (route === 'home' || route === 'queue') {
    return lesson(
      'resume-visit',
      1,
      '继续沈青禾的首诊',
      '沈青禾的接诊进度已暂存，点击「继续这次接诊」即可回到刚才的步骤。',
      '点击「继续这次接诊」',
      ['暂存的问答、望诊标记和切脉记录都会完整保留。'],
      {
        guideTarget: {
          selector:
            route === 'home'
              ? '.trainee-task .game-button.primary'
              : '.clinic-queue .game-button.secondary, .patient-row',
          label: '点这里继续首诊',
        },
      },
    );
  }

  switch (route) {
    case 'visit':
    case 'ask': {
      const inquiry = scoredInquiryOf(draft);
      if (inquiry) {
        const rounds = scoredInquiryRounds(draft.caseId) ?? [];
        if (scoredInquiryComplete(inquiry)) {
          return lesson(
            'inquiry-done',
            2,
            '问诊线索已收齐',
            `三轮问诊已完成（共 ${scoredInquiryMaxScore} 分制）。点击底部「下一步 · 观察患者」进入人物望诊。`,
            '点击底部「下一步 · 观察患者」',
            [
              '可点击「回看前几轮问答」确认刚才问出的症状细节。',
              '接下来将依次完成人物望诊、舌象观察与切脉。',
            ],
            {guideTarget: {selector: '.game-footer .game-button.primary', label: '点这里开始望诊'}},
          );
        }
        if (inquiry.awaitingNext) {
          const round = inquiry.answers.length;
          return lesson(
            `inquiry-next-${round}`,
            2,
            `问诊 · 读完第 ${round} 轮回答`,
            '先读沈青禾的回答与下方线索提示，确认后点底部「下一轮」继续下一主题追问。',
            '点击底部「下一轮」',
            [
              '问出有效线索会自动写入「已知」，帮你判断下一轮最需要补清什么。',
              '若本轮问到了“没留意/说不准”，系统不会误记阴性病史，也不指责玩家。',
            ],
            {guideTarget: {selector: '.game-footer .game-button.primary', label: '点这里下一轮'}},
          );
        }
        const roundIndex = inquiry.answers.length;
        const roundTitle = rounds[roundIndex]?.title ?? `第 ${roundIndex + 1} 轮`;
        const bestOption = rounds[roundIndex]?.options.find(option => option.points === 10);
        return lesson(
          `inquiry-round-${roundIndex + 1}`,
          2,
          `问诊（第 ${roundIndex + 1}/${rounds.length || 3} 轮 · ${roundTitle}）`,
          '跟着手指点选本轮重点提问，听沈青禾把病情说清楚。',
          '点选 A / B / C 中的推荐提问',
          [
            `本轮围绕「${roundTitle}」追问，问清具体部位、伴随感受或诱因可获得最高 10 分线索。`,
            '提问偏离重点但方向合理时可能得 5 分（部分线索）或 0 分（本次未记录），仍可继续接诊。',
          ],
          bestOption
            ? {
                guideTarget: {
                  selector: `[data-testid="qinghe-inquiry-option-${bestOption.key}"]`,
                  label: '点这里提问',
                },
              }
            : undefined,
        );
      }
      return lesson(
        'inquiry-legacy',
        2,
        '问诊',
        game.guidedExams && draft.casePlan
          ? '点一个问题，听完回答后可继续补问，或按页底提示进入观察患者。'
          : visitTask(game).route === 'visit'
          ? '选一句问法，回答保存后自动推进，上一条原话可随时回看。'
          : optionalMealGuidance(
              inquiryProgress(
                getCase(draft.caseId),
                draft.clues,
                mealComparison(draft.caseId)?.evidenceId,
              ).questions,
            )
          ? '饭后追问可跳过，但会留下一项待核对依据；说明在问诊小结里。'
          : '可回看患者的回答，按页底「下一步」继续。',
        '按页面提示继续',
        ['问诊记录会同步作为后续辨证与选方的依据。'],
      );
    }

    case 'listen':
      return lesson(
        'listen-clue',
        2,
        '闻诊（可选）',
        draft.clues.some(clue => clue.id === 'listen')
          ? '病例描述已收好，可回看自述或点击继续接诊。'
          : '读患者自述和声音记录，点「记入本次病案」。',
        draft.clues.some(clue => clue.id === 'listen') ? '返回接诊继续' : '点击「记入本次病案」',
        ['闻诊信息可辅助印证脾胃虚弱与中气不足的表现。'],
      );

    case 'evidence':
      return lesson(
        'evidence-review',
        2,
        '核对已采线索',
        '这里汇总了本次已记下的自述、问诊、望诊与切脉线索，核对后点底部按钮返回当前步骤。',
        '点击底部返回按钮继续接诊',
        ['辨证时需要综合四诊线索，不必死记硬背，随时可回来查看。'],
        {guideTarget: {selector: '.game-footer .game-button.primary', label: '点这里返回接诊'}},
      );

    case 'observe': {
      if (game.activeObservation?.startsWith('study:')) return;
      const isTongue = game.activeObservation === patientObservationKey(draft.id, 'tongue');
      const step = isTongue ? 4 : 3;
      const asset = isTongue
        ? clinicalTongue(draft.caseId)
        : patientAsset(getCase(draft.caseId).portrait);
      const targets = asset ? observationTargets(draft.caseId, asset) : undefined;
      const session = game.observationSessions?.[game.activeObservation!];
      const progress = session
        ? observationProgress(session, targets)
        : {total: targets?.targets.length ?? null, selected: 0, confirmed: 0, complete: false};

      const targetLabels = targets?.targets.map(t => t.label) ?? (isTongue ? ['舌苔', '舌质'] : ['面色', '神情']);
      const guideSteps = [
        isTongue
          ? `随时可点击图下方的部位按钮（${targetLabels.join('、')}）直接框出位置，也可直接在舌象图上轻触或拖圈。`
          : `随时可点击图下方的部位按钮（${targetLabels.join('、')}）直接框出位置，也可直接在面部图上轻触或拖圈。`,
        '圈出部位后，跟着指引选择一个与画面所见相符的描述，再点底部绿色「确认这处观察」。',
        '确认第 1 处后，第 2 处部位按钮仍会常驻保留在图下方，点击即可继续观察下一处。',
      ];
      const lockedParts = new Set(
        session && targets ? lockedObservationDescriptions(session, targets).map(item => item.part) : [],
      );
      const nextTarget = targets?.targets.find(
        t => !(session && confirmedObservation(session, targets, t.part)) && !lockedParts.has(t.part),
      );
      const nextPartGuide: FirstVisitTarget | undefined = nextTarget
        ? {
            selector: `[data-observe-part="${nextTarget.part}"]`,
            label: `点这里定位${nextTarget.label}`,
          }
        : undefined;
      const advanceGuide: FirstVisitTarget = {
        selector: '.observe-actions .observe-primary',
        dialogSelector: '[data-guide-action="observe-review-confirm"]',
        label: isTongue ? '点这里去切脉' : '点这里看舌象',
      };

      if (progress.complete) {
        return lesson(
          isTongue ? 'observe-tongue-done' : 'observe-face-done',
          step,
          isTongue ? '舌象观察完成' : '人物望诊完成',
          isTongue
            ? '舌象体征已全部确认！点击底部「核对记录 · 准备切脉」进入切脉环节。'
            : '人物体征已全部确认！点击底部「核对记录 · 准备舌象」继续观察舌象。',
          isTongue ? '点击「核对记录 · 准备切脉」' : '点击「核对记录 · 准备舌象」',
          guideSteps,
          {mode: 'floating', steps: guideSteps, guideTarget: advanceGuide},
        );
      }
      if (session?.pending) {
        const positionIssue = observationPositionIssue(session.pending, targets);
        if (positionIssue) {
          return lesson(
            isTongue ? 'observe-tongue-recircle' : 'observe-face-recircle',
            step,
            isTongue ? '舌象 · 调整圈选' : '人物望诊 · 调整圈选',
            positionIssue === 'large'
              ? '圈选范围偏大，可直接点图下方「部位」按钮定位，或在图上缩小重圈。'
              : '没有落到对应部位，点图下方「部位」按钮可一键精准定位。',
            '点击「部位」按钮或直接在图上重圈',
            guideSteps,
            {mode: 'floating', steps: guideSteps, guideTarget: nextPartGuide},
          );
        }
        const hasFeature = !!session.pending.feature;
        const pendingTarget = targets?.targets.find(t => t.part === session.pending!.part);
        const expectedChoice = pendingTarget?.accepted[0];
        const describeGuide: FirstVisitTarget = {
          selector: expectedChoice
            ? `[data-observe-choice="${expectedChoice}"]`
            : '.observe-choices button',
          label: expectedChoice ? `点这里选「${expectedChoice}」` : '点这里选描述',
        };
        return lesson(
          isTongue
            ? hasFeature
              ? 'observe-tongue-confirm'
              : 'observe-tongue-describe'
            : hasFeature
            ? 'observe-face-confirm'
            : 'observe-face-describe',
          step,
          isTongue
            ? hasFeature
              ? '舌象 · 确认观察'
              : '舌象 · 选择体征描述'
            : hasFeature
            ? '人物望诊 · 确认观察'
            : '人物望诊 · 选择描述',
          hasFeature
            ? '已选好体征描述，点击底部绿色主按钮「确认这处观察」保存这条线索。'
            : '位置已标好！点击对应的表现描述，再点确认。',
          hasFeature ? '点击「确认这处观察」' : '点选对应的描述',
          guideSteps,
          {
            mode: 'floating',
            steps: guideSteps,
            guideTarget: hasFeature
              ? {selector: '.observe-actions .observe-primary', label: '点这里确认观察'}
              : describeGuide,
          },
        );
      }
      const total = progress.total;
      const remaining = total !== null ? Math.max(0, total - progress.confirmed) : null;
      const remainingLabels = targets && 'confirmedTargets' in progress
        ? targets.targets
            .filter(t => !progress.confirmedTargets.has(t.id))
            .map(t => t.label)
        : targetLabels;
      if (!nextPartGuide && total !== null) {
        return lesson(
          isTongue ? 'observe-tongue-done' : 'observe-face-done',
          step,
          isTongue ? '舌象观察可进入下一步' : '人物望诊可进入下一步',
          '所有目标均已记录，点击底部主按钮即可核对并进入下一环节。',
          isTongue ? '点击「核对记录 · 准备切脉」' : '点击「核对记录 · 准备舌象」',
          guideSteps,
          {mode: 'floating', steps: guideSteps, guideTarget: advanceGuide},
        );
      }
      return lesson(
        isTongue ? 'observe-tongue-mark' : 'observe-face-mark',
        step,
        isTongue ? '舌象望诊' : '人物望诊',
        remaining !== null && progress.confirmed > 0
          ? `已确认 ${progress.confirmed}/${total} 处，还剩：${remainingLabels.join('、')}。直接点上方「部位」按钮或在图上轻触即可。`
          : isTongue
          ? `点图下方「部位」按钮可快速定位${targetLabels.join('与')}，也可直接在舌象图上轻触或拖圈。`
          : `点图下方「部位」按钮可快速定位${targetLabels.join('与')}，也可直接在面部图上轻触或拖圈。`,
        nextTarget ? `点击「${nextTarget.label}」或在图上圈选` : '在图上轻触或拖圈观察',
        guideSteps,
        {mode: 'floating', steps: guideSteps, guideTarget: nextPartGuide},
      );
    }

    case 'pulseReady':
    case 'pulseResult': {
      if (route === 'pulseReady' && !draft.pulseCompleted) {
        return lesson(
          draft.pulseElapsed > 0 ? 'pulse-resume' : 'pulse-ready',
          5,
          '切脉准备',
          draft.pulseElapsed > 0
            ? '点击「继续采样」即可从刚才暂停的进度继续。'
            : '首诊使用新手单轨：先寸、再关、最后尺，音符落到金线时轻点下方对应按钮即可（也可开启「稳定观察」）。',
          draft.pulseElapsed > 0 ? '点击「继续采样」' : '点击「开始采样」',
          [
            '一轮采样仅 9 秒，只需注意音符抵达金线的时机轻点「寸 / 关 / 尺」。',
            '点击「开始采样」后第一轮会先弹出手势示意图。',
          ],
          {
            guideTarget: {
              selector: '.pulse-finish-button',
              label: draft.pulseElapsed > 0 ? '点这里继续切脉' : '点这里开始切脉',
            },
          },
        );
      }
      const sampling = pulseSamplingResult(draft.pulseHits);
      return lesson(
        sampling.usable ? 'pulse-result-usable' : 'pulse-result-low',
        5,
        '诊脉结果',
        sampling.usable
          ? '采样达标，已辨出本例脉象！点击「记入病历」进入八纲辨证。'
          : `本次采集 ${sampling.score} 分（需达 ${PULSE_REFERENCE_SCORE} 分脉象才可作为辨证依据）。建议点「重新诊脉」。`,
        sampling.usable ? '点击底部「记入病历」' : '点击「重新诊脉」',
        [
          '脉象有 8 个维度，采够 80 分即可把本例脉象线索纳入辨证和选方推荐。',
          '「波形」和「得分」只反映采样完整度，不代表现实医学指标。',
        ],
        {
          guideTarget: sampling.usable
            ? {selector: '.pulse-result-button.primary', label: '点这里记入病历'}
            : {selector: '.pulse-result-button.secondary', label: '点这里重新诊脉'},
        },
      );
    }

    case 'diagnose': {
      const decision = draft.clinical ?? {eight: {}, pattern: '', method: ''};
      const allAxes = AXES.every(axis => !!decision.eight[axis.id]);
      const step = decision.view?.step;
      const inPattern = step === 'pattern' || step === 'basis';

      if (inPattern) {
        if (!decision.pattern) {
          const patternId = clinicalCase(FIRST_PATIENT)?.patterns[0] ?? 'spleen-qi';
          const patternName = patternById(patternId)?.name ?? '脾胃气虚';
          return lesson(
            'diagnose-pattern',
            6,
            '辨证 · 选择证候',
            '结合四诊所见，跟着指引点选最贴合沈青禾病情的证候（点选即提交）。',
            `点选「${patternName}」`,
            [
              '证候一旦提交不可修改，点击前可先折叠展开「查看本次记录」和「病程对照」。',
              '若四诊有缺口未采齐，可根据已有表现推理或选择「资料不足，暂不定证」。',
            ],
            {
              guideTarget: {
                selector: `[data-pattern-id="${patternId}"]`,
                label: `点这里选「${patternName}」`,
              },
            },
          );
        }
        if (!decision.method) {
          const methodName = clinicalCase(FIRST_PATIENT)?.methods[0] ?? '益气健脾';
          return lesson(
            'diagnose-method',
            6,
            '辨证 · 选择治法',
            '证候已确认！跟着指引点选与该证候对应的治法（点选即提交）。',
            `点选「${methodName}」`,
            ['治法需要与你刚刚提交的证候保持一致。'],
            {
              guideTarget: {
                selector: `[data-method-label="${methodName}"]`,
                label: `点这里选「${methodName}」`,
              },
            },
          );
        }
        return lesson(
          'diagnose-complete',
          6,
          '辨证完成',
          '八纲、证候与治法都已确定！点击「下一步 · 选择处置」进入选方与加减配伍。',
          '点击「下一步 · 选择处置」',
          ['接下来根据证治结果选择方剂并核对每味药的克数。'],
          {guideTarget: {selector: '.clinical-next', label: '点这里去选方'}},
        );
      }

      if (allAxes) {
        return lesson(
          'diagnose-eight-review',
          6,
          '八纲四组已判断完',
          '这里展示了四组八纲的对错与依据完整度。核对后点击「下一步 · 证候与治法」。',
          '点击「下一步 · 证候与治法」',
          ['四组八纲提交后即锁定，接下来用这四组方向去锁定具体证候。'],
          {guideTarget: {selector: '.clinical-next', label: '点这里选证候与治法'}},
        );
      }

      const doneCount = AXES.filter(axis => !!decision.eight[axis.id]).length;
      const currentAxis =
        decision.view?.axis ?? AXES.find(axis => !decision.eight[axis.id])?.id ?? 'location';
      const axisChosen = !!decision.eight[currentAxis];
      const expectedAxisChoice = clinicalCase(FIRST_PATIENT)?.eight[currentAxis]?.[0];
      const axisGuide: FirstVisitTarget | undefined = axisChosen
        ? {selector: '.clinical-next', label: '点这里进下一组'}
        : expectedAxisChoice
        ? {
            selector: `[data-eight-choice="${expectedAxisChoice}"]`,
            label: `点这里选「${expectedAxisChoice}」`,
          }
        : undefined;
      return lesson(
        `diagnose-eight-${doneCount}`,
        6,
        `八纲辨证（已完成 ${doneCount}/4 组）`,
        axisChosen
          ? '本组判断已提交！点击下方「下一组」继续剩余八纲。'
          : '逐组判断表里、寒热、虚实、阴阳；可点选指引建议的这一项（每组选定即提交）。',
        axisChosen ? '点击「下一组」' : expectedAxisChoice ? `点选「${expectedAxisChoice}」` : '点选当前这一组',
        [
          '点击上方的「表里 / 寒热 / 虚实 / 阴阳」标签可先看各组说明。',
          '当本组对应线索采齐时，展开「查看本组依据」能看到本例提示，帮你把四诊结论串联起来。',
        ],
        axisGuide ? {guideTarget: axisGuide} : undefined,
      );
    }

    case 'route':
    case 'formula':
    case 'adjust':
    case 'dispense':
    case 'communicate':
    case 'needleSelect':
    case 'needle':
    case 'needleResult': {
      if (draft.route === 'observe') {
        return lesson(
          'plan-observe',
          7,
          '继续观察',
          '若选择暂缓用药，可核对观察安排后直接把本次所见留在病案。',
          '确认观察安排',
          ['不上药也会完整保存本次四诊与辨证记录。'],
          {guideTarget: {selector: '.plan-confirm .care-primary', label: '点这里确认安排'}},
        );
      }
      if (ACUPUNCTURE_ENABLED && (draft.route === 'needle' || route === 'needleSelect' || route === 'needleResult')) {
        return lesson(
          route === 'needleResult' ? 'plan-needle-result' : 'plan-needle-select',
          7,
          '针灸处置',
          route === 'needleResult'
            ? '选穴依据与模拟点击已分别记录，确认后即可完成结案。'
            : '按本次证治线索选出对应穴位，再按高亮时机点击铜人施针。',
          route === 'needleResult' ? '确认结案' : '选齐穴位并完成施针',
          ['点击选穴时先确认耗材数量，选穴依据与点击精准度在复盘中分开评价。'],
        );
      }
      const uiStep =
        draft.treatmentUI?.step ?? (draft.route === 'formula' && draft.formula ? 'adjust' : 'select');
      if (uiStep === 'adjust') {
        const hasShortage = prescriptionShortage(game).items.length > 0;
        const adjustGuide: FirstVisitTarget = hasShortage
          ? {selector: '.care-restock', label: '点这里补齐药材'}
          : {
              selector: '.plan-confirm .care-primary',
              dialogSelector: '.plan-modal .care-primary',
              label: '点这里确认方案',
            };
        return lesson(
          'plan-adjust',
          7,
          '处方加减与结案',
          hasShortage
            ? '药柜中有药材库存不足，先点「一键补齐」，再确认方案完成结案。'
            : '默认基础克数已在合理区间内，直接点底部绿色按钮「确认方案 · 查看推演」即可结案。',
          hasShortage ? '点击「一键补齐」' : '点击「确认方案 · 查看推演」',
          [
            '基础方默认克数通常已在合理区间内，你也可以自己练习微调或点药名查看药性。',
            '如果药柜某味药材不够，下方会提示「一键补齐」，点击即可用开馆资金自动采购。',
            '也可以点底部「标准诊金」试试与街坊商量减免或免收诊金。',
          ],
          {guideTarget: adjustGuide},
        );
      }
      const formulaId = clinicalCase(FIRST_PATIENT)?.rules[0]?.formula ?? 'B';
      const formulaName = FORMULAS.find(item => item.id === formulaId)?.name ?? '四君子汤';
      const pickedFormula = draft.route === 'formula' && !!draft.formula;
      return lesson(
        'plan-select',
        7,
        '以证选方',
        pickedFormula
          ? '已选中本例推荐方剂，点击底部「选此方 · 去加减」确认每味克数。'
          : `点击推荐方剂「${formulaName}」，再点「选此方 · 去加减」。`,
        pickedFormula ? '点击「选此方 · 去加减」' : `点选「${formulaName}」`,
        [
          '如果你之前四诊线索采齐了，系统会把最契合的方剂标为「推荐」。',
          '不限死只能选推荐方，任何方剂都可进入下一屏自己调整克数。',
        ],
        {
          guideTarget: pickedFormula
            ? {selector: '.care-board-footer .care-primary', label: '点这里去加减'}
            : {selector: `[data-formula-id="${formulaId}"]`, label: `点这里选「${formulaName}」`},
        },
      );
    }

    default:
      return;
  }
}

export const caseDecisionCompleteHint = completeDecision;
