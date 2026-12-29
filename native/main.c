// 8-Bit Bluff. Only hardware ports, ROM tape routine and RAM are required.
// SDCC's first argument is in A or HL. Byte results in A, words in DE.
#include <string.h>
#include "poker.h"
#include "../build/brand.h"

void main(void);
void entry(void) __naked {
 __asm
 jp _main
 __endasm;
}

__at (0x5e00) Library lib;
Record *me;
u8 eventId,roundIndex,titlePending;
__at(0x5b60) Config eventCfg;
u8 playing,handDone,finished,street,btn,actor,folded,locked,acted,stage,raises;
u8 visibleBoard,hiding;
u8 h[2][2],board[5],deck[52],left,allAt,preRaise,vpip,expert;
u16 current[2],stack[2],blind,small,pot,last,hand,price,high,ceiling,minimum;
u16 lastPot,myscore,cpuscore;
u8 winner,lastMove,lastWho,allHuman,allCpu;
u8 qbuf[8];
const char *const levels[]={"ROOKIE","REGULAR","EXPERT"};
// Fixed RAM makes the same event names available in banks 4 and 6.
const char *const eventNames[]={
 "CHAMPIONSHIP","EXPERT CUP","CHIP AND A CHAIR","SUDDEN DEATH",
 "THE COMEBACK","FLYING BLIND","HIGH ROLLER","CLEAN SWEEP"
};
const char *const faces[]={"REX","ACE","RUBY","DUKE","PEARL","SPIKE","TESS","IVY"};
const char *const streets[]={"PREFLOP","FLOP","TURN","RIVER"};
const char *const cats[]={"HIGH CARD","ONE PAIR","TWO PAIR","THREE OF A KIND","STRAIGHT","FLUSH","FULL HOUSE","FOUR OF A KIND","STRAIGHT FLUSH","ROYAL FLUSH"};
const u16 cuts[]={6185,3325,2467,1609,1599,322,166,10,1};
const u16 bits[]={1,2,4,8,16,32,64,128,256,512,1024,2048,4096};
const u16 straights[]={4111,31,62,124,248,496,992,1984,3968,7936};

u8 rankOf[52],suitOf[52];

void zero(u8 *p,u16 n){while(n--)*p++=0;}
void copy(u8 *to,const u8 *p,u8 n){while(n--)*to++=*p++;}

u8 digits(u16 n){
 u8 i=0;
 do{qbuf[i++]='0'+n%10;n/=10;}while(n);
 return i;
}
void number(u16 n){
 u8 i=digits(n);
 while(i)glyph(qbuf[--i]);
}
void space(void){glyph(32);}
void bar(u8 y,u8 a){at(0,y);ink=a;fill();}
void centred(u8 y,const char *s,u8 a){
 ink=a;
 px(128-width(s)/2,y);text(s);
}
void right(u8 x,u8 y,u8 a,const char *s){
 ink=a;
 px(x-width(s),y);text(s);
}
// Inverted keycaps own their attribute square. Text starts on the far
// side of that boundary, regardless of the width of the key letter.
void hotkey(u8 x,u8 row,u8 code,u8 colour){
 px(x+1,row*8);ink=colour;glyph(code);
 px(x+13,row*8);ink=WHITE;
}
void wait(u8 n){while(n--)vsync();}
// The interrupt posts TIME_UP in the keyboard slot. A bet total needs
// a separate value outside the chip range, distinct from Space (CANCEL).
#define TIME_UP 255
#define BET_EXPIRED 65534u
#define secondsLeft byte(0x5b1c)
#define subTick byte(0x5b1d)
#define timing byte(0x5b1e)
static u8 shown;
static void drawClock(void);
static void refreshClock(void);
u8 get(u8 mode){
 u8 k;
 panel=mode;
 while(!key){
  if(timing)refreshClock();
  vsync();
 }
 k=key;key=0;panel=BUSY;
 return k;
}
u8 uniform(u8 maxval){
 u8 mask=1,x;
 while(mask<maxval-1)mask=mask*2+1;
 do{x=rnd()&mask;}while(x>=maxval);
 return x;
}
void sprite(u16 where,u8 w,u8 ht){
 src=where;cols=w;rows=ht;proc(0x6058);
}
void rule(u8 y){
 at(0,y);ink=1;
 for(u8 x=0;x<32;x++)paint(185);
}
void brand(void){
 at(0,0);sprite((u16)header,16,1);
}
void head(const char *s){
 clear();bar(0,15);
 brand();
 right(248,0,15,s);
}
void settings(void);
void draw(void);
void settle(void);
void newMatch(void);
void newHand(void);

// Bank 7 evaluates five, six or seven cards directly. Only completed
// evaluations need a numeric record-book rank. During a simulation the
// category and the two rank masks are sufficient for comparison.
u8 temp[7];
u16 scoreTemp(u8 n) __naked {
 n;
 __asm
 push af
 ld a,#0x1f
 call 0x6052
 pop af
 ld hl,#_temp
 jp 0xdd03
 __endasm;
}
u16 outScore(u8 n){
 u16 value=scoreTemp(n);
 page(4);
 return value;
}
u16 score(u8 who){
 temp[0]=h[who][0];temp[1]=h[who][1];
 copy(temp+2,board,street);
 return scoreTemp(street+2);
}
u8 category(u16 score){
 u8 i=0;
 while(i<9&&score<=cuts[i])i++;
 return i;
}

// A pair of byte lookups replaces the previous 8,192-byte mask table.
static u8 pop(u16 mask){
 const u8 *counts=(const u8*)0xdb00;
 return counts[(u8)mask]+counts[mask>>8];
}
typedef struct {u8 type;u16 main,other;} Value;
Value val[2];
#define evaluate ((void(*)(Value *,u8 *))0xdd00)
u8 trial[9],pool[52],poolN,simKnown,spread;
u16 tries,successful,split,first,second;

