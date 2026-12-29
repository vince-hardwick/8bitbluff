// Bank 3. These views read only the player record and the last result.
#include <string.h>
#include "poker.h"
#include "../build/cabinet.h"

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
static void requirement(u8 tab,u8 i){
 if(tab<2)text(goals[tab*8+i]);
 else if(tab==2){text("BEAT ");text(faces[i]);}
 else{text("WIN ");text(eventNames[i]);}
}
static void exhibit(const u8 *tiles){
 u8 picture[16*9],*p=picture;
 for(u8 i=0;i<16;i++){
  *p++=*tiles++;
  memcpy(p,(const u8*)PATTERNS+8u*(*tiles++),8);
  p+=8;
 }
 sprite((u16)picture,4,4);
}
static void shelves(u8 tab,u8 bits,u8 slot,u8 highlights){
 const u16 awardBytes=4*4*2;
 for(u8 i=0;i<8;i++){
  u8 x=(i&3)*8,y=i<4?5:11;
  u16 art=bits&(1<<i)?PRIZES+awardBytes*(8*tab+i):SHADOWS+awardBytes*tab;
  at(x+2,y);exhibit((const u8*)art);
  at(x,y+4);sprite(slot==i?LIT_SHELF:SHELF,8,1);
  if(highlights&(1<<i))put(x*8+25,y*8+33,SMALL|GREEN,"NEW");
  else{
   u8 n=tab*8+i+1;
   px(x*8+27,y*8+33);ink=SMALL|(slot==i?CYAN:GOLD);
   if(n<10)glyph('0');
   number(n);
  }
  if(slot==i){
   at(x+1,y);sprite(LEFT_EDGE,1,4);
   at(x+6,y);sprite(RIGHT_EDGE,1,4);
  }
 }
}
static u8 firstAward(u8 bits){
 if(!bits)return 0;
 u8 index=0;
 while(!(bits&1)){bits>>=1;index++;}
 return index;
}
void collection(u8 mode){
 const u8 *flags=(const u8*)&lib.earned;
 u8 recent=playing&&handDone&&firstNewPage<4;
 u8 count=0,tab=recent?firstNewPage:0;
 u8 slot=recent?firstAward(fresh[tab]):0,fromList=0;
 for(u8 i=0;i<4;i++)for(u8 n=flags[i];n;n>>=1)count+=n&1;
 for(;;){
  clear();
  brand();
  at(16,0);sprite(mode==CABINET?CABINET_HEADER:LIST_HEADER,16,1);
  put(12,12,CYAN,lib.record.name);
  put(80,12,GOLD,pages[tab]);
  num(160,12,WHITE,tab+1);text("/4");
  num(204,12,GREEN,count);text("/32");
  // clear() already blanked the pixels. Only the paper colours change.
  for(u8 i=0;i<32;i++)byte(0x5800+3*32+i)=i<count?96:72;
  if(mode==CABINET){
   u8 highlights=recent?fresh[tab]:0;
   shelves(tab,flags[tab],slot,highlights);
   u8 won=flags[tab]&(1<<slot);
   px(12,144);ink=WHITE;requirement(tab,slot);
   if(highlights&won)put(12,156,SMALL|GOLD,"NEW");
   else put(12,156,SMALL|(won?GREEN:7),won?"EARNED":"LOCKED");
   put(56,156,SMALL|CYAN,hints[tab]);
  }else{
   for(u8 i=0;i<8;i++){
    u8 y=36+16*i,won=flags[tab]&(1<<i);
    num(12,y,won?GOLD:7,i+1);
    px(32,y);ink=won?WHITE:7;
    requirement(tab,i);
    if(recent&&(fresh[tab]&won))put(208,y,GOLD,"NEW");
    else put(208,y,won?GREEN:7,won?"YES":"-");
   }
   centred(162,hints[tab],SMALL|CYAN);
  }
  at(0,22);sprite(mode==CABINET?CABINET_FOOTER:LIST_FOOTER,32,1);
  collectionFlip();
  u8 k=get(mode);
  if(k=='Z'&&bankTitle(3))return;
  if(k==' '){
   if(mode!=CABINET||!fromList)return;
   mode=ACHIEVEMENTS;tab=fromList-1;
  }
  if(mode==ACHIEVEMENTS&&k=='T'){
   fromList=tab+1;mode=CABINET;
   slot=recent?firstAward(fresh[tab]):0;
  }
  if(mode==CABINET&&k=='3')slot=(slot+7)&7;
  if(mode==CABINET&&k=='4')slot=(slot+1)&7;
  if(k=='1')tab=(tab+3)&3;
  if(k=='2')tab=(tab+1)&3;
 }
}
