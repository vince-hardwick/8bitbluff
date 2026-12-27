// Bank 4. The Help buffer is idle during a decision. The live odds
// simulation has its own pool and trial cards and stays intact.
#include <string.h>
#include "poker.h"

typedef struct {u8 card,kind,risk;} Out;
__at(0x5b80) Out outCards[47];

// Kev values for a fixed set of matching ranks form consecutive
// blocks. Ignore the kicker positions within each block.
static u16 made(u16 score,u8 kind){
 switch(kind){
  case 0:return 0;
  case 1:return (score-3326)/220;
  case 2:return (score-2468)/11;
  case 3:return (score-1610)/66;
  case 7:return (score-11)/12;
  default:return score;
 }
}

// A straight can use at most two missing ranks. For a suited run,
// neither of the player's cards of that suit can fill a gap.
static u8 runBeats(u16 mask,u16 blocked,u16 score,u16 wheel){
 for(u8 i=0;i<10&&score>1;i++){
  u16 gap=straights[i]&~mask;
  if((gap&blocked)||wheel-i>=score)continue;
  gap&=gap-1;
  if(!(gap&(gap-1)))return 1;
 }
 return 0;
}

// On a paired board, count how many of the two opposing cards each
// set would need. A rank held by the player cannot make enemy quads.
static u8 pairedBeats(u8 *counts,u16 score,u8 kind){
 if(kind<6)return 1; // A pair on board allows at least a full house.
 u8 a=rankOf[temp[0]],b=rankOf[temp[1]];
 for(u8 t=0;t<13;t++){
  if(!counts[t])continue;
  u8 held=(t==a)+(t==b);
  if(counts[t]>=2&&!held){
   // The first of each twelve quad scores has the highest kicker.
   u16 top=11+12*(12-t);
   if(top<score)return 1;
  }
  if(kind!=6||held==2)continue;
  // For a full house, at least three of the five cards must be
  // on the board. The remaining pair cannot share the trip rank.
  for(u8 p=0;p<13;p++){
   if(p==t||!counts[p])continue;
   if(min(3,counts[t])+min(2,counts[p])<3)continue;
   if(167+12*(12-t)+(12-p)-(p<t)<score)return 1;
  }
 }
 return 0;
}

static u8 canLose(u8 n,u16 score,u8 kind){
 // With four or five board cards there is always a legal hand
 // making at least trips. No private opponent data is needed.
 if(kind<3)return 1;
 u8 counts[13]={0},suits[4]={0},paired=0,flush=NOT;
 u16 mask=0;
 for(u8 i=2;i<n;i++){
  u8 c=temp[i],r=rankOf[c],s=suitOf[c];
  if(++counts[r]>1)paired=1;
  if(++suits[s]>=3)flush=s;
  mask|=bits[r];
 }
 if(flush!=NOT){
  if(kind<5)return 1;
  u16 suited=0,blocked=0;
  for(u8 i=0;i<n;i++)if(suitOf[temp[i]]==flush){
   if(i<2)blocked|=bits[rankOf[temp[i]]];
   else suited|=bits[rankOf[temp[i]]];
  }
  if(runBeats(suited,blocked,score,10))return 1;
  if(kind==5){
   if(paired)return 1;
   // The two highest available suited cards give the best plain flush.
   for(u8 i=0,r=13;i<2;){
    r--;
    if(!(bits[r]&(suited|blocked)))temp[i++]=13*flush+r;
   }
   u16 other=outScore(n);
   copy(temp,h[0],2);
   return other<score;
  }
 }
 if(paired)return pairedBeats(counts,score,kind);
 if(kind>4)return 0;
 if(runBeats(mask,0,score,1609))return 1;
 // On an unpaired board, trips require a pocket pair. Only a
 // higher board rank can give an opponent a better set.
 return kind==3&&mask>=2*bits[rankOf[temp[0]]];
}

u8 identifyOuts(void){
 u8 n=street+2,count=0;
 copy(temp,h[0],2);
 copy(temp+2,board,street);
 u16 current=outScore(n);
 u8 kind=category(current);
 u16 ranks=made(current,kind);
 for(u8 c=0;c<52;c++){
  u8 i=0;
  while(i<n&&temp[i]!=c)i++;
  if(i<n)continue;
  temp[n]=c;
  u16 next=outScore(n+1);
  if(next>=current)continue;
  u8 better=category(next);
  if(better!=kind||made(next,better)!=ranks){
   Out *o=&outCards[count++];
   o->card=c;o->kind=better;o->risk=canLose(n+1,next,better);
  }
 }
 return count;
}

