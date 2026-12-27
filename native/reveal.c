// Bank 6. All inputs are observations from the exposed simulation.
// Never inspect the shuffled deck to highlight a forthcoming card.
#include "poker.h"

static void chance(u8 x,u8 colour,const char *name,u8 n){
 put(x,136,colour,name);space();number(n);glyph('%');
}
static void riverList(u8 wins,u8 losses){
 // At most 22 cards win outright for the trailing player. This lets
 // every winning rank and suit fit in two rows, including a 22/22 tie.
 u8 who=wins<=losses?hero:cpu,n=min(wins,losses);
 bar(20,BLACK);bar(22,BLACK);
 if(!n){
  centred(163,split==44?"EVERY RIVER SPLITS":who?"CPU CANNOT WIN":"YOU CANNOT WIN",GOLD);
  if(split&&split!=44)centred(180,"A SPLIT IS STILL POSSIBLE",SMALL|WHITE);
  else if(split!=44)centred(180,who?"YOU HAVE IT LOCKED":"CPU HAS IT LOCKED",SMALL|WHITE);
  return;
 }
 put(16,161,SMALL|(who?PINK:CYAN),who?faces[rules.villain]: "YOU");
 text(" WIN");if(who)glyph('S');text(" ON ");number(n);text(" OF 44");
 right(240,161,SMALL|WHITE,"WINNING RIVERS");
 u8 j=0;
 for(u8 i=0;i<44;i++)if(rivers[2*i+1]==(who?0:1)){
  u8 count=n>11?(j<11?11:n-11):n;
  u8 x=(33-3*count)/2+3*(j%11);
  at(x,j<11?21:23);mini(rivers[2*i]);j++;
 }
}
u8 allInPanel(u8 previous){
 u8 losses=tries-successful-split;
 u8 win=percent(successful),tie=percent(split);
 if(tie+win>100)tie=100-win;
 u8 winEnd=(28*successful+tries/2)/tries;
 u8 lossStart=28-(28*(u16)losses+tries/2)/tries;
 if(lossStart<winEnd)lossStart=winEnd;
 chance(11,CYAN,"YOU",win);
 chance(92,GOLD,"SPLIT",tie);
 chance(176,PINK,faces[rules.villain],100-win-tie);
 centred(153,street==4?"ALL IN    EXACT    44 RIVERS":"ALL IN    ESTIMATED CHANCES",SMALL|7);
 if(street==4)riverList(successful,losses);
 else centred(169,street?"TURN TO COME":"FLOP TO COME",GOLD);
 // The two edges bound a gold split segment. Keep both edges in
 // order throughout the animation, including 100% wins and splits.
 for(u8 i=1;i<=5;i++){
  u8 leftEdge=((5-i)*previous+i*winEnd)/5;
  u8 rightEdge=((5-i)*previous+i*lossStart)/5;
  at(2,18);
  for(u8 p=0;p<28;p++){
   ink=p<leftEdge?CYAN:p<rightEdge?GOLD:PINK;
   paint(188);
  }
  swap();
 }
 return winEnd;
}
void luckyFlash(void){
 // The result is already final. Flash the winner's caption without
 // touching the pot or the portrait's shared colour cells.
 for(u8 i=0;i<3;i++){
  bar(21,BLACK);
  centred(169,winner?"CPU LONG SHOT":"LONG SHOT WIN",i==1?WHITE:GOLD);
  blip(CLICK);swap();wait(4);
 }
 bar(21,0); // Restore the original blank row, including its BRIGHT bit.
}
