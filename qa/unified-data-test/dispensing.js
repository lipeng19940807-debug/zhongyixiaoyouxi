import { EXPANDED_HERBS, HERB_IDS, FORMULAS } from './content.js';
import { freshBrew, brewTick } from './dream.js';
export const BREW_SOURCES = [
    { title: '香港卫生署 · 煎药常识', url: 'https://www.cmro.gov.hk/html/b5/useful_information/public_health/exhibit_boards/Preparing_Herbal_Decoctions.html' },
    { title: '中国中医科学院眼科医院药师 · 中药煎服（北京卫健委转载）', url: 'https://wjw.beijing.gov.cn/bmfw_20143/jkzs/jksh/202608/t20260825_4835811.html' }
];
const ordinary = new Set(['baishao', 'zhigancao', 'renshen', 'baizhu', 'fuling', 'danggui', 'chuanxiong', 'shudihuang', 'chenpi', 'guizhi', 'shengjiang', 'dazao', 'gegen']);
const expandedHerbIds = new Set(EXPANDED_HERBS.map(([id]) => id));
export function dispensingProfile(formula, recipe) {
    const standard = ['A', 'B', 'C', 'guizhi', 'yigong', 'bazhen', 'guizhi-gegen'].includes(formula) && HERB_IDS.filter(id => recipe[id] > 0).every(id => ordinary.has(id));
    return { standard, note: standard ? '本馆常规煎药关：浸润、两煎、滤汁后合并核签。' : formula === 'baohe' ? '保和丸原方为丸剂，本关只核对研习配方药包，不套用汤剂煎法。' : '本方含需另行核对的药味或制法，本关先调剂核签，不套用通用煎药操作。' };
}
export const recipeSignature = (formula, recipe) => formula + ':' + HERB_IDS.map(id => id + '=' + (recipe[id] ?? 0)).join(',');
export const currentWeighHerb = (s) => HERB_IDS.find(id => s.recipe[id] > 0 && s.weighed[id] !== s.recipe[id]);
export const sameDispensingRecipe = (s, formula, recipe) => recipeSignature(s.formula, s.recipe) === recipeSignature(formula, recipe);
export const dispensingComplete = (s, formula, recipe) => !!s && s.stage === 'done' && sameDispensingRecipe(s, formula, recipe);
export function freshDispensing(formula, recipe) {
    return { version: 1, formula, recipe: structuredClone(recipe), stage: 'weigh', weighed: {}, grams: 0, soak: 0, brew: freshBrew(), round: 1, filtered: [], paused: true, assist: false, usedAssist: false, retries: 0, nameChecked: false, labelChecked: false };
}
export function dispensingAction(s, a) {
    const n = structuredClone(s);
    if (s.stage === 'done')
        return s;
    const current = currentWeighHerb(n);
    switch (a.type) {
        case 'pause':
            n.paused = true;
            break;
        case 'resume':
            if (['soak', 'heat'].includes(n.stage) && n.brew.stage !== 'burned')
                n.paused = false;
            break;
        case 'assist':
            n.assist = !n.assist;
            n.usedAssist = n.usedAssist || n.assist;
            break;
        case 'measure':
            if (n.stage !== 'weigh' || !current)
                return s;
            if (!Number.isSafeInteger(a.grams) || a.grams < 0 || a.grams > 999)
                throw Error('称量须为0至999的整数克。');
            n.grams = a.grams;
            break;
        case 'weigh':
            if (n.stage !== 'weigh' || !current)
                return s;
            if (n.grams !== n.recipe[current])
                throw Error('这味药的克数还没有与处方对齐。');
            n.weighed[current] = n.grams;
            n.grams = 0;
            if (!currentWeighHerb(n))
                n.stage = dispensingProfile(n.formula, n.recipe).standard ? 'soak' : 'pack';
            break;
        case 'tick': {
            if (n.paused || !Number.isFinite(a.dt) || a.dt <= 0)
                return s;
            const dt = Math.min(.5, a.dt);
            if (n.stage === 'soak') {
                n.soak = Math.min(6, n.soak + dt);
                if (n.soak === 6)
                    n.paused = true;
            }
            else if (n.stage === 'heat') {
                // Reuse the apprenticeship heat engine. All seconds/heat units are game
                // compression, never a real prescription's temperature or boiling time.
                if (n.assist) {
                    n.brew.fire = n.brew.boiled ? 40 : 85;
                    n.brew.off = false;
                }
                n.brew = brewTick(n.brew, dt);
                if (n.brew.stage === 'burned' || n.brew.stable >= 6)
                    n.paused = true;
            }
            break;
        }
        case 'heat':
            if (n.stage !== 'soak' || n.soak < 6)
                throw Error('先让饮片充分浸润。');
            n.stage = 'heat';
            n.brew = { ...freshBrew(), stage: 'heat', water: 85, fire: 85 };
            n.paused = false;
            break;
        case 'fire':
            if (n.stage !== 'heat' || n.brew.stage === 'burned')
                return s;
            if (![0, 30, 55, 85].includes(a.value))
                return s;
            n.brew.fire = a.value;
            n.brew.off = a.value === 0;
            n.brew.adjustments++;
            break;
        case 'filter':
            if (n.stage !== 'heat' || n.brew.stage === 'burned' || !n.brew.boiled || n.brew.stable < 6)
                throw Error('先起沸，再守住小火这一段。');
            n.stage = 'filter';
            n.brew = { ...n.brew, stage: 'pour', off: true, fire: 0, poured: 0 };
            n.paused = true;
            break;
        case 'pour':
            if (n.stage !== 'filter')
                return s;
            if (!Number.isFinite(a.value) || a.value < 0 || a.value > 100)
                return s;
            n.brew.poured = Math.max(n.brew.poured, a.value);
            break;
        case 'collect':
            if (n.stage !== 'filter' || n.brew.poured < 100)
                throw Error('先把本煎药液滤出。');
            if (!n.filtered.includes(n.round))
                n.filtered.push(n.round);
            if (n.round === 1) {
                n.round = 2;
                n.stage = 'heat';
                n.brew = { ...freshBrew(), stage: 'heat', water: 70, fire: 85 };
                n.paused = true;
            }
            else
                n.stage = 'pack';
            break;
        case 'retry':
            if (n.stage !== 'heat' || n.brew.stage !== 'burned')
                return s;
            n.brew = { ...freshBrew(), stage: 'heat', water: n.round === 1 ? 85 : 70, fire: 85 };
            n.paused = true;
            n.retries++;
            break;
        case 'name':
            if (n.stage === 'pack')
                n.nameChecked = !n.nameChecked;
            break;
        case 'label':
            if (n.stage === 'pack')
                n.labelChecked = !n.labelChecked;
            break;
        case 'pack':
            if (n.stage !== 'pack' || !n.nameChecked || !n.labelChecked)
                throw Error('先核对患者姓名和处方药签。');
            n.stage = 'done';
            n.paused = true;
            break;
    }
    return n;
}
export function validDispensing(v) {
    const s = v;
    if (!s || s.version !== 1 || !FORMULAS.some(f => f.id === s.formula) || !s.recipe || s.recipe.needle !== 0 || !HERB_IDS.some(id => s.recipe[id] > 0))
        return false;
    if (!HERB_IDS.every(id => {
        if (!Object.hasOwn(s.recipe, id))
            return expandedHerbIds.has(id);
        const grams = s.recipe[id];
        return Number.isSafeInteger(grams) && grams >= 0 && grams <= 999;
    }))
        return false;
    if (!['weigh', 'soak', 'heat', 'filter', 'pack', 'done'].includes(s.stage) || !s.weighed || typeof s.weighed !== 'object' || Array.isArray(s.weighed) || !Object.entries(s.weighed).every(([id, g]) => HERB_IDS.includes(id) && s.recipe[id] > 0 && g === s.recipe[id]))
        return false;
    if (!Number.isSafeInteger(s.grams) || s.grams < 0 || s.grams > 999 || !Number.isFinite(s.soak) || s.soak < 0 || s.soak > 6 || ![1, 2].includes(s.round) || !Array.isArray(s.filtered) || s.filtered.length > 2 || new Set(s.filtered).size !== s.filtered.length || !s.filtered.every(x => x === 1 || x === 2) || !Number.isSafeInteger(s.retries) || s.retries < 0)
        return false;
    if (!['paused', 'assist', 'usedAssist', 'nameChecked', 'labelChecked'].every(k => typeof s[k] === 'boolean'))
        return false;
    const b = s.brew;
    if (!b || !['check', 'heat', 'pour', 'burned'].includes(b.stage) || !['off', 'boiled'].every(k => typeof b[k] === 'boolean') || !['water', 'fire', 'heat', 'stable', 'hot', 'poured', 'adjustments'].every(k => Number.isFinite(b[k])))
        return false;
    if (b.water < 0 || b.water > 100 || b.fire < 0 || b.fire > 100 || b.heat < 0 || b.heat > 120 || b.stable < 0 || b.stable > 12 || b.hot < 0 || b.poured < 0 || b.poured > 100 || !Number.isSafeInteger(b.adjustments) || b.adjustments < 0)
        return false;
    if (s.stage !== 'weigh' && currentWeighHerb(s))
        return false;
    const standard = dispensingProfile(s.formula, s.recipe).standard;
    if (['heat', 'filter'].includes(s.stage) && (!standard || s.soak < 6))
        return false;
    if (s.round === 2 && !s.filtered.includes(1))
        return false;
    if (standard && ['pack', 'done'].includes(s.stage) && (s.soak < 6 || s.filtered.length !== 2))
        return false;
    if (s.assist && !s.usedAssist)
        return false;
    if (['weigh', 'soak'].includes(s.stage) && b.stage !== 'check')
        return false;
    if (s.stage === 'heat' && !['heat', 'burned'].includes(b.stage))
        return false;
    if (s.stage === 'filter' && (b.stage !== 'pour' || !b.off || !b.boiled || b.stable < 6))
        return false;
    if (['heat', 'filter'].includes(s.stage) && JSON.stringify(s.filtered) !== JSON.stringify(s.round === 1 ? [] : [1]))
        return false;
    if (standard && ['pack', 'done'].includes(s.stage) && (JSON.stringify(s.filtered) !== '[1,2]' || s.round !== 2 || b.stage !== 'pour' || b.poured !== 100 || !b.off))
        return false;
    if (!standard && ['pack', 'done'].includes(s.stage) && (b.stage !== 'check' || s.filtered.length !== 0))
        return false;
    return s.stage !== 'done' || s.nameChecked && s.labelChecked;
}
export const dispensingSummary = (s) => `${Object.keys(s.weighed).length}味饮片按克核对；${dispensingProfile(s.formula, s.recipe).standard ? '两煎药液已滤出合并' : '研习药包已核签'}${s.usedAssist ? '；使用过操作辅助' : ''}${s.retries ? '；本轮重试' + s.retries + '次' : ''}。`;
