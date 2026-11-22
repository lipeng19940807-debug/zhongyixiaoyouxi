import {careAdvanceTarget} from './care-progress.js';
import {availableCases,closePeriod,type Game} from './model.js';

export type PeriodReviewIntent={route:'closeDay';day:number;period:number;targetDay:number;prepaidTarget?:number};

/** Submit only the calendar segment shown on the review page. No new settlement rules. */
export function closePeriodFromReview(game:Game,expected:PeriodReviewIntent):Game{
 if(expected.route!=='closeDay'||game.route!=='closeDay'||game.day!==expected.day||
    game.period!==expected.period||careAdvanceTarget(game)!==expected.targetDay||
    game.careTimeline?.pendingAdvance?.targetDay!==expected.prepaidTarget)return game;
 return closePeriod(game,expected.period);
}

/** Count visitors who have not started; active and parked drafts are reported separately. */
export function waitingToStart(g:Game):number{
 const started=new Set([g.draft?.caseId,...Object.keys(g.parkedDrafts??{})]);
 return availableCases(g).filter(c=>!started.has(c.id)).length;
}