u8 compare(void){
 evaluate(val,trial);
 evaluate(val+1,trial+2);
 if(val[0].type!=val[1].type)return val[0].type>val[1].type;
 if(val[0].main!=val[1].main)return val[0].main>val[1].main;
 if(val[0].other!=val[1].other)return val[0].other>val[1].other;
 return 2;
}
void simStart(u8 who,u8 known,u8 other){
 u8 i,k;
 simKnown=other;
 spread=!other&&(known==5||(who==cpu&&rules.level==2));
 trial[0]=h[who][0];trial[1]=h[who][1];copy(trial+2,board,known);
 if(other){trial[7]=h[!who][0];trial[8]=h[!who][1];}
 poolN=0;
 for(i=0;i<52;i++){
  for(k=0;k<known+2;k++)if(i==trial[k])break;
  if(k==known+2&&(!other||(i!=trial[7]&&i!=trial[8])))pool[poolN++]=i;
 }
 // Shuffle once. A walk around the ring then covers different physical
 // pairs and spreads blockers evenly, even in a short Expert search.
 if(spread)for(i=poolN-1;i;i--){
  u8 j=uniform(i+1),c=pool[i];pool[i]=pool[j];pool[j]=c;
 }
 tries=successful=split=first=0;second=1;
}
u8 sample(u8 have){
 u8 i,x,j,outcome;
 if(spread){
  // River: 45 vertices and offsets 1..22 cover all 990 pairs. For
  // Expert, 192 trials finish well before any pair could repeat.
  j=first+second;
  if(j>=poolN)j-=poolN;
  trial[7]=pool[first];trial[8]=pool[j];
  if(++first==poolN){first=0;second++;}
  // Draw the remaining public cards independently without disturbing
  // the ring. The pool already excludes the bot and the known board.
  for(i=have+2;i<7;i++){
   u8 k;
   do{
    do{j=rnd()&63;}while(j>=poolN);
    x=pool[j];
    if(x==trial[7]||x==trial[8]){k=0;continue;}
    for(k=have+2;k<i&&trial[k]!=x;k++);
   }while(k!=i);
   trial[i]=x;
  }
 }else if(simKnown&&have==4){
  trial[6]=pool[first++];
 }else{
  u8 n=poolN;
  for(i=have+2;i<(simKnown?7:9);i++){
   do{j=rnd()&63;}while(j>=n);
   x=pool[j];pool[j]=pool[--n];pool[n]=trial[i]=x;
  }
 }
 outcome=compare(); tries++;
 if(outcome==1)successful++;else if(outcome==2)split++;
 return outcome;
}
u16 percent(u16 n){return ((u32)n*100+tries/2)/tries;}
u8 equity(void){return ((u32)successful*100+(u32)split*50+tries/2)/tries;}
__at(0x5b80) Opening opening;
// Only fixed code can switch out bank 1. The row lives in the idle
// sampling buffer until the next lookup, Help screen or simulation.
static void lookup(u8 who){
 page(1);
 u8 index=handClass(who);
 page(0);
 copy((u8*)&opening,(const u8*)0xc000+index*sizeof(Opening),sizeof(Opening));
 page(6);
 tries=0;
}
u8 strategy(void){
 u8 skill=rules.level;
 u8 n=skill?96:32;
 u8 power;
 if(!street){
  lookup(cpu);
  page(1);
  u8 move=openingMove(skill);
  page(6);
  return move;
 }
 simStart(1,street,0);
 page(7);
 if(skill==2){
  Probe *p=probes;
  for(n=0;n<DEALS;n++,p++){
   p->result=sample(street);
   p->a=trial[7];p->b=trial[8];
  }
  page(1);u8 move=decide();page(6);
  return move;
 }
 while(n--)sample(street);
 power=equity();
 page(1);u8 move=casual(power);page(6);
 return move;
}

// The only art primitive here is the 8x8 ULA cell. Sprites are stored
// in page 6 as (attribute + eight rows) for each cell, left to right.
// Full and turning cards share both rank tiles and the original suit art.
static void marks(u8 x,u8 y,u8 c,u8 big,u8 inset){
 u8 i,s=suitOf[c];
 ink=120+cfg.suit[s];
 at(x+inset,y);paint(189+rankOf[c]);
 at(x+2+big-inset,y+3+big);paint(160+rankOf[c]);
 if(big){
  i=128+s*4;
  at(x+1,y+1);paint(i++);paint(i++);
  at(x+1,y+2);paint(i++);paint(i);
  at(x+1,y+3);paint(176+s*2);paint(177+s*2);
 }else{
  at(x+1,y+1);paint(144+s);
  at(x+1,y+2);paint(148+s);
 }
}
void card(u8 x,u8 y,u8 c,u8 big){
 u8 w=3+big,ht=4+big,i,j;
 at(x,y);
 if(c==NOT){sprite(0xe324,3,4);return;}
 if(c==55){sprite(0xe390,4,5);return;}
 ink=120;
 for(j=0;j<ht;j++){
  at(x,y+j);
  for(i=0;i<w;i++)paint(156);
 }
 marks(x,y,c,big,0);
}
// The display is mirrored in banks 5 and 7 between animation steps.
// This path is only valid when nothing outside the rectangle has changed.
static void patch(u8 x,u8 y,u8 w,u8 ht){
 at(x,y);cols=w;rows=ht;proc(0x6067);
}
// Turn the opening pair, the flop or one later community card together.
// Bank 1 supplies the turning surface. Bank 6 holds the original rank and
// suit tiles. A card is indexed only after the edge has faced the player.
void turnCards(u8 y,u8 first,u8 n){
 u8 big=y==6,w=3+big,start=big?2+5*first:12;
 u8 *cards=big?board+first:h[y==1];
 for(u8 step=1;step<=5;step++){
  for(u8 j=0;j<n;j++){
   u8 x=start+(w+1)*j;
   if(step==5)card(x,y,cards[j],big);
   else{
    at(x,y);page(1);turnSurface(y,step);page(6);
    if(step>=3)marks(x,y,cards[j],big,1);
   }
  }
  // The final player hand is presented with the first action prompt.
  if(y!=12||step<5)patch(start,y,n*(w+1)-1,w+1);
 }
}
void portrait(u8 who,u8 x,u8 y){
 at(x,y);sprite(0xd680+144*who,4,4);
}
// Just the four central cells change. Losses precede wins in bank 6.
void reaction(u8 who,u8 pleased,u8 x,u8 y){
 at(x,y);sprite(0xe444+36*(who+(pleased?CAST_SIZE:0)),2,2);
}
// Settlement credits the stacks once. Until the packets land, display
// each recipient's balance just before the award, including any refund.
u16 prize;
void stackView(u8 p){
 u8 y=p?1:12;
 u16 balance=stack[p];
 if(handDone&&(winner==p||winner==2))balance-=prize;
 num(168,(y+2)*8,WHITE,balance);
 pile(balance,y+3,p?PINK:CYAN);
}
void erase(u8 x,u8 y,u8 n){
 at(x,y);ink=0;
 while(n--)paint(156);
}
static void faceAt(u8 p){
 u8 y=p?1:12,who=p?rules.villain:me->face;
 portrait(who,0,y);
 if(handDone&&winner!=2)reaction(who,winner==p,1,y+1);
}
void seat(u8 p){
 u8 y=p?1:12,who=p?rules.villain:me->face;
 faceAt(p);
 u8 active=!handDone&&!locked&&actor==p&&((stack[0]&&stack[1])||current[0]!=current[1]);
 u8 top=y*8;
 put(40,top+1,active?(p?88:104):(p?PINK:CYAN),p?faces[who]:me->name);
 if(p&&eventId==LEAGUE){
  put(40,19,SMALL|GOLD,"RD ");number(roundIndex+1);text("/9");
 }else if(p&&eventId)eventSeat();
 else put(40,top+11,SMALL|7,p?"CPU":"YOU");
 if(btn==p){at(9,y+1);sprite(0xffdc,2,2);}
 if(!handDone&&current[p]){
  put(40,top+25,SMALL|GOLD,"BET ");number(current[p]);
 }
 if(!hiding)for(u8 i=0;i<2;i++)
  card(12+4*i,y,(p&&!locked&&(!handDone||folded!=NOT))?NOT:h[p][i],0);
 put(168,top+8,SMALL|7,"STACK");
 stackView(p);
}

