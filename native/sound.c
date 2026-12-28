// Fixed RAM. Each pair gives the AY period and volume for one 50 Hz
// frame. A zero period ends the effect and frees C for the next chord.
#include "poker.h"

static const u8 deal[][7]={
 {106,9,155,8,232,5,0},
 {94,9,144,8,216,5,0}
};
static const u8 click[]={170,5,171,4,172,3,173,2,174,1,0};
static const u8 chips[][15]={
 {178,9,186,6,201,3,148,8,157,5,174,3,194,1,0},
 {165,9,179,5,137,8,149,6,161,4,183,2,205,1,0}
};
static const u8 win[]={150,7,150,6,150,5,151,4,151,4,152,3,152,2,153,2,154,1,155,1,0};
static const u8 loss[]={241,8,242,7,243,6,244,5,245,4,246,3,247,2,248,1,0};
static const u8 riffle[][13]={
 {184,9,82,6,166,10,71,7,148,9,93,6,0},
 {170,9,73,7,151,10,91,6,134,9,89,5,0}
};

// Each highlight strikes a fresh chime. The royal notes ring longer.
#define CHIME(p) p,13,p,12,p,11,p,10,p,9,p,7
#define RING(p) CHIME(p),p,6,p,5,p,4,p,3
static const u8 quads[]={CHIME(168),CHIME(84),0};
static const u8 match[]={CHIME(141),CHIME(112),RING(84),0};
static const u8 trophy[]={
 RING(168),CHIME(112),CHIME(84),RING(94),CHIME(112),CHIME(75),
 RING(84),RING(56),56,3,56,2,56,1,0
};
static const u8 straight[][13]={
 {CHIME(189),0},{CHIME(168),0},{CHIME(141),0},{CHIME(126),0},{CHIME(94),0}
};
static const u8 royal[][21]={
 {RING(168),0},{RING(126),0},{RING(100),0},{RING(84),0},{RING(63),0}
};

void blip(u8 type){
 static const u8 *const cues[]={
  [CLICK]=click,[WIN]=win,[LOSE]=loss,[QUADS]=quads,
  [MATCH_FANFARE]=match,[TROPHY_FANFARE]=trophy
 };
 static u8 shuffle,card,chip;
 if(!cfg.sfx)return;
 const u8 *cue;
 switch(type){
  case SHUFFLE:cue=riffle[shuffle^=1];break;
  case DEAL:cue=deal[card^=1];break;
  case POT:cue=chips[chip^=1];break;
  default:
   if(type>=ROYAL_CHIME)cue=royal[type-ROYAL_CHIME];
   else if(type>=STRAIGHT_CHIME)cue=straight[type-STRAIGHT_CHIME];
   else cue=cues[type];
 }
 // Publish both bytes to the interrupt in one Z80 store.
 word(0x5b36)=(u16)cue;
}
