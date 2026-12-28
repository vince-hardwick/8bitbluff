// Bank 3 shares the cabinet's fonts and screen flip.
#include "poker.h"

void tracks(void){
 static const char *const names[]={
  "AUTO","ORIGINAL RAGS","THE CUT CARD RAG","DOUBLE OR NOTHING",
  "VELVET TABLE","RIVER SWING","AFTER HOURS","FINAL TABLE"
 };
 static const char *const times[]={"GAME","3:27","1:09","1:01","1:17","1:07","1:27","0:56"};
 static const u8 note[]={GREEN,0x0f,0x09,0x09,0x09,0x3b,0x7b,0x78,0x30};
 u8 pick=lib.soundtrack;
 for(;;){
  head("TRACKS");
  centred(10,music?"CHOOSE TO LISTEN":"MUSIC OFF   Q IN SETUP",SMALL|CYAN);
  for(u8 i=0;i<8;i++){
   hotkey(40,3+i*2,'1'+i,pick==i?96:112);
   ink=pick==i?GREEN:WHITE;text(names[i]);
   put(192,24+i*16,pick==i?GREEN:CYAN,times[i]);
  }
  if(music){at(3,3+pick*2);sprite((u16)note,1,1);}
  rule(19);
  centred(162,pick==0?"FOLLOWS THE GAME":pick==1?"THREE TRACKS":"REPEAT ONE TRACK",GOLD);
  put(10,177,96," ENTER  SAVE ");right(246,177,WHITE,"SPACE  CANCEL");
  collectionFlip();
  u8 k=get(TRACKS);
  if(k==' '){listen(lib.soundtrack,3);return;}
  if(k==13){lib.soundtrack=pick;return;}
  if(k>='1'&&k<='8'){
   pick=k-'1';
   listen(pick,3);
  }
 }
}
