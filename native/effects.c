// Table effects in bank 1. Only fixed code selects a bank or swaps screens.
#include "poker.h"
#include "../build/turn.h"

// Each table uses the same bitmap. Change only the colour cells of
// the rail, cloth, vacancies and trim before revealing the screen.
// The last four columns inside the rail are reserved for moving chips.
typedef struct {u8 cloth,trim,band,rule;} Finish;
static const Finish finish[]={
 {0,4,8,1},
 {8, CYAN,8,5},
 {16,GOLD,16,2},
 {24,GOLD,24,3},
 {0,WHITE,56,7}
};
void colourTable(u8 theme,u8 dealt){
 const Finish *f=&finish[theme];
 u8 *a=(u8*)0x5800;
 // Cache these bytes before the loops. SDCC can otherwise advance
 // the struct pointer on each iteration of the two divider writes.
 u8 x,y,trim=f->trim,rule=f->rule,cloth=f->cloth;
 for(x=17;x<32;x++)a[x]=theme==MONOCHROME?56:f->band+(a[x]==14?6:7);
 for(x=0;x<32;x++){
  a[x+16*32]=a[x+22*32]=rule;
 }
 for(y=1;y<16;y++){
  u8 *row=a+y*32;
  if(y==5||y==11){
   for(x=0;x<8;x++)row[x]=trim;
   for(x=y==5?26:24;x<32;x++)row[x]=trim;
  }else if(y>5&&y<11){
   row[0]=row[31]=trim;
   for(x=1;x<=26;x+=5)row[x]=cloth;
   for(x=2+5*dealt;x<26;x+=5)
    row[x]=row[x+1]=row[x+2]=row[x+3]=cloth+(trim&7);
  }else row[11]=row[19]=trim;
 }
}

// Hand-drawn 16-pixel rows inside the centre of each original portrait.
// Each row spans two cells. Leave skin colours, hair, hats and ears in
// place. From top to bottom the variations are eyelids, eyes turned
// towards the table, a raised brow, relief and a wide-eyed reaction.
static const u16 eyes[5][CAST_SIZE][6]={
 {{0x4ff2,0x43c2,0xffff,0xffff,0xa3c5,0xff7f},
  {0x1efe,0x43c2,0x7ffe,0xffff,0xc3c3,0xffff},
  {0x03e2,0x0fde,0x3ffc,0xbffd,0xc3c3,0xffff},
  {0x47e2,0x03c0,0x7ffe,0xffff,0xc3c3,0xff7f},
  {0x47e2,0xffff,0xffff,0xc3c3,0x0180,0xbc3d},
  {0xd7e3,0xaff7,0xe7fc,0xf1f3,0xffff,0xc1e1},
  {0x7ffe,0xffff,0x83c1,0x83c1,0xbfdd,0x83c1},
  {0x7ff0,0xc7f8,0xfbfc,0x7ff9,0xffff,0xc343}},
 {{0x4ff2,0x43c2,0xffff,0xc3c3,0xb3f1,0xf373},
  {0x1efe,0x43c2,0x7ffe,0xc3c3,0xe3e3,0xf3f3},
  {0x03e2,0x0fde,0x3ffc,0x83c1,0xe3e3,0xf3f3},
  {0x47e2,0x03c0,0x7ffe,0xc3c3,0xf373,0xff7f},
  {0x47e2,0xffff,0xc3c3,0xf3f3,0x0180,0xbc3d},
  {0xd7e3,0xaff7,0xe7fc,0xf1f3,0xfce7,0xc1e1},
  {0x7ffe,0xffff,0x83c1,0xba5d,0xb3d9,0x83c1},
  {0x7ff0,0xc7f8,0xfbfc,0x7ff9,0xc3c3,0xf373}},
 {{0x47c2,0x43fe,0xffff,0xc3c3,0xb3f1,0xf373},
  {0x1ec2,0x43fe,0x7ffe,0xc3c3,0xe3e3,0xf3f3},
  {0x03c2,0x0ffe,0x3ffc,0x83c1,0xe3e3,0xf3f3},
  {0x47c2,0x03fe,0x7ffe,0xc3c3,0xf373,0xff7f},
  {0x7fe2,0xc7ff,0xc3c3,0xf3f3,0x0180,0xbc3d},
  {0xd7e3,0xaff3,0xe7cf,0xf1ff,0xfce7,0xc1e1},
  {0x7ffe,0xc7ff,0x83c1,0xba5d,0xb3d9,0x83c1},
  {0x7ff0,0xc7fc,0xfbf3,0x7fff,0xc3c3,0xf373}},
 {{0x7ffe,0x47e2,0xffff,0xb7ed,0xc3c3,0xff7f},
  {0x1efe,0x47e2,0x7ffe,0xb7ed,0xc3c3,0xffff},
  {0x03e2,0x0ffe,0x3ffc,0xb7ed,0xc3c3,0xffff},
  {0x47e2,0x07e0,0x7ffe,0xb7ed,0xc3c3,0xff7f},
  {0x7ffe,0xffff,0xe7e7,0xdbdb,0x0180,0xbc3d},
  {0xd7e3,0xaff7,0xfffc,0xc3c3,0xffff,0xe7e7},
  {0x7ffe,0xffff,0x83c1,0x9a59,0xa7e5,0x83c1},
  {0x7ff0,0xfff8,0xc7fc,0x7fff,0xe7e7,0xdb5b}},
 {{0x7ffe,0x63c6,0xffff,0xc3c3,0xdbdb,0xc3c3},
  {0x1ffe,0x43c2,0x7ffe,0xc3c3,0xdbdb,0xc3c3},
  {0x03e2,0x0ffe,0x3ffc,0x83c1,0xdbdb,0xc3c3},
  {0x7ffe,0x43c2,0x7ffe,0xc3c3,0xdbdb,0xc3c3},
  {0x43c2,0xffff,0xdbdb,0xdbdb,0x0180,0xbc3d},
  {0xd7e3,0xaff7,0xc3c3,0xffff,0xc3c3,0xdbdb},
  {0x7ffe,0xffff,0xbbdd,0xaa55,0xaa55,0xbbdd},
  {0x7ff0,0xc7f8,0xfffc,0xc3c3,0xdbdb,0xc343}}
};
static u8 *cell(u8 x,u8 y){
 return (u8*)(0x4000+((u16)(y&24)<<8)+(y&7)*32+x);
}
void pose(u8 p,u8 expression){
 u8 who=p?rules.villain:me->face;
 const u16 *mask=eyes[expression][who];
 u8 y=p?2:13;
 u8 *line=cell(1,y)+512;
 for(u8 i=0;i<6;i++){
  u16 bits=*mask++;
  line[0]=bits>>8;line[1]=bits;line+=256;
 }
 // Spike's pupils sit one scanline lower, below his shaved hairline.
 if(who==SPIKE){
  static const u16 pupils[]={0xffbf,0xf9b9,0xf9b9,0xdb9b,0xc383};
  u16 bits=pupils[expression];
  line=cell(1,y+1);
  line[0]=bits>>8;line[1]=bits;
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