// Keep the cards in suit order within each result. The two arrays
// together occupy 611 bytes of the 640-byte idle Help buffer.
#define CARDS_PER_ROW 7
#define ROWS_PER_PAGE 7
typedef struct {u8 kind,risk,length,cards[CARDS_PER_ROW];} Row;
__at(0x5c10) Row lines[47];
// SDCC 4.5 only warns on a failed static assertion. A negative array
// bound stops the build without allocating any memory on the Spectrum.
typedef char OutsCardsMustFitBeforeRows[sizeof outCards<=0x5c10-0x5b80 ? 1 : -1];
typedef char OutsRowsMustFitBeforeProfiles[sizeof lines<=0x5e00-0x5c10 ? 1 : -1];

// High-card changes are never outs, so row zero can distinguish a
// shared pair from one made with a hole card.
#define BOARD_PAIR 0
static u8 groupCards(u8 count){
 u8 used=0;
 for(u8 i=0;i<count;i++){
  Out *o=&outCards[i];
  if(o->kind!=1)continue;
  u8 r=rankOf[o->card];
  if(r!=rankOf[h[0][0]]&&r!=rankOf[h[0][1]])o->kind=BOARD_PAIR;
 }
 for(i16 kind=9;kind>=0;kind--)for(u8 risk=0;risk<2;risk++){
  Row *line=0;
  for(u8 i=0;i<count;i++){
   Out *o=&outCards[i];
   if(o->kind!=kind||o->risk!=risk)continue;
   if(!line||line->length==CARDS_PER_ROW){
    line=&lines[used++];
    line->kind=kind;line->risk=risk;line->length=0;
   }
   line->cards[line->length++]=o->card;
  }
 }
 return used;
}

static void strip(u8 x,u8 y,u8 *cards,u8 n){
 for(u8 i=0;i<n;i++,x+=3){
  at(x,y);mini(cards[i]);
 }
}

static void drawOuts(u8 count,u8 used,u8 first){
 head("OUTS");
 put(8,16,CYAN,"YOU");strip(5,2,h[0],2);
 put(96,16,CYAN,"BOARD");strip(17,2,board,street);
 put(8,32,GOLD,street==3?"TURN":"RIVER");
 num(56,32,WHITE,count);text(" OF ");number(50-street);text(" IMPROVE");
 if(used>ROWS_PER_PAGE){
  put(184,32,CYAN,"PAGE ");number(1+first/ROWS_PER_PAGE);glyph('/');
  number((used+ROWS_PER_PAGE-1)/ROWS_PER_PAGE);
  put(8,184,first?WHITE:7,"1 PREV");put(80,184,first+ROWS_PER_PAGE<used?WHITE:7,"2 NEXT");
 }
 rule(5);
 if(!count){
  centred(80,"NO OUTS ON THE NEXT CARD",WHITE);
  centred(96,cats[category(myscore)],CYAN);
 }
 for(u8 i=0;i<ROWS_PER_PAGE&&first+i<used;i++){
  Row *line=&lines[first+i];
  u8 y=6+2*i;
  put(8,y*8+1,SMALL|WHITE,line->kind==BOARD_PAIR?"BOARD PAIR":cats[line->kind]);
  put(8,y*8+9,SMALL|(line->risk?GOLD:GREEN),line->risk?"CAN LOSE":"UNBEATEN");
  strip(10,y,line->cards,line->length);
 }
 if(count)centred(161,street==3?"UNBEATEN CAN TIE. THE RIVER MAY CHANGE THIS.":"UNBEATEN HANDS CAN STILL TIE.",SMALL|CYAN);
 centred(169,"BOARD PAIRS COUNT. KICKERS ALONE DO NOT.",SMALL|7);
 rule(22);
 right(248,184,GOLD,"SPACE BACK");
 proc(0x6073);
}

void showOuts(void){
 u8 count=identifyOuts(),used=groupCards(count);
 u8 first=0;
 for(;;){
  drawOuts(count,used,first);
  for(;;){
   u8 k=get(used>ROWS_PER_PAGE?OUTS_PAGES:OUTS_VIEW);
   if(k==' '||k==13)return;
   if(k=='1'&&first){first-=ROWS_PER_PAGE;break;}
   if(k=='2'&&first+ROWS_PER_PAGE<used){first+=ROWS_PER_PAGE;break;}
  }
 }
}
