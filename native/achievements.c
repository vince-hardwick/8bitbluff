// Bank 4. Each checklist page occupies one byte for the player.
#include "poker.h"
enum { POT_WIN=1, SHOW_WIN=2, ALL_IN_WIN=4 };
enum { THREE=1, FIVE=2, MATCH_WIN=4, EXPERT_WIN=8, COMEBACK_WIN=16,
       ALL_RIVALS=32, ALL_EVENTS=64, LEAGUE_WIN=128 };

static u8 handTiers(u16 score){
 // Flush through royal flush occupy bits 3..7. All lower tiers count.
 u8 rank=category(score),tiers=0;
 for(u8 i=5;i<=rank;i++)tiers|=1<<(i-2);
 return tiers;
}
static void milestones(Achievements *a,u16 streak,u16 titles){
 if(streak>=3)a->milestones|=THREE;
 if(streak>=5)a->milestones|=FIVE;
 if(a->rivals==255)a->milestones|=ALL_RIVALS;
 if(a->events==255)a->milestones|=ALL_EVENTS;
 if(titles)a->milestones|=LEAGUE_WIN;
}
// Keep highlights for this result only. They never enter the save.
u8 fresh[4];
u8 firstNewPage;
void earnAchievements(void){
 Achievements *a=&lib.earned;
 copy(fresh,(const u8*)a,4);
 if(!winner){
  a->hands|=POT_WIN;
  if(folded==NOT){
   a->hands|=SHOW_WIN|handTiers(myscore);
   if(locked)a->hands|=ALL_IN_WIN;
  }
  if(finished){
   a->milestones|=MATCH_WIN;
   if(lowStack)a->milestones|=COMEBACK_WIN;
   if(expert)a->milestones|=EXPERT_WIN;
   if(sameRival)a->rivals|=1<<rules.villain;
   // scoreMatch has already applied the event's final-round rule.
   if(eventId&&eventId!=LEAGUE&&lib.awards[eventId-1])
    a->events|=1<<(eventId-1);
  }
 }
 // Only a paid balance qualifies. Adding the stacks fits in a word,
 // whereas multiplying a player's stack by ten could overflow it.
 if(!finished&&stack[hero]<=(stack[hero]+stack[cpu])/10)lowStack=1;
 milestones(a,me->streak,lib.league.titles);
 firstNewPage=4;
 for(u8 i=0;i<4;i++){
  fresh[i]^=((const u8*)a)[i];
  if(fresh[i]&&firstNewPage==4)firstNewPage=i;
 }
}