// Pose changes are independent of the deal, the random generator and the
// AI. Schedule from elapsed video frames even with the odds display off.
static void expression(u8 p,u8 mood){
 page(1);pose(p,mood);page(6);
}
void odds(void);
static void idleFace(u8 tick){
 u8 p=tick&1,y=p?1:12;
 u8 who=p?rules.villain:me->face,eyeRows=who==SPIKE?2:1;
 u8 glance=(tick^(tick>>1))&2;
 expression(p,glance?LOOK:BLINK);
 patch(1,y+1,2,eyeRows);
 // While the eyes are moving, use the available frames to keep
 // refining odds. Keep the exact river cap and respond to keys.
 u8 delay=glance?9:2,t=frames;
 u16 cap=street==5?990:16384,before=tries;
 if(street&&oddsOn&&tries<cap){
  page(7);
  while(!key&&shown==secondsLeft&&tries<cap&&(u8)(frames-t)<delay)sample(street);
  page(6);
 }
 while(!key&&shown==secondsLeft&&(u8)(frames-t)<delay)vsync();
 portrait(who,0,y);
 patch(1,y+1,2,eyeRows);
 if(before<cap&&tries==cap&&!key){odds();swap();}
}
void poolDisplay(u16 total){
 // The final amount stays on the rail after the actual pot empties.
 u8 paid=handDone&&!prize;
 erase(16,5,10);
 erase(28,10,2);
 put(136,40,GOLD,paid?"PAID ":"POT ");number(total);
 if(!paid)pile(total,10,GOLD);
}

const char *const finishes[]={"CLASSIC","MIDNIGHT","CASINO","ROYAL","MONOCHROME"};
static const u8 railInk[]={4,CYAN,GOLD,GOLD,WHITE};
static void finishTable(u8 theme,u8 dealt){
 if(theme){page(1);colourTable(theme,dealt);page(6);}
}
// Use a fixed example flop. Looking at a theme must not deal any
// real cards, read a hidden hand or advance the random generator.
void previewTable(u8 theme){
 proc(0x605e);
 right(247,0,15,"TABLE PREVIEW");
 portrait(choice.villain,0,1);portrait(lib.record.face,0,12);
 put(40,10,PINK,faces[choice.villain]);put(40,98,CYAN,"YOU");
 card(12,1,NOT,0);card(16,1,NOT,0);
 card(12,12,12,0);card(16,12,25,0);
 put(80,41,SMALL|7,"FLOP");put(136,40,GOLD,"POT 120");
 for(u8 i=0;i<5;i++)card(2+i*5,6,i<3?i*16+2:55,1);
 centred(89,"ONE PAIR",SMALL|railInk[theme]);
 finishTable(theme,3);
}
static void handLabel(void){
 u8 colour=SMALL|railInk[lib.felt];
 if(street&&visibleBoard==street)centred(89,cats[category(myscore)],colour);
 else if(!street&&!hiding)
  centred(89,rankOf[h[0][0]]==rankOf[h[0][1]]?"PAIR":suitOf[h[0][0]]==suitOf[h[0][1]]?"SUITED":"OFFSUIT",colour);
}
void table(u16 total){
 page(6);proc(0x605e);
 u8 n=digits(hand);
 ink=15;px(166-6*n,0);glyph('#');
 px(174-6*n,0);
 while(n)glyph(qbuf[--n]);
 num(186,0,14,small);glyph('/');number(blind);
 seat(1);seat(0);
 right(113,41,SMALL|7,streets[stage]);
 at(15,5);ink=5;paint(184);
 poolDisplay(total);
 for(u8 i=0;i<5;i++)card(2+5*i,6,i<visibleBoard?board[i]:55,1);
 finishTable(lib.felt,visibleBoard);
 if(handDone&&folded==NOT)centred(89,"SHOWDOWN",SMALL|railInk[lib.felt]);
 else handLabel();
}
void draw(void){table(handDone?lastPot:pot);}
void foot(u8 x,u8 code,const char *s){
 px(x,185);ink=SMALL|CYAN;glyph(code);
 put(x+10,185,SMALL|7,s);
}
void bottom(void){
 // The common keys are one pre-rendered strip, even on a final hand.
 at(7,23);sprite(0xd5e7,17,1);
 if(finished&&eventId)return;
 foot(8,'S',eventId?"EVENT":"SETUP");
 if(eventId!=FLYING_BLIND)foot(208,'B',"ODDS");else put(201,185,SMALL|GOLD,"NO ODDS");
}
// Set aside two cells per moving chip. The card sprite needs a larger
// patch but never flies while a pot is being awarded.
#define PATCH 0xe6b0
void counter(u8 x,u8 y,u8 piece,u16 slot){
 at(x,y);
 if(!piece){sprite(slot,2,1);return;}
 src=slot;cols=2;rows=1;proc(0x6064);
 at(x,y);sprite(piece==1?0xe684:0xe696,2,1);
}
void fly(u8 x,u8 y,u8 piece){
 if(piece){
  counter(x,y,piece,PATCH);
  swap();counter(x,y,0,PATCH);
 }else{
  at(x,y);src=PATCH;cols=3;rows=4;proc(0x6064);
  card(x,y,NOT,0);
  swap();at(x,y);sprite(PATCH,3,4);
 }
}
void deposit(u8 p,u16 amount){
 // Move along the empty corridor beside the cards. Save and restore
 // attributes as well as pixels when crossing the rail or a caption.
 u8 piece=units(amount)>1?2:1;
 blip(POT);
 for(u8 i=0;i<7;i++)fly(i==2||i==3?29:28,p?3+i:15-i,piece);
}

