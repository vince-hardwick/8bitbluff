// Bank 0, alongside Match Stats. Only the already outlined cards
// can light up. Leave the rank corners and centre pips untouched.
#include "poker.h"

#define LIT 117  // Cyan on bright yellow
#define NORMAL 126  // Gold on white
static void light(u8 rank,u8 colour){
 static const u8 large[]={1,2,3,32,35,64,67,96,99,128,129,130};
 static const u8 small[]={1,2,32,34,64,66,96,97};
 u8 mask=winningMask[hero];
 for(u8 i=0;i<7;i++,mask>>=1){
  if(!(mask&1))continue;
  u8 big=i<5;
  if(rankOf[big?board[i]:h[hero][i-5]]!=rank)continue;
  u8 *a=big?(u8*)(0x5800+6*32+2+5*i):(u8*)(0x5800+12*32+12+4*(i-5));
  const u8 *edge=big?large:small;
  for(u8 n=big?sizeof large:sizeof small;n;n--)* (a+*edge++)=colour;
 }
}
static void hold(u8 ticks){
 proc(0x606d); // Show the frame and return to bank 0.
 wait(ticks);
}
// Replace eight cells on the two rails beside YOU WIN. Keep the
// original pixels and colours so every table theme comes back intact.
static void regalia(u8 step,u8 *saved){
 static const u8 x[]={1,3,4,6,25,27,28,30};
 static const u8 tile[][8]={
  {0x10,0x10,0x38,0xfe,0x38,0x10,0x10,0},
  {0,0,0x10,0x38,0x10,0,0,0},
  {0x01,0x83,0xc7,0x6f,0x7b,0x3f,0,0x3f},
  {0x80,0xc1,0xe3,0xf6,0xde,0xfc,0,0xfc}
 };
 for(u8 i=0;i<8;i++){
  u8 col=x[i],part=i&3;
  u8 *attr=(u8*)(0x5800+20*32+col);
  u8 *pixel=(u8*)(0x5080+col); // Spectrum scanline 160
  u8 crown=part==1||part==2;
  const u8 *art=tile[crown?part+1:(i^step)&1];
  if(step==4)*saved=*attr;
  *attr=step==NOT?*saved:crown?GOLD:WHITE;
  saved++;
  for(u8 y=0;y<8;y++,pixel+=256){
   if(step==4)*saved=*pixel;
   *pixel=step==NOT?*saved:art[y];
   saved++;
  }
 }
}
void celebrate(void){
 if(kind[hero]==7){
  for(u8 i=0;i<2;i++){
   light(fiveRanks[hero][0],LIT);blip(QUADS);hold(13);
   light(fiveRanks[hero][0],NORMAL);hold(5);
  }
 }else{
  u8 saved[8*9];
  u8 royal=kind[hero]==9;
  // Comparison order puts the ace last in a five-high straight.
  for(u8 i=5;i--;){
   if(royal)regalia(i,saved);
   light(fiveRanks[hero][i],LIT);
   blip((royal?ROYAL_CHIME:STRAIGHT_CHIME)+4-i);
   hold(royal?10:6);
   light(fiveRanks[hero][i],NORMAL);
  }
  if(royal)regalia(NOT,saved);
 }
}
