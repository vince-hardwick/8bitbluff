// Bank 3 shares the cabinet's fonts and screen flip.
#include "poker.h"
#include "../build/trophy.h"

static void glint(u8 x){
 static const u8 star[]={WHITE,0,0x10,0x10,0x38,0xfe,0x38,0x10,0x10};
 if(x>12){
  at(x-1,4);ink=BLACK;paint(156);
  byte(0x5800+5*32+x-1)=GOLD;
 }
 at(x,4);sprite((u16)star,1,1);
 byte(0x5800+5*32+x)=WHITE;
}

// A fixed scatter keeps the animation independent of the next shuffle.
// Each column wraps inside the space between the two captions.
static void confetti(u8 step){
 static const u8 scraps[][9]={
  {PINK,0,0,6,12,24,0,0,0},{CYAN,0,0,0,0x60,0x30,0x18,0,0},
  {GREEN,0,0,0x30,0x30,0,0,0,0},{GOLD,0,6,6,6,0,0,0,0},
  {RED,0,0,0,0,0x78,0x78,0,0},{WHITE,0,0,0,8,28,8,0,0}
 };
 static const u8 x[]={1,2,3,4,5,6,7,8,24,25,26,27,28,29,30,31,2,6,25,29};
 static const u8 y[]={3,9,0,6,11,4,8,1,5,10,2,7,12,4,0,9,2,12,3,11};
 for(u8 i=0;i<sizeof x;i++){
  u8 row=4+(y[i]+step)%14;
  if(step){
   at(x[i],row==4?17:row-1);ink=BLACK;paint(156);
  }
  at(x[i],row);sprite((u16)scraps[(step/2+i)%6],1,1);
 }
}

void trophyScreen(u8 id,u8 shared){
 head("VICTORY");
 centred(18,id==LEAGUE?"LEAGUE":eventNames[id-1],CYAN);
 at(10,5);sprite((u16)cup,12,12);
 centred(152,shared?"SHARED TITLE":id==EXPERT_CUP?"UNDEFEATED EXPERT":
   id==LEAGUE||tour(id)?"CHAMPION":"CHALLENGE COMPLETE",GOLD);
 centred(168,me->name,WHITE);
 for(u8 step=0;step<16;step++){
  if(!(step&1))glint(12+step/2);
  at(9,8);sprite((u16)side0[step%6],2,7);
  at(21,8);sprite((u16)side1[(step+2)%6],2,7);
  confetti(step);
  collectionFlip();
  wait(1);
 }
}
