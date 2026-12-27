// Bank 1 is mapped for dealing and scoring. The fixed caller restores
// bank 6 before drawing a single pixel.
#include "poker.h"
void beginHand(void){
 resetLine();
 u8 i,j,c;
 hand++;
 if(hand>1){
  btn=!btn;
  if(rules.period&&(hand-1)%rules.period==0){
   blind=min(20000,blind*2);small=min(20000,small*2);
  }
 }
 proc(0x605b);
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
void beginMatch(void){
 playing=1;finished=0;expert=rules.level==2;
 hand=btn=0;
 me=&lib.tab[cfg.player];
 stack[0]=rules.st[0];stack[1]=rules.st[1];
 blind=rules.bb;small=rules.sb;
 beginHand();
}
void scoreMatch(void){
 if(vpip)me->entered++;
 if(preRaise)me->raised++;
 me->played++;
 lastPot=pot;pot=0;
 handDone=1;
 if(!stack[0]||!stack[1]){
  finished=1;me->matches++;
  if(!winner){
   me->titles++;if(expert)me->expert++;
   if(eventId&&eventId!=LEAGUE&&(!tour(eventId)||roundIndex==3)){
    u16 *wins=&lib.awards[cfg.player][eventId-1];
    if(*wins<65535)(*wins)++;
   }
  }
 }
}
