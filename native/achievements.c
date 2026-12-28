// Bank 4. Each checklist page occupies one byte per player.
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
// A lucky win keeps the actual showdown. Best hand alone could be a
// split or a loss. Reject damaged examples before indexing card tables.
static u8 luckyTiers(const u8 *cards){
 for(u8 i=0;i<9;i++){
  if(cards[i]>=52)return 0;
  for(u8 j=0;j<i;j++)if(cards[i]==cards[j])return 0;
 }
 copy(temp,cards,2);copy(temp+2,cards+4,5);
 return handTiers(outScore(7));
}
// Historical match totals alone say nothing about the opponent. Only
// completed events and the retained League draw identify past rivals.
static const u8 eventRivals[]={15,15,1<<REX,1<<RUBY,1<<DUKE,1<<ACE,1<<RUBY,15};
void restoreAchievements(void){
 for(u8 i=0;i<4;i++){
  Achievements *a=&lib.earned[i];
  Record *r=&lib.tab[i];
  if(r->won)a->hands|=POT_WIN;
  if(r->victories)a->hands|=SHOW_WIN;
  if(r->good)a->hands|=ALL_IN_WIN;
  if(r->lucky)a->hands|=luckyTiers(r->luckyCards);
  // The best hand has no outcome field. It is safe to use when the
  // entire record consists of outright wins at showdown.
  if(r->best&&r->played&&r->played==r->victories&&r->won==r->played&&
     r->shown==r->played&&!r->ties&&!r->folds&&!r->stole)
   a->hands|=handTiers(r->best);
  if(r->titles)a->milestones|=MATCH_WIN;
  if(r->expert)a->milestones|=EXPERT_WIN;
  for(u8 j=0;j<8;j++)if(lib.awards[i][j]){
   a->events|=1<<j;
   a->rivals|=eventRivals[j];
  }
  // Chip and a Chair starts with 100 of 4,000. Even doubling up
  // leaves at most 200 after the first payout, before the match win.
  if(lib.awards[i][CHIP_CHAIR-1])a->milestones|=COMEBACK_WIN;
  a->rivals|=defeatedLeagueRivals(i);
  milestones(a,r->streak,lib.league[i].titles);
 }
}

// Keep highlights for this result only. They never enter the save.
u8 fresh[4];
u8 firstNewPage;
void earnAchievements(void){
 Achievements *a=&lib.earned[cfg.player];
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
   if(eventId&&eventId!=LEAGUE&&lib.awards[cfg.player][eventId-1])
    a->events|=1<<(eventId-1);
  }
 }
 // Only a paid balance qualifies. Adding the stacks fits in a word,
 // whereas multiplying a player's stack by ten could overflow it.
 if(!finished&&stack[hero]<=(stack[hero]+stack[cpu])/10)lowStack=1;
 milestones(a,me->streak,lib.league[cfg.player].titles);
 firstNewPage=4;
 for(u8 i=0;i<4;i++){
  fresh[i]^=((const u8*)a)[i];
  if(fresh[i]&&firstNewPage==4)firstNewPage=i;
 }
}
