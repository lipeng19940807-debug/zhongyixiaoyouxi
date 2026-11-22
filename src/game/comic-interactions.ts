/** Reading interactions, not medical decisions. Page numbers are one-based.
 * Checked against the 12-page artwork integrated in test.42 (2026-11-18).
 * All feedback is editorial narration about the comic, never a historical quotation.
 * Sequence choices retain their authored order; every node is optional.
 */
export type ComicInteraction = {
  id: string;
  page: number;
  title: string;
  prompt: string;
  kind: 'perspectives' | 'sequence' | 'reveal';
  choices: {id: string; label: string; text: string}[];
};

export const COMIC_INTERACTIONS: Record<string, ComicInteraction[]> = {
  'li-ke-novel-comic12-v1': [
    {id:'bedside',page:3,title:'把目光停在床边',prompt:'先看看谁？没有标准答案，也不需要替医生诊断。',kind:'perspectives',choices:[
      {id:'patient',label:'看病人',text:'病人仍躺在床上。画面里，李可先查看眼前的人，医护也没有停止记录。'},
      {id:'family',label:'看家属',text:'家属急着得到一个保证。李可没有许诺结果，而是留在床边认真查看。'},
    ]},
    {id:'doubt',page:6,title:'这份质疑，要听完',prompt:'药房里的争论不是一道站队题。选择一个视角，听清担忧。',kind:'perspectives',choices:[
      {id:'pharmacist',label:'药师为何拦下',text:'药师担心危重病人的安全，也指出药物本身的风险。提出质疑，是复核的一部分。'},
      {id:'doctor',label:'李可怎样回应',text:'他没有用自己的名气压下疑问，而是要求再核对药材、病情和既往用药，讨论禁忌与后续观察。'},
    ]},
    {id:'night-watch',page:10,title:'这一夜，仍在守候',prompt:'依次翻开床边的三个片刻。它们不是倒计时，也不是疗效进度条。',kind:'sequence',choices:[
      {id:'wait',label:'还在等待',text:'用过药，并不意味着危险已经过去。画面里，家属依然焦急地追问。'},
      {id:'observe',label:'再看记录',text:'李可和医护同时留意病情与不良反应，没有把所有变化都解释成好转。'},
      {id:'stay',label:'留在床边',text:'这一页没有宣布胜利。病房里的观察还在继续，故事也还没有结束。'},
    ]},
  ],
  'sun_simiao-comic12-v1': [
    {id:'listen',page:3,title:'让病人把话说完',prompt:'从不同目光进入这间诊室。',kind:'perspectives',choices:[
      {id:'patient',label:'听病人的难处',text:'病人既难受，也难以启齿。孙思邈先让他慢慢说明经过，没有催他立刻说清。'},
      {id:'family',label:'听家人的焦急',text:'家人的急切围在病人身旁。孙思邈仍把提问交给眼前的病人，让他的声音被听见。'},
    ]},
    {id:'window',page:7,title:'窗外的一点启发',prompt:'依次看看故事里这次转念从哪里开始。只看故事，不演示古法。',kind:'sequence',choices:[
      {id:'sound',label:'回想窗外的声音',text:'上一页，孩子在窗外玩耍的声音打断了沉思。孙思邈抬起头，注意到日常的小物件。'},
      {id:'object',label:'看窗边的葱管',text:'本页把一根寻常葱管放在画面中央。后世故事用这个细节，表现思路出现转机的时刻。'},
      {id:'caution',label:'再看他的神情',text:'有了一个想法，他仍然慎重。发现线索，不等于已经证明办法安全有效。'},
    ]},
    {id:'screen',page:9,title:'屏风之后，仍是一个人',prompt:'看看救治之外，他还顾到了什么。',kind:'reveal',choices:[
      {id:'privacy',label:'看这道屏风',text:'漫画里的屏风隔开了旁人的目光。这个文学演绎的细节，让病人的尊严也被照顾到。'},
      {id:'promise',label:'听完他的回应',text:'他愿意尽力，却没有把尝试说成万无一失。接下来的场景不展示古法操作。'},
    ]},
  ],
  'zhang_zhongjing-comic12-v1': [
    {id:'empty-seats',page:3,title:'空下来的位置',prompt:'轻轻翻过这段记忆，不需要为悲伤选一个正确答案。',kind:'sequence',choices:[
      {id:'seat',label:'回望空席',text:'开篇曾经坐满人的屋子，如今留下了空位。故事从失去开始，而不是从一次神奇治愈开始。'},
      {id:'bed',label:'看眼前的床榻',text:'这一页的床榻已经无人。人物面对的是没有救回来的遗憾。'},
      {id:'question',label:'留下那个问题',text:'他把问题留在桌前：已有的学问，为什么还不够？后面的求索由此展开。'},
    ]},
    {id:'different-accounts',page:7,title:'先不替任何人判赢',prompt:'翻看争论的两面，决定先了解哪一面。',kind:'perspectives',choices:[
      {id:'one',label:'有人见过奏效',text:'一位讲述者强调自己见过的结果。张仲景没有只凭这句话就停止追问。'},
      {id:'other',label:'有人见过无效',text:'另一位讲述者提出不同经历。故事把注意力转向病人的具体情形，而不是争论谁更有面子。'},
      {id:'note',label:'夹上待核对书签',text:'两种说法先被保留，不在这里判定处方对错。接下来的漫画会继续追问和记录。'},
    ]},
    {id:'unfinished-book',page:11,title:'医书旁，仍有空白',prompt:'翻开书页，看看他愿意留下什么。',kind:'reveal',choices:[
      {id:'limit',label:'看未许下的承诺',text:'当年轻人问医书能否治好所有病，漫画里的回答是否定的。写成书，不代表没有未知。'},
      {id:'future',label:'把这一页留给后来人',text:'这段故事的落点，是让后来人少一些无从下手。书页记录求索，也保留医学的边界。'},
    ]},
  ],
  'yue_meizhong-comic12-v1': [
    {id:'hear-her',page:4,title:'先听她说',prompt:'选择一个视角，听见同一间屋子里的不同声音。',kind:'perspectives',choices:[
      {id:'family',label:'家人的讲述',text:'家属讲述她已经撑了多久，急切地想让医生知道情况。'},
      {id:'patient',label:'病人的声音',text:'岳美中把问题转回病人本人。她说出的不只有身体的不适，还有害怕。'},
    ]},
    {id:'changes',page:9,title:'今天，与上次不同吗',prompt:'依次打开这几次交谈留下的片刻，不替病人填写答案。',kind:'sequence',choices:[
      {id:'anxiety',label:'回看等待时',text:'前一页，家人仍在担心为何没有马上精神起来。药已经端来，焦虑却没有立即消失。'},
      {id:'reply',label:'听这一次回答',text:'本页病人讲述说话没有那么吃力。变化来自她自己的回答，不是旁人的猜测。'},
      {id:'record',label:'收好这条记录',text:'岳美中把变化记下来，仍要继续观察。此处只回顾漫画，不是完整病历或疗效证明。'},
    ]},
    {id:'spring-door',page:11,title:'又一次门外的声音',prompt:'这一次，来的人与开篇有什么不同？',kind:'reveal',choices:[
      {id:'then',label:'想起最初的敲门',text:'故事开头，是一个焦急的身影前来求助。那时，屋里的人还不知道结果。'},
      {id:'now',label:'看看春节的来客',text:'这一页，来的是一整家人。漫画用再次敲门的场景，让开篇的牵挂有了回应。'},
    ]},
  ],
  'cheng_danan-comic12-v1': [
    {id:'sleepless',page:2,title:'又一个没有睡好的早晨',prompt:'翻看病人的夜晚与白天。此时，他自己就是病人。',kind:'sequence',choices:[
      {id:'night',label:'回想昨夜',text:'开篇的灯一直亮着，承淡安仍未安睡。漫长的夜晚把病痛变得具体。'},
      {id:'bowls',label:'看看桌上的药碗',text:'本页药碗一天天空了，故事中的痛苦却没有随之缓解。新的求助还在继续。'},
    ]},
    {id:'changed-question',page:7,title:'疑问开始转向自己',prompt:'把前后的想法放在一起看。',kind:'perspectives',choices:[
      {id:'before',label:'之前的怀疑',text:'前面的承淡安对旧法不够信任，也把疑问当面说了出来。'},
      {id:'after',label:'此刻的新问题',text:'经历之后，他开始反问自己是否真正了解。个人经历促成了转变，但不是所有患者的疗效证据。'},
    ]},
    {id:'study-note',page:10,title:'把不确定的地方留下',prompt:'翻开学习札记，不做穴位或治疗判断。',kind:'reveal',choices:[
      {id:'observe',label:'看观察的一页',text:'他把疑问带回日常学习，区分实际观察与自己的猜想。'},
      {id:'unknown',label:'夹上待查书签',text:'笔记中也可以留下不确定。故事里的转变不是从此不再怀疑，而是愿意重新查证。'},
    ]},
  ],
  'huangfu_mi-comic12-v1': [
    {id:'spread-scrolls',page:3,title:'同一段话，散在几卷书里',prompt:'依次展开案头的书卷，体会寻找与整理的难处。',kind:'sequence',choices:[
      {id:'find',label:'展开第一卷',text:'上一页，书已经借来，但要找的内容仍需翻查。收集到书，不等于找到了答案。'},
      {id:'compare',label:'并排另一卷',text:'这一页，同一件事的文字散落在几处。皇甫谧把书卷并列着看。'},
      {id:'organize',label:'留出整理的位置',text:'桌上还需要一份让后来人找得到的整理。这里整理的是阅读线索，不判断医学内容正误。'},
    ]},
    {id:'uncertainty',page:5,title:'两处记载，不一样',prompt:'先看两种担忧，再为疑处夹一枚书签。',kind:'perspectives',choices:[
      {id:'different',label:'看助手指出的不同',text:'助手注意到两处说法不一样。这一页没有用权威的口吻抹平差异。'},
      {id:'slow',label:'看皇甫谧的回应',text:'他宁可留下疑处，也不为了写得快假装没有疑问。'},
      {id:'bookmark',label:'留下待核书签',text:'疑处被保留下来，等继续对照。玩家只标记故事中的疑问，不替古籍裁定治疗标准。'},
    ]},
    {id:'ordered-scrolls',page:9,title:'让后来的人找得到',prompt:'跟着这位初学者，翻过整理前后的两页。',kind:'sequence',choices:[
      {id:'before',label:'回想满案书卷',text:'开篇需要在许多书卷中翻找。知识很多，却不容易到达需要它的人手里。'},
      {id:'after',label:'看整理后的书案',text:'如今，年轻人能自己找到要读的书卷。画面的反馈不是治愈，而是知识变得更容易使用。'},
    ]},
  ],
  'cheng_xinnong-comic12-v1': [
    {id:'privacy',page:2,title:'让他说得出口',prompt:'看看这道屏风，为谈话留出一点安静。',kind:'reveal',choices:[
      {id:'screen',label:'看屏风旁的医生',text:'漫画里的医生没有责怪孩子，而是挡开旁人的目光。这是艺术演绎的隐私场景。'},
      {id:'child',label:'听孩子的话',text:'孩子急着说明自己并非故意。被认真听见，是这段故事最先出现的改变。'},
    ]},
    {id:'two-worries',page:7,title:'母子各自担心什么',prompt:'先听谁都可以。这里不是让你替他们选择治疗。',kind:'perspectives',choices:[
      {id:'mother',label:'母亲的顾虑',text:'此前，母亲既担心费用，也不明白不抓药为何能谈治疗。医生没有把她的疑问当作冒犯。'},
      {id:'child',label:'孩子的顾虑',text:'本页，孩子把怕疼说了出来。程莘农先解释，让孩子能够表达不舒服，而不是催着他勇敢。'},
    ]},
    {id:'unaccepted-fee',page:11,title:'那只没有收下的荷包',prompt:'看清人物已经作出的选择，不需要替医生判定医德。',kind:'sequence',choices:[
      {id:'offer',label:'看递来的诊费',text:'母亲想把诊费交清。对于这个早已负债的家庭，这只荷包并不轻。'},
      {id:'return',label:'看推回的手',text:'漫画中的程莘农把钱留给一家人的生活，也提醒他们往后有变化仍要来看。'},
    ]},
  ],
};

