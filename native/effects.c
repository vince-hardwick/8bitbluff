// Table effects in bank 1. Only fixed code selects a bank or swaps screens.
#include "poker.h"
#include "../build/turn.h"

// Hand-drawn 16-pixel rows inside the centre of each original portrait.
// Each row spans two cells. Leave skin colours, hair, hats and ears in
// place. From top to bottom the variations are eyelids, eyes turned
// towards the table, a raised brow, relief and a wide-eyed reaction.
static const u16 eyes[5][4][6]={
 {{0x4ff2,0x43c2,0xffff,0xffff,0xa3c5,0xff7f},
  {0x1efe,0x43c2,0x7ffe,0xffff,0xc3c3,0xffff},
  {0x03e2,0x0fde,0x3ffc,0xbffd,0xc3c3,0xffff},
  {0x47e2,0x03c0,0x7ffe,0xffff,0xc3c3,0xff7f}},
 {{0x4ff2,0x43c2,0xffff,0xc3c3,0xb3f1,0xf373},
  {0x1efe,0x43c2,0x7ffe,0xc3c3,0xe3e3,0xf3f3},
  {0x03e2,0x0fde,0x3ffc,0x83c1,0xe3e3,0xf3f3},
  {0x47e2,0x03c0,0x7ffe,0xc3c3,0xf373,0xff7f}},
 {{0x47c2,0x43fe,0xffff,0xc3c3,0xb3f1,0xf373},
  {0x1ec2,0x43fe,0x7ffe,0xc3c3,0xe3e3,0xf3f3},
  {0x03c2,0x0ffe,0x3ffc,0x83c1,0xe3e3,0xf3f3},
  {0x47c2,0x03fe,0x7ffe,0xc3c3,0xf373,0xff7f}},
 {{0x7ffe,0x47e2,0xffff,0xb7ed,0xc3c3,0xff7f},
  {0x1efe,0x47e2,0x7ffe,0xb7ed,0xc3c3,0xffff},
  {0x03e2,0x0ffe,0x3ffc,0xb7ed,0xc3c3,0xffff},
  {0x47e2,0x07e0,0x7ffe,0xb7ed,0xc3c3,0xff7f}},
 {{0x7ffe,0x63c6,0xffff,0xc3c3,0xdbdb,0xc3c3},
  {0x1ffe,0x43c2,0x7ffe,0xc3c3,0xdbdb,0xc3c3},
  {0x03e2,0x0ffe,0x3ffc,0x83c1,0xdbdb,0xc3c3},
  {0x7ffe,0x43c2,0x7ffe,0xc3c3,0xdbdb,0xc3c3}}
};
static u8 *cell(u8 x,u8 y){
 return (u8*)(0x4000+((u16)(y&24)<<8)+(y&7)*32+x);
}
void pose(u8 p,u8 expression){
 const u16 *mask=eyes[expression][p?rules.villain:me->face];
 u8 y=p?2:13;
 u8 *line=cell(1,y)+512;
 for(u8 i=0;i<6;i++){
  u16 bits=*mask++;
  line[0]=bits>>8;line[1]=bits;line+=256;
 }
 if(expression==SHOCK){
  line=cell(1,y+1)+4*256;
  line[0]=0x7e;line[1]=0x7e;
  line[256]=0x3c;line[257]=0x3c;
  line[512]=0x1e;line[513]=0x78;
 }
}

void turnSurface(u8 y,u8 step){
 u8 big=y==6;
 sprite((u16)(big?turn4[step]:turn3[step-1]),3+big,4+big);
}

// Mark actual physical cards. For equivalent choices take the board
// first so a player whose best hand is on the board uses no hole cards.
// A flush needs at least three of its suit among the community cards.
u8 winningMask[2];
static u8 selectFive(u8 p){
 u8 cards[7],mask=0,flush=NOT;
 for(u8 i=0;i<5;i++)cards[i]=board[i];
 cards[5]=h[p][0];cards[6]=h[p][1];
 if(kind[p]==5||kind[p]>=8){
  u8 count[4]={0,0,0,0};
  for(u8 i=0;i<7;i++)if(++count[suitOf[cards[i]]]==5)flush=suitOf[cards[i]];
 }
 for(u8 r=0;r<5;r++){
  u8 bit=1;
  for(u8 i=0;i<7;i++,bit<<=1){
   u8 c=cards[i];
   if(!(mask&bit)&&rankOf[c]==fiveRanks[p][r]&&(flush==NOT||suitOf[c]==flush)){
    mask|=bit;break;
   }
  }
 }
 return mask;
}
// Only change blank border tiles. The two corner rank tiles keep
// their original pixels and suit ink. The central pip stays on white.
static void outline(u8 x,u8 y,u8 big,u8 active){
 u8 w=3+big,ht=w+1;
 for(u8 j=0;j<ht;j++)for(u8 i=0;i<w;i++){
  u8 *a=(u8*)(0x5800+32*(y+j)+x+i);
  if(!active){*a&=63;continue;}
  u8 r=i==w-1,b=j==ht-1;
  if((!i&&!j)||(r&&b)){*a=112|(*a&7);continue;}
  if(i&&!r&&j&&!b)continue;
  // White paper with a two-pixel yellow keyline.
  *a=126;
  u8 *s=cell(x+i,y+j);
  u8 edge=!i?192:r?3:0;
  for(u8 n=0;n<8;n++,s+=256)
   *s=(!j&&n<2)||(b&&n>=6)?255:edge;
 }
}
void showWinners(void){
 for(u8 p=0;p<2;p++){
  u8 pick=winningMask[p]=winner==2||winner==p?selectFive(p):0;
  outline(12,p?1:12,0,pick&32);
  outline(16,p?1:12,0,pick&64);
 }
 u8 used=winningMask[0]|winningMask[1];
 for(u8 i=0;i<5;i++,used>>=1)outline(2+5*i,6,1,used&1);
}
