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
static u8 fresh[4];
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

static const char *const pages[]={"HANDS","MILESTONES","RIVALS","EVENTS"};
static const char *const goals[]={
 "WIN A POT","WIN A SHOWDOWN","WIN AN ALL-IN","FLUSH OR BETTER",
 "FULL HOUSE OR BETTER","FOUR OF A KIND OR BETTER","STRAIGHT FLUSH OR BETTER","ROYAL FLUSH",
 "WIN 3 HANDS IN A ROW","WIN 5 HANDS IN A ROW","WIN A MATCH","WIN A MATCH ON EXPERT",
 "WIN A MATCH FROM 10% OR LESS","BEAT ALL 8 RIVALS","WIN ALL 8 EVENTS","WIN A LEAGUE TITLE"
};
static const char *const hints[]={
 "HAND RANKS REQUIRE A SHOWDOWN WIN",
 "COMEBACK   10% OR LESS AFTER A HAND",
 "WIN A MATCH WITHOUT SWITCHING RIVAL",
 "COMPLETE EVERY ROUND OF THE EVENT"
};
void checklist(u8 player){
 const u8 *flags=(const u8*)&lib.earned[player];
 u8 recent=playing&&handDone&&player==cfg.player&&firstNewPage<4;
 u8 count=0,tab=recent?firstNewPage:0;
 for(u8 i=0;i<4;i++)for(u8 n=flags[i];n;n>>=1)count+=n&1;
 for(;;){
  head("ACHIEVEMENTS");
  put(12,12,CYAN,lib.tab[player].name);
  put(80,12,GOLD,pages[tab]);
  num(160,12,WHITE,tab+1);text("/4");
  num(204,12,GREEN,count);text("/32");
  at(0,3);
  for(u8 i=0;i<32;i++){ink=i<count?96:72;paint(156);}
  for(u8 i=0;i<8;i++){
   u8 y=36+16*i,won=flags[tab]&(1<<i);
   num(12,y,won?GOLD:7,i+1);
   px(32,y);ink=won?WHITE:7;
   if(tab<2)text(goals[tab*8+i]);
   else if(tab==2){text("BEAT ");text(faces[i]);}
   else{text("WIN ");text(eventNames[i]);}
   if(recent&&(fresh[tab]&won))put(208,y,GOLD,"NEW");
   else put(208,y,won?GREEN:7,won?"YES":"-");
  }
  centred(162,hints[tab],SMALL|CYAN);
  put(12,178,WHITE,"1 PREV   2 NEXT");
  right(244,178,GOLD,"SPACE BACK");
  viewFlip();
  u8 k=get(ACHIEVEMENTS);
  if(k==' ')return;
  if(k=='1')tab=(tab+3)&3;
  if(k=='2')tab=(tab+1)&3;
 }
}