/** Fictional reader keepsakes, not historical relics or clinical records. */
export const COMIC_MEMENTOS: Record<string, {title:string; text:string}> = {
  'li-ke-novel-comic12-v1':{title:'这一夜的守候',text:'一张梦境阅读纪念页：质疑没有被压下，观察没有随着用药停止。天亮了，他还在床边。'},
  'sun_simiao-comic12-v1':{title:'窗边的一点启发',text:'一张梦境阅读纪念页：从后世故事里记住观察、慎重与尊重，不把古法带出故事照做。'},
  'zhang_zhongjing-comic12-v1':{title:'留待补写的书页',text:'一张梦境阅读纪念页：空席没有被遗忘，未知也没有被藏起来。求索被留给后来的人。'},
  'yue_meizhong-comic12-v1':{title:'春节再响的敲门声',text:'一张梦境阅读纪念页：最初一个人焦急来求助，后来一整家人站在门前。'},
  'cheng_danan-comic12-v1':{title:'从头学起的札记',text:'一张梦境阅读纪念页：从不相信，到愿意重新了解；笔记里仍给疑问留着位置。'},
  'huangfu_mi-comic12-v1':{title:'一枚待核书签',text:'一张梦境阅读纪念页：病痛没有神奇消失，核对、整理与传承仍一页页继续。'},
  'cheng_xinnong-comic12-v1':{title:'没有收下的诊费',text:'一张梦境阅读纪念页：记住孩子重新抬起的头，也记住那只被轻轻推回的荷包。'},
};

/** Story reading never starts or charges for a lesson. The caller opens its existing detail screen. */
export const COMIC_MASTER_IDS: Record<string, string | undefined> = {
  'li-ke-novel-comic12-v1':undefined,
  'sun_simiao-comic12-v1':'sun',
  'zhang_zhongjing-comic12-v1':'zhang',
  'yue_meizhong-comic12-v1':'yue',
  'cheng_danan-comic12-v1':'cheng',
  'huangfu_mi-comic12-v1':'huangfu',
  'cheng_xinnong-comic12-v1':'chengn',
};
