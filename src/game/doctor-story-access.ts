import {comicRewardId} from './comic-reading.js';
import type {ComicProgress} from './comic-progress.js';
import {cumulativeVirtue} from './learning.js';
import type {Game} from './model.js';

export const DOCTOR_STORY_ENTRANCES={
 'li-ke-novel-comic12-v1':{era:'近现代',portrait:'light3d/master-like-standing-v1.webp',threshold:2},
 'sun_simiao-comic12-v1':{era:'唐代',portrait:'light3d/master-sun-standing-v1.webp',threshold:3},
 'zhang_zhongjing-comic12-v1':{era:'东汉',portrait:'light3d/master-zhang-standing-v1.webp',threshold:5},
 'yue_meizhong-comic12-v1':{era:'近现代',portrait:'light3d/master-yue-standing-v1.webp',threshold:7},
 'cheng_danan-comic12-v1':{era:'近现代',portrait:'light3d/master-cheng-standing-v1.webp',threshold:9},
 'huangfu_mi-comic12-v1':{era:'魏晋',portrait:'light3d/master-huangfu-standing-v1.webp',threshold:12},
 'cheng_xinnong-comic12-v1':{era:'近现代',portrait:'light3d/master-chengn-standing-v1.webp',threshold:15},
} satisfies Record<string,{era:string;portrait:string;threshold:number;comicPortrait?:true}>;

export function storyEntrance(id:string):{era:string;portrait:string;threshold:number;comicPortrait?:true}|undefined{
 return DOCTOR_STORY_ENTRANCES[id as keyof typeof DOCTOR_STORY_ENTRANCES];
}
export function storyAccess(game:Pick<Game,'learning'|'visits'>,id:string,progress:ComicProgress){
 const threshold=storyEntrance(id)?.threshold??Infinity;
 const completed=Boolean(game.learning?.claimed.includes(comicRewardId(id)));
 const previouslyRead=completed||progress.collected||progress.visited.length>0;
 const virtue=cumulativeVirtue(game);
 return {threshold,virtue,completed,previouslyRead,open:previouslyRead||virtue>=threshold};
}