// A fresh deal already draws the exact table for the next action.
static u8 tableReady;
static void actionTable(void){
 if(!tableReady)draw();
 tableReady=0;
}
void transition(u8 p,u16 amount){
 // The ledger is final before rendering. Show the old pot until the
 // moving chips arrive, without changing what the next actor owes.
 u8 i,j;
 if(amount){
  table(pot-amount);
  deposit(p,amount);
  poolDisplay(pot);
  swap();return;
 }
 hiding=!street;
 table(street?pot:0);
 if(!street){
  deposit(btn,current[btn]);poolDisplay(current[btn]);
  deposit(!btn,current[!btn]);poolDisplay(pot);
 }
 if(!street){
  for(i=0;i<2;i++){
   for(j=0;j<2;j++){
    u8 who=j^(!btn);
    blip(DEAL);
    fly(5+i*3,who?4:9,0);
    card(12+i*4,who?1:12,NOT,0);
   }
  }
  // The last flying back and its destination are the only changes.
  hiding=0;patch(8,btn?1:9,11,7);turnCards(12,0,2);
 }else{
  u8 first=visibleBoard;
  while(visibleBoard<street){
   u8 x=2+5*visibleBoard;
   blip(DEAL);
   fly(x-2,5,0);
   fly(x,6,0);
   at(x,6);page(1);turnSurface(6,0);page(6);
   visibleBoard++;
  }
  patch(2+5*(street-1),6,4,5);turnCards(6,first,street-first);
 }
 handLabel();tableReady=1;
}
void actions(void){
 if(price){hotkey(16,21,'F',80);text("FOLD");}
 hotkey(88,21,'C',96);
 if(price){text("CALL ");number(price);}else text("CHECK");
 if(ceiling>high){hotkey(192,21,'R',112);text(high?"RAISE":"BET");}
 bottom();
}
void calculate(void){
 high=max(current[0],current[1]);price=high-current[actor];
 ceiling=min(current[0]+stack[0],current[1]+stack[1]);
 minimum=min(ceiling,high+last);
}
void details(void){
 // BET at each seat already shows the total committed this street.
 // Only CALL on the action strip quotes the extra amount still required.
 if(lastMove){
  const char *s=lastMove=='R'?"CPU RAISES":lastMove=='K'?"CPU CHECKS":lastMove=='C'?"CPU CALLS":"CPU BETS";
  if(!lastWho)s=lastMove=='R'?"YOU RAISE":lastMove=='K'?"YOU CHECK":lastMove=='C'?"YOU CALL":"YOU BET";
  centred(161,s,SMALL|WHITE);
 }else if(!street)centred(161,"BLINDS POSTED",SMALL|7);
 else rule(20);
 if(!oddsOn||actor){num(106,145,SMALL|7,left);text(" IN DECK");}
}
void target(void){
 u8 i,k,n=0,f=0,distinct;
 u16 m=0,missing=0,smask[4]={0,0,0,0},want;
 if(!street||street==5)return;
 for(i=0;i<street+2;i++){
  u8 c=i<2?h[0][i]:board[i-2];
  u16 bit=word(0xbb01+4*c);
  smask[suitOf[c]]|=bit;m|=bit;
 }
 for(i=0;i<10;i++){
  want=straights[i]&~m;
  if(want&&!(want&(want-1))&&!(missing&want)){missing|=want;n++;}
 }
 page(7);
 distinct=pop(m);
 for(i=0;i<4;i++)if(pop(smask[i])==4)f=1;
 page(6);
 k=category(myscore);
 if(k>=5)f=0;
 if(k>=4)n=0;
 const char *s=0;
 if(f&&n)s=n==1?"FLUSH + INSIDE   12 OUTS":"FLUSH + STRAIGHT   15 OUTS";
 else if(f)s="FLUSH DRAW  9 OUTS";
 else if(n){
  u8 open=0;
  for(i=0;i<9;i++)if((m&(15<<i))==(15<<i))open=1;
  s=n==1?"INSIDE STRAIGHT  4 OUTS":open?"OPEN STRAIGHT  8 OUTS":"DOUBLE GUTSHOT  8 OUTS";
 }
 else if(k==3)s=street==3?"FULL HOUSE / QUADS  7 OUTS":"FULL HOUSE / QUADS  10 OUTS";
 else if(k==2)s=street==4&&distinct==3?"FULL HOUSE DRAW  6 OUTS":"FULL HOUSE DRAW  4 OUTS";
 else if(k==1)s="TRIPS DRAW  2 OUTS";
 if(s)centred(153,s,SMALL|CYAN);
 put(209,153,SMALL|112,"O=OUTS");
}
void odds(void){
 u8 a,b;
 if(!street&&!locked){a=opening.win;b=opening.tie;}
 else{a=percent(successful);b=percent(split);}
 if(a+b>100)b=100-a;
 bar(17,BLACK);bar(18,BLACK);
 put(16,136,GREEN,"WIN ");number(a);glyph('%');
 put(101,136,RED,"LOSE ");number(100-a-b);glyph('%');
 put(187,136,GOLD,"SPLIT ");number(b);glyph('%');
 at(10,17);ink=1;paint(184);at(21,17);paint(184);
 if(!street&&!locked)put(16,145,SMALL|7,"TABLE");
 else{
  put(16,145,SMALL|7,(street==5&&tries==990)||(locked&&street==4)?"EXACT ":"EST ");number(tries);
 }
 // Exposed cards leave the deck as the entire unseen set.
 num(101,145,SMALL|7,left);text(" DECK");
 if(!locked){num(187,145,SMALL|7,left+2);text(" UNSEEN");}
}
void assistance(void){
 if(!street){lookup(hero);odds();return;}
 simStart(0,street,0);
 target();
 centred(136,"CALCULATING...",7);
}
void tips(void){
 u16 stop=street==5?990:16384;
 if(!street||tries>=stop){vsync();return;}
 page(7);
 // A timed batch also ends at each second boundary. Give it room
 // for more samples between redraws after the initial estimate.
 u8 n=tries<32?16:tries<128?32:timing?144:96;
 // End a batch at the next clock change. Include the new digits in
 // the odds redraw so a full batch cannot delay the warning.
 while(n--&&tries<stop&&!key&&shown==secondsLeft)sample(street);
 page(6);
 if(tries&&!key){
  odds();
  if(shown!=secondsLeft)drawClock();
  swap();
 }
}
u16 enterNumber(u8 row,u16 old,u16 lo,u16 up){
 u16 v=old;
 u8 fresh=1,k;
 while(1){
  bar(row,BLACK);num(111,row*8,GOLD,v);glyph('_');swap();
  k=get(NUMERIC);
  if(k==TIME_UP)return BET_EXPIRED;
  if(k==' ')return CANCEL;
  if(k==13&&v>=lo&&v<=up)return v;
  if(k=='D'){fresh=0;v/=10;}
  if(k>='0'&&k<='9'){
   if(fresh)v=0;
   fresh=0;
   if(v<=up/10&&v*10+k-'0'<=up)v=v*10+k-'0';
  }
 }
}
// A raise is a street total. Size the increment from the pot after
// calling. Use division first so even a 19,998-chip pot fits in 16 bits.
u16 potPreset(u8 k){
 u16 n=pot+price;
 if(k=='1')n/=3;
 if(k=='2')n/=2;
 if(k=='3')n-=((n+3)/4);
 n+=high;
 return min(ceiling,max(minimum,n));
}
u16 betMenu(void){
 u16 v=minimum;
 u8 k,running=timing;
 for(;;){
  for(u8 row=17;row<24;row++)bar(row,BLACK);
  put(13,136,GOLD,high?"RAISE TO  ":"BET  ");number(v);
  put(13,149,SMALL|7,"RANGE  ");number(minimum);text(" - ");number(ceiling);
  put(121,137,SMALL|CYAN,"M MIN");put(163,137,SMALL|CYAN,"P POT");put(206,137,SMALL|CYAN,"A MAX");
  put(121,149,SMALL|WHITE,"O LESS");put(163,149,SMALL|WHITE,"I MORE");put(206,149,SMALL|WHITE,"N NUMBER");
  centred(161,"1  1/3 POT     2  1/2 POT     3  3/4 POT",SMALL|GOLD);
  put(17,176,96," ENTER  CONFIRM ");right(239,176,WHITE,"SPACE  CANCEL");
  centred(177,"Z TITLE",SMALL|CYAN);
  swap();
  // After a cancelled exit the player only spends time once the keys return.
  timing=running;
  k=get(SIZE);
  if(k=='Z'){
   timing=0;
   if(confirmTitle())return 0;
   continue;
  }
  if(k==TIME_UP)return BET_EXPIRED;
  if(k==' ')return 0;
  if(k==13)return v;
  if(k=='M'||k=='D')v=minimum;
  if(k=='A')v=ceiling;
  if(k=='P'||(k>='1'&&k<='3'))v=potPreset(k);
  if(k=='O')v=v>minimum+blind?v-blind:minimum;
  if(k=='I')v=min(ceiling,v+blind);
  if(k=='N'){
   for(u8 row=17;row<24;row++)bar(row,BLACK);
   centred(146,"TYPE TOTAL",SMALL|7);
   centred(185,"D ERASE       ENTER OK       SPACE BACK",SMALL|CYAN);
   u16 edited=enterNumber(20,v,minimum,ceiling);
   if(edited==BET_EXPIRED)return BET_EXPIRED;
   if(edited!=CANCEL)v=edited;
  }
 }
}
void showStats(void){
 timing=0;
 proc(0x606a);matchStats();page(6);
}
// The bank 4 screens use the same permanent copy of the typefaces.
// The first visit uses the hidden screen as a transfer buffer.
static u8 viewsReady;
static void prepareViews(void){
 timing=0;
 if(!viewsReady){proc(0x6070);viewsReady=1;}
 else page(4);
}
// The first visit copies the drawing resources directly from the
// caller's bank (4 in Records, 6 after a hand) into bank 3.
static void prepareCollection(void){
 static u8 ready;
 if(!ready){proc(0x6076);ready=1;}
 else page(3);
}
void openCollection(u8 mode,u8 returnBank){
 prepareCollection();
 collection(mode);
 page(returnBank);
}
static u8 scene;
void listen(u8 pick,u8 returnBank){
 page(7);
 send(0x607c,pick?pick:scene);
 page(returnBank);
}
void soundtrack(u8 context){
 scene=context;
 listen(lib.soundtrack,6);
}
static u8 presenting;
void presentTrophy(u8 id,u8 shared){
 presenting=1;
 prepareCollection();
 trophyScreen(id,shared);
 page(id==LEAGUE?4:6);
}
// The trophy stays visible while the game draws Results behind it.
// Discard early input only once that next picture is on screen.
void endPresentation(void){
 if(presenting){key=0;presenting=0;}
}
u8 leagueMenu(u8 fromMatch){
 prepareViews();
 u8 play=league(fromMatch);
 page(6);
 return play;
}
static void openView(void (*drawView)(void)){
 prepareViews();
 drawView();
 page(6);
}
static void returnToLeague(void){
 u8 fromMatch=finished;
 playing=finished=eventId=roundIndex=0;
 copy((u8*)&choice,(u8*)&cfg,sizeof(Config));
 if(!leagueMenu(fromMatch)&&!eventMenu())settings();
}
static void pauseLeagueMatch(void){
 for(;;){
  prepareViews();
  u8 action=leaguePause();
  page(6);
  if(action=='X'){discardGame();returnToLeague();return;}
  if(action!='T'||confirmTitle())return;
 }
}
u8 special(u8 k){
 switch(k){
  case 'Z':timing=0;confirmTitle();return 1;
  case 'S':
   timing=0;
   if(eventId==LEAGUE)pauseLeagueMatch();
   else if(eventId)pauseEvent();
   else settings();
   return 1;
  case 'L':openView(records);return 1;
  case 'G':showStats();return 1;
  case 'H':openView(guide);return 1;
  case 'B':if(eventId==FLYING_BLIND)return 1;cfg.guide=!cfg.guide;return 1;
  case 'M':cfg.musicOn=!cfg.musicOn;music=cfg.musicOn;return 1;
 }
 return 0;
}
u16 desired;
static void drawClock(void){
 shown=secondsLeft;
 at(5,14);ink=shown<=5?80:112;
 paint(157);paint(156);paint(156);paint(156);
 px(50,112);number(shown);glyph('S');
}
static void refreshClock(void){
 if(secondsLeft&&shown!=secondsLeft){
  drawClock();
  patch(5,14,4,1);
 }
}
static u8 chooseMove(u8 timed){
 u8 k=0;
 for(;;){
  actionTable();details();actions();
  if(timed)drawClock();
  if(oddsOn){
   // Secondary screens pause the public cards and sample pool.
   if((k=='H'||k=='G'||k=='O')&&tries){target();odds();}
   else assistance();
  }
  swap();
  u8 group=price?(ceiling>high?PLAY:FACING_ALL):high?CHECK:OPEN;
  if(eventId)group=(eventId==FLYING_BLIND?BLIND_PLAY:EVENT_PLAY)+
                     (price?(ceiling>high?0:1):high?2:3);
  if(oddsOn&&(street==3||street==4))group|=HAS_OUTS;
  // A pause key can wait behind a redraw until the last tick. Never
  // reopen an expired decision or play a key typed on the way back.
  if(timed&&!timing&&k){
   if(!secondsLeft)return TIME_UP;
   key=0;
  }
  panel=group;
  timing=timed;
  u16 since=frames;
  u8 tick=(u8)(hand+stage),interval=58;
  while(!key){
   if(timed)refreshClock();
   if((u16)(frames-since)>=interval){
    idleFace(tick++);
    since=frames;interval=82+((tick*23)&63);
   }
   else if(oddsOn)tips();else vsync();
  }
  k=get(group);
  if(k==TIME_UP)return TIME_UP;
  if(k=='O'&&(group&HAS_OUTS)){
   openView(showOuts);continue;
  }
  if(k=='F'&&price)return 'F';
  if(k=='C')return 'C';
  if(k=='R'&&ceiling>high){
   desired=betMenu();
   if(titlePending)return 'X';
   if(desired==BET_EXPIRED)return TIME_UP;
   if(desired)return 'R';
  }
  if(special(k)&&!playing)return 'X';
 }
}

