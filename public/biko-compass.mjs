export const catalogue=Object.freeze({
 story:{label:['الحكايات','Stories'],tip:['اقرؤوا قصة قصيرة مع بيكو، ودعوا الطفل يتخيّل لها نهاية.','Read a short Biko story together, then invite your child to imagine an ending.'],url:'/club-stories.html'},
 create:{label:['الرسم والتلوين','Drawing and coloring'],tip:['لوّنوا مشهدًا معًا، ودعوا الطفل يحكي قصته بطريقته.','Color a scene together and let your child tell the story of the picture.'],url:'/club-play.html#paint-title'},
 puzzles:{label:['الألغاز','Puzzles'],tip:['جرّبوا لغزًا واحدًا معًا، ثم اسألوا الطفل عن الخطوة التي ساعدته.','Try one puzzle together, then ask what step helped your child.'],url:'/club-quests.html'}
});
export function summarize(seen,picked){
 if(!['story','create','puzzles'].includes(seen))seen=null;
 if(!['story','create','puzzles'].includes(picked))picked=null;
 return {today:seen,next:picked,suggestion:catalogue[picked??seen]??null};
}
