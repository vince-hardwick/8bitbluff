// Bank 0. Only final balances cross the boundary into the graph.
// A two-seat match conserves chips, so one word records both stacks.
#include <string.h>
#include "poker.h"

typedef struct {
 u16 start,total,hands,won[3],shown,big;
} Stats;
#define HISTORY_SIZE 2048u
#define HISTORY_MASK (HISTORY_SIZE-1)
#define PAGE_POINTS 30u
__at(0xefe0) Stats stats;
__at(0xf000) u16 chipHistory[HISTORY_SIZE];

void resetStats(void){
 stats.start=rules.st[0];
 stats.total=stats.start+rules.st[1];
 stats.hands=stats.shown=stats.big=0;
 stats.won[0]=stats.won[1]=stats.won[2]=0;
}

void recordStats(void){
 if(stats.hands==65535)return;
 chipHistory[stats.hands++&HISTORY_MASK]=stack[0];
 stats.won[winner]++;
 if(folded==NOT)stats.shown++;
 if(lastPot>stats.big)stats.big=lastPot;
}

static u16 balance(u16 n){
 return n?chipHistory[(n-1)&HISTORY_MASK]:stats.start;
}

static void summary(void){
 head("MATCH STATS");
 put(8,16,SMALL|WHITE,"HANDS");
 put(40,16,SMALL|CYAN,"YOU WON");
 put(80,16,SMALL|PINK,"CPU WON");
 put(120,16,SMALL|WHITE,"SPLITS");
 put(152,16,SMALL|WHITE,"SHOWDOWNS");
 put(208,16,SMALL|GOLD,"BIG POT");
 num(8,24,WHITE,stats.hands);
 num(40,24,CYAN,stats.won[0]);
 num(80,24,PINK,stats.won[1]);
 num(120,24,WHITE,stats.won[2]);
 num(152,24,WHITE,stats.shown);
 num(208,24,GOLD,stats.big);
}

static u16 margin(u16 you){
 u16 cpuStack=stats.total-you;
 return you>cpuStack?you-cpuStack:cpuStack-you;
}

// Divide in five binary steps. Even twice the largest remainder fits
// in a word. Keep a one-pixel lead visible when the scale changes.
static u8 height(u16 v,u16 peak){
 if(!v)return 0;
 if(v==peak)return 32;
 u8 n=0;
 for(u8 i=0;i<5;i++){
  n+=n;v+=v;
  if(v>=peak){n++;v-=peak;}
 }
 if(v+v>=peak)n++;
 return n?n:1;
}

// One complete attribute column per sample. Scanlines on the Spectrum
// are 256 bytes apart within a character and 32 bytes per character row.
static void stripe(u8 x,u8 y,u8 bits){
 byte(0x4000+((u16)(y&192)<<5)+((u16)(y&7)<<8)+((y&56)<<2)+x)=bits;
}

static void plot(u8 x,u16 you,u16 peak,u8 selected){
 u8 n=height(margin(you),peak);
 u8 ahead=you>stats.total-you;
 for(u8 i=1;i<=n;i++){
  stripe(x,ahead?88-i:88+i,selected||i==n?0x7e:0x3c);
 }
 if(!n)stripe(x,88,0x7e);
 if(selected){
  byte(0x5800+6*32+x)=byte(0x5800+16*32+x)=GOLD;
  stripe(x,50,126);stripe(x,51,60);stripe(x,52,24);
  stripe(x,128,24);stripe(x,129,60);stripe(x,130,126);
 }
}

static u16 graph(u16 first,u8 count,u16 selected,u8 x,u8 step){
 u16 peak=0;
 for(u8 i=0;i<count;i++){
  u16 lead=margin(balance(first+i));
  if(lead>peak)peak=lead;
 }
 put(8,41,SMALL|WHITE,"CHIP LEAD");
 put(72,41,SMALL|CYAN,"YOU ABOVE");
 put(136,41,SMALL|PINK,"CPU BELOW");
 put(200,41,SMALL|GOLD,"MAX ");number(peak);
 memset((void*)(0x5800+7*32),CYAN,4*32);
 memset((void*)(0x5800+11*32),PINK,5*32);
 for(u8 col=1;col<=PAGE_POINTS;col++){
  stripe(col,56,0x10);stripe(col,72,0x10);
  stripe(col,88,0xaa);
  stripe(col,104,0x10);stripe(col,120,0x10);
 }
 for(u8 i=0;i<count;i++,x+=step){
  plot(x,balance(first+i),peak,first+i==selected);
 }
 return peak;
}

static void detail(u16 index){
 u16 you=balance(index),them=stats.total-you;
 if(index){num(8,152,WHITE,index);}
 else put(8,152,WHITE,"START");
 num(72,152,CYAN,you);
 num(136,152,PINK,them);
 if(you==them)put(192,152,GOLD,"LEVEL");
 else{
  put(192,152,GOLD,you>them?"YOU +":"CPU +");number(margin(you));
 }
}

void matchStats(void){
 u16 last=stats.hands,index=last;
 u16 oldest=last>HISTORY_SIZE?last-HISTORY_MASK:0;
 u8 count=last<PAGE_POINTS?last+1:PAGE_POINTS;
 u16 first=last-(count-1);
 u8 step=count<=10?3:count<=15?2:1;
 u8 leftEdge=(32-(count-1)*step)/2;
 for(;;){
  summary();
  u16 peak=graph(first,count,index,leftEdge,step);
  put(8,137,SMALL|WHITE,"AFTER HAND");
  put(72,137,SMALL|CYAN,"YOU");
  put(136,137,SMALL|PINK,"CPU");
  put(192,137,SMALL|GOLD,"CHIP LEAD");
  if(last==65535)put(8,169,SMALL|GOLD,"STATS FULL AT 65535");
  else if(!last)put(8,169,SMALL|WHITE,"STARTING STACKS BEFORE THE BLINDS");
  else{
   put(8,169,SMALL|WHITE,"VIEW ");number(first);glyph('-');number(first+count-1);
  }
  if(oldest){put(176,169,SMALL|GOLD,"LAST ");number(HISTORY_SIZE);}
  put(8,185,SMALL|WHITE,"1/2 HAND");
  put(56,185,SMALL|WHITE,"3/4 PAGE");
  put(104,185,SMALL|WHITE,"5 FIRST");
  put(152,185,SMALL|WHITE,"0 LAST");
  put(200,185,SMALL|GOLD,"SPACE BACK");
  for(;;){
   detail(index);
   proc(0x606d);
   u16 previous=index;
   do{
    u8 k=get(GRAPH);
    if(k==' '||k==13)return;
    if(k=='1'&&index>oldest)index--;
    if(k=='2'&&index<last)index++;
    if(k=='3')index=index-oldest>PAGE_POINTS?index-PAGE_POINTS:oldest;
    if(k=='4')index=last-index>PAGE_POINTS?index+PAGE_POINTS:last;
    if(k=='5')index=oldest;
    if(k=='0')index=last;
   }while(previous==index);
   if(index<first){first=index-oldest>=count?index-(count-1):oldest;break;}
   if(index-first>=count){first=min(last-(count-1),index);break;}
   // Both screens still hold this page. Only move the marker, redraw
   // the two affected bars and clear the old balances.
   u8 x=leftEdge+(u8)(previous-first)*step;
   at(x,6);ink=0;paint(156);
   at(x,16);paint(156);
   plot(x,balance(previous),peak,0);
   plot(leftEdge+(u8)(index-first)*step,balance(index),peak,1);
   bar(19,0);
  }
 }
}
