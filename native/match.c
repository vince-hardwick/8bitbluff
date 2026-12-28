// Bank 1 is mapped for dealing and scoring. The fixed caller restores
// bank 6 before drawing a single pixel.
#include "poker.h"
void beginHand(void){
 resetLine();
 u8 i,j,c;
 hand=savedGame.number;btn=savedGame.dealer;
 small=savedGame.small;blind=savedGame.big;
 proc(0x605b);
 blip(SHUFFLE);
 for(i=0;i<52;i++)deck[i]=i;
 for(i=51;i;i--){
  j=uniform(i+1);
  c=deck[i];deck[i]=deck[j];deck[j]=c;
 }
 left=52;
 for(i=0;i<4;i++)h[(i&1)^(!btn)][i/2]=deck[--left];
 visibleBoard=street=stage=preRaise=vpip=lastMove=handDone=locked=acted=raises=0;
 myscore=cpuscore=0;folded=NOT;allAt=NOT;
 last=blind;actor=btn;
 u16 cap=min(stack[0],stack[1]);
 current[btn]=min(small,cap);current[!btn]=min(blind,cap);
 pot=current[0]+current[1];
 for(i=0;i<2;i++)stack[i]-=current[i];

}
void scoreMatch(void){
 if(vpip)me->entered++;
 if(preRaise)me->raised++;
 me->played++;
 lastPot=pot;pot=0;
 handDone=1;
 if(finished){
  me->matches++;
  if(!winner){
   me->titles++;if(expert)me->expert++;
   if(eventId&&eventId!=LEAGUE&&(!tour(eventId)||roundIndex==3)){
    u16 *wins=&lib.awards[eventId-1];
    if(*wins<65535)(*wins)++;
   }
  }
 }
}
