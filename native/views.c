// Bank 4 shares the text renderer and header with Outs. Fixed code
// fetches Help text from its original bank.
#include "poker.h"

static void recordCards(u8 y,u8 *p,u8 n){
 at(2,y);
 for(u8 i=0;i<n;i++){
  if(n==9&&(i==2||i==4)){
   put(i==2?57:113,y*8+1,SMALL|7,i==2?"V":"/");
   at(i==2?9:16,y);
  }
  mini(p[i]);
 }
}
static void line(u8 side,u8 y,const char *s,u16 n){
 // Align the units column even when one number has all five digits.
 put(side?132:8,y,WHITE,s);
 u8 i=digits(n);
 px((side?250:119)-6*i,y);ink=GOLD;
 while(i)glyph(qbuf[--i]);
}
static void showRecord(u8 y,u16 value,u8 from,const char *s,u8 *c){
 put(16,y*8,CYAN,s);
 if(!value){text("  --");return;}
 px(106,y*8);ink=GOLD;
 if(from!=4)glyph('@');
 number(value);glyph('%');
 put(165,y*8+1,SMALL|7,from==4?"TURN":from?"FLOP":"PREFLOP");
 recordCards(y+2,c,9);
}
static u8 recordScreen(Record *r){
 head(r->name);rule(10);
 for(u8 row=1;row<=9;row++){at(15,row);ink=1;paint(184);}
 line(0,12,"WINS",r->won);
 line(0,22,"LOSSES",r->played-r->won-r->ties);
 line(0,32,"SPLITS",r->ties);
 line(0,43,"ALL IN WON",r->good);
 line(0,53,"ALL IN LOST",r->all-r->good-r->chopped);
 line(0,63,"ALL IN SPLIT",r->chopped);
 line(1,12,"SHOWDOWNS WON",r->victories);
 line(1,22,"WON BY FOLD",r->stole);
 line(1,32,"BEST WIN STREAK",r->streak);
 line(1,43,"BIGGEST POT WON",r->big);
 line(1,53,"EXPERT TITLES",r->expert);
 if(r->played){
  put(132,64,SMALL|WHITE,"VPIP ");number((u32)r->entered*100/r->played);text("%    PFR ");number((u32)r->raised*100/r->played);glyph('%');
 }
 line(0,72,"HANDS PLAYED",r->played);
 line(1,72,"MATCH WINS",r->titles);
 put(16,89,CYAN,"BEST   ");
 if(r->best){text(cats[category(r->best)]);recordCards(13,r->bestCards,7);num(165,89,SMALL|GOLD,r->best);text("/7462");}
 else text("--");
 showRecord(15,r->bad,r->badAt,"BAD BEAT",r->badCards);
 showRecord(19,r->lucky,r->luckyAt,"LUCKY WIN",r->luckyCards);
 put(4,184,SMALL|7,"@ EST. WIN %");
 put(72,184,SMALL|CYAN,"Z TITLE");
 put(112,184,SMALL|CYAN,"A AWARDS");
 put(156,184,SMALL|GOLD,"T TROPHIES");
 right(248,184,SMALL|GOLD,"SPACE BACK");
 viewFlip();return get((playing||savedGame.mode)?RECORDS:TITLE_RECORDS);
}
void records(void){
 for(;;){
  u8 k=recordScreen(&lib.record);
  if(k==' '||k==13||(k=='Z'&&bankTitle(4)))return;
  if(k!='A'&&k!='T')continue;
  openCollection(k=='A'?ACHIEVEMENTS:CABINET,4);
  if(titlePending)return;
 }
}
static void guideTab(u8 tab){
 u8 *p=helpTab(tab);
 head(tab==0?"HAND RANKINGS":tab==1?"BREAKING TIES":"HOW TO PLAY");
 if(!tab){
  centred(9,"EACH HAND BEATS THOSE BELOW IT",SMALL|GOLD);
  for(u8 i=0;i<10;i++){
   u8 y=16+16*i;
   num(i==9?7:13,y,GOLD,i+1);
   put(27,y,CYAN,cats[9-i]);
   at(17,y/8);
   for(u8 j=0;j<5;j++){mini(*p++);dest++;}
   px(27,y+9);ink=SMALL|7;
   while(*p)glyph(*p++);
   p++;
  }
 }else{
  if(tab==1){rule(4);rule(11);rule(17);}
  else {rule(8);rule(12);rule(20);}
  while(*p!=NOT){
   px(p[0],p[1]);ink=p[2];p+=3;
   while(*p)glyph(*p++);
   p++;
  }
 }
 rule(22);
 put(9,184,tab==0?104:WHITE," 1 HANDS ");
 put(73,184,tab==1?104:WHITE," 2 TIES ");
 put(129,184,tab==2?104:WHITE," 3 KEYS ");
 right(247,185,SMALL|GOLD,"SPACE BACK");
}
void guide(void){
 u8 tab=0;
 for(;;){
  guideTab(tab);viewFlip();
  u8 k=get((playing||savedGame.mode)?HELP:TITLE_HELP);
  if(k==' '||k==13)return;
  if(k>='1'&&k<='3')tab=k-'1';
 }
}
