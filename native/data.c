// The title is the only place a whole player record can be replaced.
#include "poker.h"
#define browser byte(0x5b7f)
#define fileReady byte(0x5b7e)

// During the title the simulation buffer is idle. Keep the live record
// separate from the two payloads, even on a failed read.
typedef struct {
 u8 header[17],version;
 u16 length;
 Library player;
} Transfer;
static __at(0x5b80) Transfer data;
static const u8 header[]={3,'B','L','U','F','F',' ','D','A','T','A',182,0,0,128,0,128};
static void prepare(void){
 copy(data.header,header,sizeof(header));
 data.version=2;
 data.length=sizeof(Library);
 copy((u8*)&data.player,(const u8*)&lib,sizeof(Library));
}
// The 48K BASIC ROM is mapped throughout. Skip the ROM's BASIC error
// return (Space would otherwise jump into the BASIC interpreter).
enum { WRITE_HEADER, WRITE_BODY, READ_HEADER, READ_BODY };
static u8 transfer(u8 action) __naked {
 action;
 __asm
  push ix
  ld b,a
  and #1
  ld ix,#0x5b80
  ld de,#17
  or a
  jr Z,data_send_ready
  ld ix,#0x5b91
  ld de,#182
  ld a,#255
data_send_ready:
  di
  bit 1,b
  jr nz,data_read
  call #0x04c6
  jr data_done
data_read:
  scf
  inc d
  .db 0x08 ; exchange the alternate AF register
  dec d
  ld a,#15
  out (#0xfe),a
  call #0x0562
data_done:
  ld a,#0
  out (#0xfe),a
  adc a,#0
  pop ix
  ei
  ret
 __endasm;
}
static u8 saveTape(void){
 prepare();
 if(!transfer(WRITE_HEADER))return 0;
 for(u8 i=0;i<50;i++){vsync();if(key==' ')return 0;}
 return transfer(WRITE_BODY);
}
static u8 correctHeader(void){
 for(u8 i=0;i<sizeof(header);i++)if(data.header[i]!=header[i])return 0;
 return 1;
}
static u8 loadTape(void){
 return transfer(READ_HEADER)&&correctHeader()&&transfer(READ_BODY);
}
static void summary(u8 x,Library *p){
 Record *r=&p->record;
 put(x,136,SMALL|CYAN,p->game.mode?"RESUME":"NO GAME");
 put(x,56,WHITE,r->name);
 num(x,88,GOLD,r->played);
 num(x,120,GOLD,r->titles);
}
// Check the two sums modulo 65536, as the lifetime counters can wrap.
// Once the component counts prove rollover, ordering is no longer valid.
static u8 validTotals(const Record *r){
 u32 hands=(u32)r->folds+r->stole+r->shown;
 if((u16)hands!=r->played||(u16)(r->victories+r->stole)!=r->won)return 0;
 if(hands>65535UL)return 1;
 if(r->victories>r->shown||r->streak>r->won)return 0;
 if(r->won>r->played||r->ties>r->played-r->won||r->matches>r->played||
    r->titles>r->matches||r->expert>r->titles||r->run>r->streak||
    r->raised>r->played||r->entered>r->played||r->shown>r->played||
    r->all>r->shown||r->good>r->all||r->chopped>r->all-r->good)return 0;
 return 1;
}
static const char *replacePlayer(void){
 if(!correctHeader()||data.version!=2||data.length!=sizeof(Library)||
    !validPlayer(&data.player)||!validTotals(&data.player.record)||!validImport(&data.player))return "INVALID DATA";
 head("REPLACE DATA?");
 if(!browser)centred(10,"STOP TAPE",SMALL|GOLD);
 put(16,24,CYAN,"CURRENT");put(176,24,GREEN,"INCOMING");
 rule(5);
 summary(16,&lib);
 summary(176,&data.player);
 centred(88,"HANDS",SMALL|CYAN);
 centred(120,"MATCH WINS",SMALL|CYAN);
 centred(152,"REPLACE ALL PLAYER DATA?",WHITE);
 centred(176,"Y  REPLACE     N  CANCEL",GOLD);
 viewFlip();
 key=0;
 u8 k;
 do{k=get(REPLACE_DATA);}while(k!='Y'&&k!='N'&&k!=' ');
 if(k!='Y')return "CANCELLED";
 vsync();paying=1;
 copy((u8*)&lib,(const u8*)&data.player,sizeof(Library));
 paying=0;listen(lib.soundtrack,4);
 music=cfg.musicOn;
 return "PLAYER DATA LOADED";
}
static u8 ready(u8 save){
 head(save?"SAVE DATA":"LOAD DATA");
 put(16,40,CYAN,save?"USE A SEPARATE TAPE":"FIND YOUR DATA TAPE");
 if(save){
  put(16,64,WHITE,"START RECORDING");
 }else{
  put(16,64,SMALL|WHITE,"INSTANT LOAD? ENTER ONLY");
  put(16,80,SMALL|WHITE,"OTHERWISE START PLAYBACK FIRST");
 }
 centred(104,"ENTER  START",112);
 centred(152,"HOLD SPACE TO STOP TRANSFER",SMALL|GOLD);
 centred(176,"SPACE  CANCEL",CYAN);
 viewFlip();
 u8 k;
 do{k=get(RECORDER);}while(k!=13&&k!=' ');
 return k==13;
}
static u8 menu(const char *message){
 if(browser){fileReady=0;prepare();}
 head("PLAYER DATA");
 put(16,24,CYAN,lib.record.name);
 rule(5);
 put(16,56,WHITE,"SETTINGS AND CAREER RECORD");
 put(16,72,WHITE,"INCLUDES LEAGUE PROGRESS");
 put(16,96,SMALL|GOLD,savedGame.mode?"SAVED GAME INCLUDED":"NO GAME TO RESUME");
 rule(14);
 hotkey(15,16,'1',112);text(browser?"EXPORT":"SAVE");
 hotkey(135,16,'2',112);text(browser?"IMPORT":"LOAD");
 put(16,152,GOLD,message);
 centred(176,"SPACE  TITLE",CYAN);
 viewFlip();
 // Consume Space held to stop a ROM transfer before accepting menu input.
 key=0;
 return get(browser?DATA_FILE:DATA_TAPE);
}

void playerData(void){
 const char *message="";
 for(;;){
  u8 k=menu(message);
  message="";
  if(k==' ')return;
  if(browser){
   if(k=='1')message="DOWNLOAD REQUESTED";
   if(k=='2')message=fileReady?replacePlayer():"INVALID DATA FILE";
  }else if((k=='1'||k=='2')&&ready(k=='1')){
   music=0;wait(2);
   if(k=='1')message=saveTape()?"STOP TAPE   DATA SENT":"SAVE STOPPED";
   else message=loadTape()?replacePlayer():"LOAD FAILED";
   music=cfg.musicOn;
  }
 }
}
