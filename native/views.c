// Bank 4 shares the text renderer and header with Outs. Fixed code
// fetches portraits and Help text from their original banks.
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
static u8 records(Record *r){
 head(r->name);rule(10);
 for(u8 row=1;row<=9;row++){at(15,row);ink=1;paint(184);}
 line(0,12,"WINS",r->won);
 line(0,22,"LOSSES",r->played-r->won-r->ties);
 line(0,32,"SPLITS",r->ties);
 line(0,46,"ALL IN WON",r->good);
 line(0,56,"ALL IN LOST",r->all-r->good-r->chopped);
 line(0,66,"ALL IN SPLIT",r->chopped);
 line(1,12,"SHOWDOWNS WON",r->victories);
 line(1,22,"WON BY FOLD",r->stole);
 line(1,32,"BEST WIN STREAK",r->streak);
 line(1,46,"BIGGEST POT WON",r->big);
 line(1,56,"EXPERT TITLES",r->expert);
 if(r->played){
  put(132,67,SMALL|WHITE,"VPIP ");number((u32)r->entered*100/r->played);text("%    PFR ");number((u32)r->raised*100/r->played);glyph('%');
 }
 put(16,89,CYAN,"BEST   ");
 if(r->best){text(cats[category(r->best)]);recordCards(13,r->bestCards,7);num(165,89,SMALL|GOLD,r->best);text("/7462");}
 else text("--");
 showRecord(15,r->bad,r->badAt,"BAD BEAT",r->badCards);
 showRecord(19,r->lucky,r->luckyAt,"LUCKY WIN",r->luckyCards);
 put(4,184,SMALL|7,"@ EST. YOU V CPU / BOARD");
 put(112,184,SMALL|CYAN,"A AWARDS");
 put(156,184,SMALL|GOLD,"T TROPHIES");
 right(248,184,SMALL|GOLD,"SPACE BACK");viewFlip();return get(BACK);
}
static u8 browseAwards(u8 player,u8 k){
 if(k!='A'&&k!='T')return 0;
 openCollection(player,k=='A'?ACHIEVEMENTS:CABINET,4);
 return 1;
}
void leaderboard(void){
 u8 idx[4],i,j,k;
 for(i=0;i<4;i++)idx[i]=i;
 for(i=0;i<3;i++)for(j=i+1;j<4;j++){
  Record *a=lib.tab+idx[i],*b=lib.tab+idx[j];
  if(b->titles>a->titles||(b->titles==a->titles&&b->won>a->won)){
   k=idx[i];idx[i]=idx[j];idx[j]=k;
  }
 }
 for(;;){
  head("LEADERBOARD");rule(19);
  put(15,16,SMALL|CYAN,"PLAYER");put(122,16,SMALL|CYAN,"CUPS");put(168,16,SMALL|CYAN,"WINS");put(212,16,SMALL|CYAN,"HANDS");
  for(i=0;i<4;i++){
   Record *r=lib.tab+idx[i];
   u8 y=3+4*i;
   recordPortrait(r->face,y);
   if(i<3){at(6,y+3);ink=1;for(j=0;j<25;j++)paint(185);}
   hotkey(48,y+1,'1'+i,112);
   ink=CYAN;text(r->name);
   u8 base=8*y+9;
   num(122,base,GOLD,r->titles);num(168,base,GREEN,r->won);num(212,base,WHITE,r->played);
  }
  centred(162,"1 - 4   PLAYER RECORDS",GOLD);
  put(12,180,SMALL|CYAN,"A ACHIEVEMENTS");
  put(96,180,SMALL|GOLD,"T TROPHIES");
  right(240,180,SMALL|WHITE,"SPACE RETURN");
  viewFlip();k=get(BOARD);
  if(browseAwards(cfg.player,k))continue;
  if(k<'1'||k>'4')return;
  u8 player=idx[k-'1'];
  do{k=records(&lib.tab[player]);}while(browseAwards(player,k));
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
 right(247,185,SMALL|GOLD,playing?"SPACE BACK":"SPACE DEAL");
}
void guide(void){
 u8 tab=0;
 for(;;){
  guideTab(tab);viewFlip();
  u8 k=get(playing?HELP:TITLE_HELP);
  if(k==' '||k==13)return;
  if(k>='1'&&k<='3')tab=k-'1';
 }
}
