// Display strings and formatting stay in the graphics bank. No paging
// occurs here. The fixed caller restores bank 6 after ranking the hands.
#include "poker.h"

const char *const rankName[]={
 "TWO","THREE","FOUR","FIVE","SIX","SEVEN","EIGHT",
 "NINE","TEN","JACK","QUEEN","KING","ACE"
};
// Longest category pair is 14 + 7 + 15 characters.
static char reason[40];
static u8 pos;
static void add(const char *s){
 while(*s&&pos<sizeof reason-1)reason[pos++]=*s++;
}
static void plural(u8 r){
 add(rankName[r]);add(r==4?"ES":"S");
}
void explain(void){
 pos=0;
 if(winner==2){
  centred(153,boardPlays?"BOTH PLAY THE BOARD":"SAME BEST FIVE RANKS",SMALL|CYAN);
  return;
 }
 u8 t=kind[winner],loser=kind[!winner];
 if(t!=loser){
  add(cats[t]);add(" BEATS ");
  add(cats[loser]);
 }else{
  u8 a=fiveRanks[winner][decider],b=fiveRanks[!winner][decider];
  if(t==4||t==8){
   add(rankName[a]);add(" HIGH BEATS ");add(rankName[b]);add(" HIGH");
  }else if(t==0||t==5){
   add(t==5?"FLUSH  ":"HIGH CARD  ");
   add(rankName[a]);add(" BEATS ");add(rankName[b]);
  }else if((t==1&&decider>=2)||(t==2&&decider==4)||
           (t==3&&decider>=3)||(t==7&&decider==4)){
   add(rankName[a]);add(" KICKER BEATS ");add(rankName[b]);
  }else{
   if(t==2)add(decider?"LOW PAIR  ":"HIGH PAIR  ");
   else if(t==7)add("QUADS  ");
   else add(t==1||decider==3?"PAIR  ":"TRIPS  ");
   plural(a);add(" BEAT ");plural(b);
  }
 }
 reason[pos]=0;
 centred(153,reason,SMALL|CYAN);
}
