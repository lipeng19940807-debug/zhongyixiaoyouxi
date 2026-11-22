import caseData from './unified-clinical-cases.json' with {type:'json'};
import inquiryOptions from './unified-inquiry-options.json' with {type:'json'};

type Question = [
 title:string, question:string, answer:string, partialQuestion:string, partialAnswer:string,
];
type UnifiedClinicalSeed = {
 id:string;
 name:string;
 day:number;
 portrait:string;
 quote:string;
 observation:string;
 tongue:string;
 pulse:string;
 eight:[string,string,string,string];
 pattern:string;
 method:string;
 differential:string;
 formula:string|null;
 needle:[id:string,name:string][];
 questions:[Question,Question,Question];
};

export const UNIFIED_CLINICAL_SEEDS = caseData as UnifiedClinicalSeed[];
const byId = new Map(UNIFIED_CLINICAL_SEEDS.map(seed => [seed.id,seed]));
export const unifiedClinicalSeed = (caseId:string) => byId.get(caseId);
export const CLINICAL_INQUIRY_FACTS = ['course','general','associated'] as const;

type AuthoredInquiry = {
 title:string;
 complete:{question:string;feedback:string};
 partial:{question:string;answer:string;feedback:string};
 repeat:{question:string;answer:string;feedback:string};
};
const authoredInquiries:Readonly<Record<string,readonly AuthoredInquiry[]>> = inquiryOptions;

export function unifiedInquiryRounds(caseId:string) {
 const seed = unifiedClinicalSeed(caseId);
 if (!seed) return;
 return seed.questions.map((_, index) => {
  const authored = authoredInquiries[caseId]?.[index];
  if (!authored) throw new Error(`Missing authored inquiry: ${caseId}/${index}`);
  // Keep the original A/B/C → 0/5/10 mapping: saved answers store keys, not points.
  const complete = (seed.day + index) % 3;
  const options = (['A','B','C'] as const).map((key, position) => {
   // The 10-point answer is deliberately absent: the caller uses the original fact.
   if (position === complete) return {key, ...authored.complete, points:10 as const};
   if (position === (complete + 1) % 3) return {key, ...authored.partial, points:5 as const};
   return {key, ...authored.repeat, points:0 as const};
  });
  return {factId:CLINICAL_INQUIRY_FACTS[index], title:authored.title, options};
 });
}