u8 human(void){
 shown=0;
 secondsLeft=lib.seconds;
 subTick=50;
 u8 move=chooseMove(lib.seconds);
 timing=0;
 if(key==TIME_UP)key=0;
 if(move!=TIME_UP)return move;
 drawClock();
 for(u8 y=17;y<24;y++)bar(y,BLACK);
 centred(144,"TIME UP",GOLD);
 centred(160,price?"AUTO FOLD":"AUTO CHECK",WHITE);
 swap();wait(35);key=0;
 return price?'F':'C';
}

void newHand(void){
 page(1);beginHand();page(6);
 transition(0,0);key=0;
}
u8 sameRival,lowStack;
void configureEvent(u8 id,u8 round){
 page(0);eventRules(&eventCfg,id,round);page(6);
}
u8 validImport(const Library *p){
 page(0);u8 ok=validGame(p);page(4);
 return ok;
}
void discardGame(void){
 paying=1;zero((u8*)&savedGame,sizeof(SavedGame));paying=0;
}
static void startGame(u8 resume){
 paying=1;page(0);
 if(!resume)saveOpening();
 restoreGame();page(6);paying=0;
 soundtrack(eventId?FINALS:TABLE_MIX);
 newHand();
}
void newMatch(void){startGame(0);}
void nextStreet(void){
 current[0]=current[1]=lastMove=acted=raises=0;last=blind;
 actor=!btn;
 stage++;
 do{board[street++]=deck[--left];}while(street<3);
 myscore=score(0);
 page(6);transition(0,0);
 key=0;
}
void commit(u8 move){
 u16 v=high,amt;
 page(1);observe(move);page(6);
 if(move=='F'){folded=actor;settle();return;}
 if(move=='R'){
  v=desired;
  last=v-high;raises++;acted=0;
  if(!actor&&!street)preRaise=1;
 }
 amt=v-current[actor];
 if(!actor&&!street&&amt)vpip=1;
 current[actor]=v;stack[actor]-=amt;pot+=amt;
 lastWho=actor;lastMove=move=='R'?(high?'R':'B'):(price?'C':'K');
 actor=!actor;
 if(amt)transition(!actor,amt);else blip(CLICK);
 if(v==current[actor]&&acted&&stack[0]&&stack[1]){
  if(street==5)settle();else nextStreet();
 }else acted=1;
 key=0;
}
void runout(void){
 u8 previous=14;
 if(tableReady)swap(); // A blind may have exhausted the stack on the deal.
 tableReady=0;
 if(street<5)turnCards(1,0,2);
 locked=1;allAt=street;
 while(street<5){
  draw();
  if(oddsOn||street==allAt){
   simStart(0,street,1);page(7);
   u8 n=street==4?44:street==allAt?192:96;
   for(u8 i=0;i<n;i++){
    u8 result=sample(street);
    if(street==4){
     rivers[2*i]=trial[6];rivers[2*i+1]=result;
    }
   }
   page(6);
   if(street==allAt){
    allHuman=percent(successful);
    allCpu=percent(tries-successful-split);
   }
  }
  if(oddsOn)previous=allInPanel(previous);
  else{
   centred(160,"ALL IN",GOLD);
   num(106,145,SMALL|7,left);text(" IN DECK");swap();
  }
  wait(street==4?(oddsOn?92:46):34);
  nextStreet();
 }
 settle();
}
u8 badBeat,survived;
void noteBeat(void){
 if(winner==2)return;
 u8 from=allAt!=NOT&&allAt<5?allAt:4;
 u16 loss;
 if(allAt!=NOT&&allAt<5)loss=winner?allHuman:allCpu;
 else{
  u8 n=44;
  simStart(winner==1?0:1,from,1);
  page(7);while(n--)sample(from);page(6);
  loss=percent(successful);
 }
 badBeat=loss>=90;
 u16 *saved=winner?&me->bad:&me->lucky;
 if(loss>50&&loss>*saved){
  *saved=loss;
  if(winner)me->badAt=from;else me->luckyAt=from;
  u8 *p=winner?me->badCards:me->luckyCards;
  copy(p,h[0],2);copy(p+2,h[1],2);copy(p+4,board,5);
 }
}
static __at(PAYOUT_RECORD) Record pendingRecord;
void settle(void){
 // A browser tab can lose focus while the player record is changing.
 paying=1;
 Record *profile=me;
 // A showdown and the other fixtures can span several browser saves.
 // Keep this payout private until both the record and round are ready.
 if(eventId==LEAGUE){
  copy((u8*)&pendingRecord,(u8*)me,sizeof(Record));
  me=&pendingRecord;
 }
 u8 show=folded==NOT;
 badBeat=survived=0;
 if(show){
  cpuscore=score(1);page(6);
  winner=myscore==cpuscore?2:myscore<cpuscore?0:1;
  survived=winner!=2&&!stack[winner];
  me->shown++;
  noteBeat();
  if(!winner)me->victories++;
  if(locked){
   me->all++;if(!winner)me->good++;if(winner==2)me->chopped++;
  }
 }else{
  winner=!folded;
  u16 refund=current[winner]-current[folded];
  stack[winner]+=refund;pot-=refund;
  if(!winner)me->stole++;
  if(!folded)me->folds++;
 }
 prize=winner==2?pot/2:pot;
 if(winner==2){stack[0]+=prize;stack[1]+=prize;me->ties++;}
 else stack[winner]+=pot;
 if(!winner){
  me->won++;me->run++;if(me->run>me->streak)me->streak=me->run;
  if(pot>me->big)me->big=pot;
 }else me->run=0;
 if(myscore&&(!me->best||myscore<me->best)){
  me->best=myscore;copy(me->bestCards,h[0],2);copy(me->bestCards+2,board,street);
  for(u8 i=2+street;i<7;i++)me->bestCards[i]=NOT;
 }
 // Finish the simulations first. leagueResult publishes the round at
 // vblank so the profile counters follow within the same saved frame.
 finished=!stack[0]||!stack[1];
 if(finished&&eventId==LEAGUE){page(4);leagueResult();}
 page(1);learn();scoreMatch();
 page(4);earnAchievements();
 if(eventId==LEAGUE){
  copy((u8*)profile,(u8*)me,sizeof(Record));
  me=profile;
 }
 page(0);recordStats();savePayout();page(6);
 paying=0;
}

