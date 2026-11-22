import {FORMULAS,type MaterialId} from './content.js';
export type HerbKnowledgeEntry={name:string;category:string;natureFlavor:string|null;meridians:string|null;summary:string;boundary:string;sourceNote:string;sources:{publisher:string;url:string;verified:string;status:string}[]};
/** Public-source cultural learning; not a uniform pharmacopoeia or a clinical recommendation. */
export const HERB_KNOWLEDGE_REVIEWED='2026-11-08';
export const HERB_KNOWLEDGE_DISCLAIMER='仅介绍传统中医理论与本草文化，不等同现代临床疗效证明，不作为现实诊疗或用药建议。';
export const HERB_KNOWLEDGE:Partial<Record<MaterialId,HerbKnowledgeEntry>>={
  "baishao": {
    "name": "白芍",
    "category": "中药学习",
    "natureFlavor": "苦、酸；微寒",
    "meridians": "肝、脾",
    "summary": "芍药的干燥根。传统本草常用它讲解养血、敛阴和缓解拘急疼痛的思路，也用于解释血虚相关的调经配伍。",
    "boundary": "白芍不是赤芍；不能仅凭疼痛或出汗判断适用。",
    "sourceNote": "微寒参考香港浸会大学资料索引；香港理工大学页面未列寒热。",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/white-peony-root",
        "verified": "苦酸、肝脾归经及传统用途；性栏缺失，未用该页支持微寒",
        "status": "正文已核验"
      },
      {
        "publisher": "香港浸会大学中药标本资料库",
        "url": "https://sys01.lib.hkbu.edu.hk/cmed/cmsd/detail.php?herb_id=D00549",
        "verified": "味苦酸、性微寒",
        "status": "搜索索引核验；正文读取403"
      }
    ]
  },
  "zhigancao": {
    "name": "炙甘草",
    "category": "中药学习",
    "natureFlavor": "甘；平",
    "meridians": "心、肺、脾、胃",
    "summary": "这是甘草经蜜炙后的炮制品。传统教学重点在补脾和胃、益气复脉，理解它时应先看清“炙”字，不能直接照搬生甘草的用途。",
    "boundary": "炮制后仍有配伍与用药风险，不代表可以长期自行服用。",
    "sourceNote": "采用独立炙甘草条目，不以甘草概述替代。",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/prepared-liquorice-root",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "renshen": {
    "name": "人参",
    "category": "中药学习",
    "natureFlavor": "甘、微苦；微温",
    "meridians": "脾、肺、心、肾",
    "summary": "人参是传统补气药的代表。学习时可把补益脾肺之气、生津和安神作为线索；这些概念属于辨证理论，并不是所有疲劳都适合进补。",
    "boundary": "药物相互作用与不良反应可能发生；不可把人参当作急救措施。",
    "sourceNote": "不同资料的寒热与归经记载有差异。本条采用中科院资料的微温、归脾肺心肾；理工大学记为平、归心脾肺。",
    "sources": [
      {
        "publisher": "中国科学院上海有机化学研究所",
        "url": "https://sioc.cas.cn/kxcb/kxtp/tryw/202004/t20200414_5543221.html",
        "verified": "人参性味归经",
        "status": "正文已核验"
      },
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/ginseng",
        "verified": "来源、传统补气生津安神用途及相互作用提示",
        "status": "正文已核验"
      }
    ]
  },
  "baizhu": {
    "name": "白术",
    "category": "中药学习",
    "natureFlavor": "苦、甘；温",
    "meridians": "脾、胃",
    "summary": "白术以干燥根茎入药。传统学习中，它常出现在健脾益气、燥湿利水的讨论里，可帮助理解脾虚食少与水湿停留这两类配伍方向。",
    "boundary": "资料中的安胎属于传统术语，不可用于自行处理孕期问题。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "湖北省农业科学院中药材研究所",
        "url": "https://www.hbzyc.com.cn/show_7_118_1.html",
        "verified": "来源、性味归经及传统用途",
        "status": "正文已核验"
      }
    ]
  },
  "fuling": {
    "name": "茯苓",
    "category": "中药学习",
    "natureFlavor": "甘、淡；平",
    "meridians": "心、肺、脾、肾",
    "summary": "茯苓来自真菌的菌核，并非植物根。传统上常围绕利水渗湿、健脾与宁心展开，用它可学习水湿与脾运之间的理论联系。",
    "boundary": "茯苓与土茯苓不是同一种药；宁心不等于已证明能治疗所有失眠。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/indian-bread",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "danggui": {
    "name": "当归",
    "category": "中药学习",
    "natureFlavor": "甘、辛；温",
    "meridians": "肝、心、脾",
    "summary": "当归用的是植物的干燥根。传统本草同时强调养血与活血，常见于调经、血虚以及肠燥相关的配伍讨论，体现补与行并用的思路。",
    "boundary": "调经不意味着适合所有月经问题，也不是孕期可自行服用的保证。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/chinese-angelica",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "chuanxiong": {
    "name": "川芎",
    "category": "中药学习",
    "natureFlavor": "辛；温",
    "meridians": "肝、胆、心包",
    "summary": "川芎是一味根茎类药材。传统用途偏向活血行气与祛风止痛，常被用于讲解气血运行不畅相关的疼痛配伍。",
    "boundary": "不能把传统活血解释成现代抗凝药效，也不能用来判断现实头痛病因。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/szechean-lovage-rhizome",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "shudihuang": {
    "name": "熟地黄",
    "category": "中药学习",
    "natureFlavor": "甘；微温",
    "meridians": "肝、肾",
    "summary": "熟地黄由地黄炮制而成，传统认识重在滋阴补血、益精填髓。与生地黄放在一起比较，能看到炮制会改变中医用途的侧重点。",
    "boundary": "不能把熟地黄与生地黄互相替换；传统补血不等于已经证明可以纠正各种贫血。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/prepared-rehmannia-root",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      },
      {
        "publisher": "香港卫生署中医药规管办公室",
        "url": "https://www.cmro.gov.hk/html/gb/useful_information/gcmti/thematic_exhibitions/radix_rehmanniae/radix_rehmanniae.html",
        "verified": "生熟地来源与功能区别，注明参考2020版药典",
        "status": "正文已核验"
      }
    ]
  },
  "chenpi": {
    "name": "陈皮",
    "category": "中药学习",
    "natureFlavor": "苦、辛；温",
    "meridians": "脾、肺",
    "summary": "陈皮是橘及其栽培变种的干燥成熟果皮。传统上用理气健脾、燥湿化痰概括它的特点，常用于理解气滞与痰湿的关系。",
    "boundary": "厨房里随手晒干的果皮不等于经过鉴定、符合质量要求的药材。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/dried-tangerine-peel",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "guizhi": {
    "name": "桂枝",
    "category": "中药学习",
    "natureFlavor": "辛、甘；温",
    "meridians": "心、肺、膀胱",
    "summary": "桂枝取自肉桂植物的嫩枝。传统教学常用它讲解发汗解肌、温通经脉与助阳化气，和药用树皮肉桂应分开认识。",
    "boundary": "桂枝不是肉桂；辛温的传统属性不意味着所有怕冷或感冒都适用。",
    "sourceNote": "归经采用中国中医药报的心、肺、膀胱；理工大学页面列心、脾、肺，两种资料记载不同。",
    "sources": [
      {
        "publisher": "中国中医药报",
        "url": "https://www.cntcm.com.cn/m/content/202103/24/c165956.html",
        "verified": "嫩枝来源、性味归经及传统用途",
        "status": "正文已核验"
      },
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/cassia-twig",
        "verified": "来源及传统用途；归经异文不作为主值",
        "status": "正文已核验"
      }
    ]
  },
  "shengjiang": {
    "name": "生姜",
    "category": "中药学习",
    "natureFlavor": "辛；微温",
    "meridians": "肺、脾、胃",
    "summary": "生姜使用新鲜根茎。传统用途常围绕散寒、温中与止呕展开；它与干姜、炮姜虽有关联，却不是可以随意替换的同一饮片。",
    "boundary": "本页不展示传统“解鱼蟹毒”为现实处置办法；食物中毒或过敏不能靠姜处理。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/fresh-ginger",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "dazao": {
    "name": "大枣",
    "category": "中药学习",
    "natureFlavor": "甘；温",
    "meridians": "脾、胃",
    "summary": "大枣是枣的干燥成熟果实。传统方剂学习常用补中益气、养血安神来解释它的配伍角色，帮助理解甘味药的传统特点。",
    "boundary": "传统养血不等于吃枣能够替代贫血检查或治疗。",
    "sourceNote": "此处按理工大学条目列脾、胃；其他部分教材还列心经。各来源记载不完全一致。",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/chinese-date",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "shanzha": {
    "name": "山楂",
    "category": "中药学习",
    "natureFlavor": "酸、甘；微温",
    "meridians": "脾、胃、肝",
    "summary": "山楂以成熟果实入药。传统用途以消食健胃、行气散瘀为线索，尤其常用于讲解肉食积滞；生品与炒焦品还各有炮制讨论。",
    "boundary": "不能据此宣称山楂能替代降脂药或预防心血管病；本页不提供食疗处方。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/hawthorn-fruit",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "shenqu": {
    "name": "神曲",
    "category": "发酵药材",
    "natureFlavor": "甘、辛；温",
    "meridians": "脾、胃",
    "summary": "这里的神曲按常见六神曲理解，是谷物原料与其他药物共同发酵形成的制品。传统上以消食和胃为主要学习线索，而不是某一株植物。",
    "boundary": "原料和工艺存在地区差异；建神曲另有配方，不可等同，也不能以家用酒曲代替。",
    "sourceNote": "本条介绍常见六神曲。神曲原料与工艺存在地区差异，不代表全国统一药典单味标准。",
    "sources": [
      {
        "publisher": "人民卫生出版社人卫智数",
        "url": "https://rwzyzs.pmphai.com/gdsdetail/614594-289192",
        "verified": "神曲公开概述、性味归经、消食和胃及建神曲区别",
        "status": "正文已核验"
      }
    ]
  },
  "fabanxia": {
    "name": "法半夏",
    "category": "中药学习",
    "natureFlavor": "辛；温",
    "meridians": "脾、胃、肺",
    "summary": "法半夏是半夏经过规定炮制得到的饮片。传统用途侧重燥湿化痰，可与生半夏、姜半夏对照学习，但名称相近不代表可以相互替代。",
    "boundary": "生半夏具有毒性；不得展示自行炮制、品尝鉴别或直接服用的方法，法半夏也不等于没有风险。",
    "sourceNote": "本条参考专业审核二级平台，非药典官方原文。半夏不同炮制品分开介绍，不混用生半夏资料。",
    "sources": [
      {
        "publisher": "中国医药信息查询平台（条目注明专业审核）",
        "url": "https://m.dayi.org.cn/cmedical/1116104",
        "verified": "法半夏独立条目、辛温、燥湿化痰及乌头类配伍提示",
        "status": "正文已核验"
      },
      {
        "publisher": "中国医药信息查询平台／中国中医科学院西苑医院专家答疑",
        "url": "https://m.dayi.org.cn/qa/341056.html",
        "verified": "法半夏独立说明及脾胃肺归经",
        "status": "正文已核验"
      }
    ]
  },
  "lianqiao": {
    "name": "连翘",
    "category": "中药学习",
    "natureFlavor": "苦；微寒",
    "meridians": "肺、心、小肠",
    "summary": "连翘主要以果实入药。传统认识常归纳为清热解毒、消肿散结与疏散风热；青翘和老翘的区别与采收成熟程度有关。",
    "boundary": "中医“解毒”并非对一切毒物有效，也不等于可以替代感染的诊断与治疗。",
    "sourceNote": "仅介绍传统用途，资料中的实验药理概述不能直接理解为人体已证实疗效。",
    "sources": [
      {
        "publisher": "广东省药品监督管理局事务中心安安网",
        "url": "https://www.anan.gov.cn/anan/mrkpnew/202505/6c5862cf5ea444ac96ff96e496a5062f.shtml",
        "verified": "果实、青老翘区别及性味归经传统用途",
        "status": "正文已核验"
      }
    ]
  },
  "laifuzi": {
    "name": "莱菔子",
    "category": "中药学习",
    "natureFlavor": "辛、甘；平",
    "meridians": "肺、脾、胃",
    "summary": "莱菔子就是萝卜的干燥成熟种子。传统用途围绕消食除胀、降气化痰展开，适合用来认识药材的使用部位会影响其身份。",
    "boundary": "种子条目的用途不能直接移植给日常食用的萝卜，也不能由腹胀自行推定证型。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/radish-seed",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "beishashen": {
    "name": "北沙参",
    "category": "中药学习",
    "natureFlavor": "甘、微苦；微寒",
    "meridians": "肺、胃",
    "summary": "北沙参来自珊瑚菜的根。传统上常用于讲解养阴清肺和益胃生津，可与麦冬、玉竹比较它们在养阴类配伍中的特点。",
    "boundary": "北沙参与南沙参来源不同，不可把两者的数据、图片和用途混在一个条目里。",
    "sourceNote": "",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/coastal-glehnia-root",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      }
    ]
  },
  "maidong": {
    "name": "麦冬",
    "category": "中药学习",
    "natureFlavor": "甘、微苦；微寒",
    "meridians": "心、肺、胃",
    "summary": "麦冬的传统用途多围绕养阴、生津、润肺与清心展开。学习时可以关注燥与津液不足的理论联系，而不要把“润”当成通用保健承诺。",
    "boundary": "口干或咳嗽都有多种原因；药理研究、传统用途与已证实的临床疗效不是同一层证据。",
    "sourceNote": "此处采用海南官方科普的微寒；浸会大学部分资料记为凉。这里不提供剂量或疗程。",
    "sources": [
      {
        "publisher": "海南省药物警戒中心",
        "url": "https://amr.hainan.gov.cn/himpa/adr/kpxc/202508/t20250819_3915372.html",
        "verified": "性味归经、传统用途及不良反应提醒",
        "status": "正文已核验"
      }
    ]
  },
  "shengdihuang": {
    "name": "生地黄",
    "category": "中药学习",
    "natureFlavor": "甘、苦；寒",
    "meridians": "心、肝、肾",
    "summary": "生地黄是地黄的未熟制饮片，传统学习侧重清热凉血与养阴生津。将它和熟地黄并列，能帮助记住同源药材也有不同的炮制身份。",
    "boundary": "这里不是鲜地黄，也不是熟地黄；不能依据传统凉血概念处理现实出血。",
    "sourceNote": "此处采用中国中医药报的甘、苦、寒；部分标准只列甘、寒。不同资料记载有差异。",
    "sources": [
      {
        "publisher": "中国中医药报",
        "url": "https://www.cntcm.com.cn/content/202109/08/c180660.html",
        "verified": "性味归经、清热凉血养阴生津及名称区别",
        "status": "正文已核验"
      },
      {
        "publisher": "香港卫生署中医药规管办公室",
        "url": "https://www.cmro.gov.hk/html/gb/useful_information/gcmti/thematic_exhibitions/radix_rehmanniae/radix_rehmanniae.html",
        "verified": "鲜地、生地、熟地区别",
        "status": "正文已核验"
      }
    ]
  },
  "yuzhu": {
    "name": "玉竹",
    "category": "中药学习",
    "natureFlavor": "甘；微寒",
    "meridians": "肺、胃",
    "summary": "玉竹以根茎入药。传统本草常从养阴润燥、生津止渴来介绍它，适合与北沙参、麦冬对照学习养阴药各自的特点。",
    "boundary": "玉竹并非黄精；药食文化介绍不能当作降糖或抗衰老疗效承诺。",
    "sourceNote": "本条采用理工大学微寒；浸会大学部分资料记平。不同来源的寒热记载不完全一致。",
    "sources": [
      {
        "publisher": "香港理工大学中药资料库",
        "url": "https://herbaltcm.sn.polyu.edu.hk/sc/herbal/fragrant-solomonseal-rhizome",
        "verified": "性味、归经、来源及传统功效",
        "status": "正文已核验"
      },
      {
        "publisher": "香港浸会大学药用植物图像数据库",
        "url": "https://sys01.lib.hkbu.edu.hk/cmed/mmid/detail.php?lang=chs&pid=B00122",
        "verified": "其性味记甘平，作为异文记录",
        "status": "搜索索引核验"
      }
    ]
  },
  "bingtang": {
    "name": "冰糖",
    "category": "食品与本草文化",
    "natureFlavor": "甘；平（传统文献描述）",
    "meridians": "脾、肺（传统文献描述）",
    "summary": "冰糖首先是结晶糖类食品。部分传统本草用和胃、润肺等概念描述它；在本页中，这些只作为饮食文化记载，并不表示糖能够治疗咳嗽。",
    "boundary": "不要把冰糖视作止咳药或无风险补品；本页不采用治疗糖尿病、高血压等说法。",
    "sourceNote": "传统描述参考本草文化汇编，食品身份参考广西疾控的蔗糖说明。冰糖不是这里所称的药典标准药材，不采用资料中的现代疗效宣称。",
    "sources": [
      {
        "publisher": "中国医药信息查询平台（传统文献二级汇编）",
        "url": "https://www.dayi.org.cn/cmedical/1113793",
        "verified": "仅核传统性味归经及本草文化记载",
        "status": "正文已核验"
      },
      {
        "publisher": "广西壮族自治区疾病预防控制中心",
        "url": "https://www.gxcdc.org.cn/html/2023/jkzs_1030/14395.html",
        "verified": "冰糖属于蔗糖与添加糖的食品身份",
        "status": "正文已核验"
      }
    ]
  },
  "gegen": {
    "name": "葛根",
    "category": "中药学习",
    "natureFlavor": "甘、辛；凉",
    "meridians": "脾、胃",
    "summary": "葛根是根类药材。传统学习重点包括解肌退热、生津与升阳止泻，常用于认识同一药材在不同辨证和炮制讨论中的作用侧重。",
    "boundary": "葛根饮片不能等同葛根粉食品；本页也不把粉葛条目直接作为野葛来源证明。",
    "sourceNote": "本条葛根身份按野葛干燥根区分。性味与传统用途参考南医科普；归经列脾、胃，其他部分资料还列肺，不与粉葛混为一条。",
    "sources": [
      {
        "publisher": "南方医科大学岭南中草药科普基地",
        "url": "https://portal.smu.edu.cn/lnzcykpjd/info/1048/1049.htm",
        "verified": "性味归经和传统用途",
        "status": "正文已核验"
      },
      {
        "publisher": "中国医药信息查询平台",
        "url": "https://www.dayi.org.cn/cmedical/301051.html",
        "verified": "单独野葛来源；归经列脾胃肺的异文",
        "status": "正文已核验"
      }
    ]
  },
  "needle": {
    "name": "针灸耗材",
    "category": "游戏器具",
    "natureFlavor": null,
    "meridians": null,
    "summary": "针具等耗材属于医疗器具，不具有药材的性味与归经。游戏仅用于认识器具与库存，不教授自行针刺。",
    "boundary": "真实针灸应由合格专业人员进行，不能照游戏自行操作。",
    "sourceNote": "此项为游戏器具说明，不列入药材科普。",
    "sources": []
  }
};
export const materialFormulaUses=(id:MaterialId)=>id==='needle'?[]:FORMULAS.filter(f=>(f.recipe[id]??0)>0);