// Each bit represents one rank. Expand the two masks in comparison
// order, keeping duplicate ranks together and kickers in descending order.
u8 fiveRanks[2][5],kind[2],decider,boardPlays;
const u8 repeats[]={1,2,2,3,1,1,3,4};
void orderRanks(u8 p){
 Value *v=&val[p];
 u8 *out=fiveRanks[p];
 u8 t=v->type,i,j;
 if(t==4||t==8){
  // Straight indices start at 1 for the five-high wheel.
  i=v->main+2;
  for(j=0;j<5;j++,i--)*out++=i==255?12:i;
  return;
 }
 u16 mask=v->main;
 u8 n=repeats[t];
 for(u8 pass=0;pass<2;pass++){
  for(i=13;i--;){
   if(mask&bits[i])for(j=n;j;j--)*out++=i;
  }
  mask=v->other;
  n=t==6?2:1;
 }
}
void showdown(void){
 // The payout is already settled. Reuse the seven-card masks
 // for display only, now that BOTH sets of hole cards are public.
 simStart(0,5,1);
 page(7);compare();
 orderRanks(0);orderRanks(1);
 kind[0]=category(myscore);kind[1]=category(cpuscore);
 decider=NOT;
 if(winner==2){
  copy(temp,board,5);
  boardPlays=scoreTemp(5)==myscore;
 }else if(kind[0]==kind[1]){
  for(u8 i=0;i<5;i++)if(fiveRanks[0][i]!=fiveRanks[1][i]){decider=i;break;}
 }
 page(6);
 for(u8 p=0;p<2;p++){
  u8 y=17+p;
  put(13,y*8,p?PINK:CYAN,p?"CPU":"YOU");
  put(51,y*8,p==winner?(decider==NOT?GOLD:WHITE):7,cats[kind[p]]);
  for(u8 i=0;i<5;i++){
   at(22+2*i,y);
   // Highlight a complete pair, trip or quad, or just the deciding kicker.
   ink=decider!=NOT&&fiveRanks[p][i]==fiveRanks[p][decider]?(p==winner?112:WHITE):7;
   paint(189+fiveRanks[p][i]);
  }
 }
 explain();
 page(1);showWinners();page(6);
}
// A split uses two distinct 18-byte backing patches. Draw both BEFORE
// the vblank flip, then restore the hidden screen in the same pass.
void packets(u8 i,u8 piece){
 u8 x=i==2||i==3?29:28;
 if(winner!=hero)counter(winner==2?27:x,9-i,piece,PATCH);
 if(winner!=cpu)counter(winner==2?29:x,9+i,piece,PATCH+18);
}
void payout(void){
 u8 piece=units(prize)>1?2:1;
 swap();wait(5);
 for(u8 y=7;y<=10;y++)erase(27,y,4);
 blip(POT);
 for(u8 i=0;i<7;i++){
  packets(i,piece);swap();packets(i,0);
 }
 prize=0;
 poolDisplay(lastPot);
 for(u8 p=0;p<2;p++)if(winner==p||winner==2){
  erase(21,p?3:14,5);
  erase(28,p?4:15,2);
  stackView(p);
 }
 blip(winner==2?CLICK:winner?LOSE:finished?MATCH_FANFARE:WIN);
}
void result(void){
 tableReady=0;
 // The award exists only on first arrival. Help and Records must not
 // repeat the flip, and a fold must never expose the CPU cards.
 if(prize&&folded==NOT&&(!locked||allAt==5))turnCards(1,0,2);
 draw();
 if(folded==NOT)showdown();
 else centred(145,folded?"CPU FOLDED":"YOU FOLDED",WHITE);
 centred(160,finished?(winner?"CPU WINS MATCH":"YOU WIN MATCH"):
    winner==2?"SPLIT POT":winner==1?"CPU WINS":"YOU WIN",GOLD);
 if(prize){
  u8 longShot=locked&&allAt<5&&winner!=2&&(winner?allCpu:allHuman)<=10;
  if(survived||badBeat||longShot){
   if(survived)expression(winner,RELIEF);
   if(badBeat)expression(!winner,SHOCK);
   if(longShot)luckyFlash();
   else{swap();wait(6);}
   // Return to the normal win/loss expressions before chips move.
   faceAt(0);faceAt(1);
  }
  if(folded==NOT&&winner==hero&&kind[hero]>=7){
   page(0);celebrate();page(6);
  }
  payout();
 }
 if(finished&&eventId)centred(169,eventId==LEAGUE?" SPACE  LEAGUE TABLE ":" SPACE  EVENT RESULT ",SMALL|96);
 else centred(169,finished?" SPACE  NEW MATCH ":"  SPACE   NEXT HAND  ",SMALL|96);
 if(firstNewPage<4)put(8,169,SMALL|GOLD,"A NEW");
 else put(8,169,SMALL|CYAN,"A AWARDS");
 bottom();
 swap();key=0;
 u8 group=AGAIN;
 if(finished&&eventId)group=eventId==LEAGUE?LEAGUE_DONE:EVENT_DONE;
 else if(eventId)group=eventId==FLYING_BLIND?BLIND_HAND:EVENT_HAND;
 u8 k=get(group);
 if(k=='A'){openCollection(ACHIEVEMENTS,6);return;}
 if(finished&&eventId&&(k==' '||k==13||k=='S')){
  if(eventId==LEAGUE)returnToLeague();else eventResult();
  return;
 }
 if(k==' '||k==13){if(finished)newMatch();else newHand();}
 else special(k);
}

// Unwind the menu and the current hand before waiting for a title key.
// Calling the title loop from a menu would nest another game on the stack.
u8 confirmTitle(void){
 clearPrompt();
 centred(164,"RETURN TO TITLE?  Y/N",GOLD);
 if(playing&&!finished)
  centred(180,handDone?"KEEP GAME FOR LATER":"DISCARD UNFINISHED HAND",SMALL|WHITE);
 swap();
 u8 k;
 do{k=get(CONFIRM);}while(k!='Y'&&k!='N'&&k!=' ');
 if(k!='Y')return 0;
 playing=finished=handDone=locked=eventId=roundIndex=0;
 titlePending=1;
 return 1;
}

// The confirmation draws with the table fonts and leaves bank 6 mapped.
// Restore the caller's code bank before returning to its menu loop.
u8 bankTitle(u8 bank){
 page(6);
 u8 yes=confirmTitle();
 page(bank);
 return yes;
}

// Setup draws with bank 6 mapped. The fixed-RAM presentation routine
// always restores that bank before returning to its caller.
Config choice;
const u8 limits[5]={0,10,20,30,60};
u8 timeIndex(void){
 for(u8 i=1;i<sizeof limits;i++)if(lib.seconds==limits[i])return i;
 return 0;
}
u8 replaceGame(void){
 if(!savedGame.mode)return 1;
 clearPrompt();centred(171,"REPLACE SAVED GAME?  Y/N",GOLD);swap();
 return get(CONFIRM)=='Y';
}
void settings(void){
 page(6);
 if(finished)soundtrack(LOUNGE);
 copy((u8*)&choice,(u8*)&cfg,sizeof(Config));
 for(;;){
  u8 active=playing&&!finished;
  u8 changed=choice.sb!=cfg.sb||choice.bb!=cfg.bb||
   choice.st[0]!=cfg.st[0]||choice.st[1]!=cfg.st[1]||choice.period!=cfg.period;
  u8 mode=active?(changed?NEW_MATCH:RESUME):(finished?NEW_MATCH:SETUP);
  showSetup(mode);
  label(136,10,'D',"TIMER");
  if(lib.seconds){num(201,80,CYAN,lib.seconds);glyph('S');}
  else put(201,80,7,"OFF");
  label(16,21,'A',"TRACKS");
  swap();
  u8 k=get(mode);
  blip(CLICK);
  if(k=='A'){
   prepareCollection();tracks();page(6);
   continue;
  }
  if(k=='T'){
   if(confirmTitle())return;
   continue;
  }
  if(k=='G'){
   if(eventMenu())return;
   continue;
  }
  if(k==13||k==' '||(mode==RESUME&&k=='N')){
   if(!active&&!replaceGame())continue;
   if(active&&(changed||k=='N')){
    clearPrompt();
    centred(171,"RESTART MATCH?  Y/N",GOLD);swap();
    if(get(CONFIRM)!='Y'){
     // Only discard changes that would invalidate the hand in progress.
     choice.sb=cfg.sb;choice.bb=cfg.bb;choice.period=cfg.period;
     choice.st[0]=cfg.st[0];choice.st[1]=cfg.st[1];
     continue;
    }
   }
   if(!active||changed||k=='N')playing=0;
   copy((u8*)&cfg,(u8*)&choice,sizeof(Config));
   music=cfg.musicOn;
   if(cfg.level!=2)expert=0;
   return;
  }
  if(k=='D')lib.seconds=limits[(timeIndex()+1)%sizeof limits];
  else if(k=='0')tableOptions();
  else changeSetting(k);
  if(titlePending)return;
  // Persist applied settings immediately. During a live match keep
  // changes to the seat and betting structure pending until confirmed.
  if(!active)copy((u8*)&cfg,(u8*)&choice,sizeof(Config));
  else{
   cfg.musicOn=choice.musicOn;cfg.sfx=choice.sfx;cfg.guide=choice.guide;
   if(cfg.villain!=choice.villain)sameRival=savedGame.rival=0;
   savedGame.villain=choice.villain;savedGame.level=choice.level;
   // Only committing a lower difficulty ends an all-Expert match.
   savedGame.expert=expert&&choice.level==2;
   cfg.level=choice.level;cfg.villain=choice.villain;
   copy(cfg.suit,choice.suit,4);
  }
 }
}
void mini(u8 c){
 if(c==NOT)return;
 u8 s=suitOf[c];
 ink=120+cfg.suit[s];paint(189+rankOf[c]);paint(152+s);
}
// Copy one Help tab into the idle Expert sample space before
// paging the font back in. The first tab fits in half the space.
u8 *helpTab(u8 tab){
 u8 *p=(u8*)0x5b80;
 page(7);
 if(!tab)memcpy(p,(const u8*)0xe000,256);
 else memcpy(p,(const u8*)(0xdf00+512u*tab),512);
 page(4);
 return p;
}
static void readyTitle(void){
 if(savedGame.mode){
  erase(8,21,16);
  centred(168,"  SPACE   RESUME  ",112);
 }
 swap();
}
static void titleMenu(void){
 u8 k,phase=0,group=savedGame.mode?SAVED_TITLE:TITLE;
 soundtrack(LOUNGE);
 music=cfg.musicOn;
 do{
  panel=group;
  page(7);
  while(!key){
   send(0xfc00,phase);
   // A key can interrupt the screen copy. Retry that step if ignored.
   if(!key&&++phase==200)phase=0;
  }
  page(6);
  k=get(group);
 }while(k!=' '&&k!=13&&k!='S'&&k!='H'&&k!='L'&&k!='G'&&k!='D');
 if(k=='D'){
  openView(playerData);
  titlePending=1;
 }else if(k=='G'){
  copy((u8*)&choice,(u8*)&cfg,sizeof(Config));
  if(!eventMenu())settings();
 }else if(k!=' '&&k!=13){
  special(k);
  if(k!='S')titlePending=1;
 }else if(savedGame.mode){
  do{proc(0x606a);k=resumeMenu();page(6);}while(k=='N'&&!replaceGame());
  if(k==13)startGame(1);
  if(k==' ')titlePending=1;
 }
}
void main(void){
 page(0);initialize();page(6);
 readyTitle();
 titlePending=0;
 titleMenu();
 u8 k;
 for(;;){
  if(titlePending){
   titlePending=0;
   proc(0x6040);readyTitle();key=0;
   titleMenu();
   continue;
  }
  if(!playing)newMatch();
  if(handDone){result();continue;}
  if((!stack[0]||!stack[1])&&current[0]==current[1]){runout();continue;}
  calculate();
  if(actor==1){
   actionTable();expression(cpu,THINK);
   details();centred(169,"CPU THINKING...",SMALL|PINK);swap();
   u8 t=frames;
   k=strategy();
   while((u8)(frames-t)<22)vsync();
  }else k=human();
  if(k!='X')commit(k);
 }
}
