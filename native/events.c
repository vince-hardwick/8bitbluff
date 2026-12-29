// The modes, progress board and medals are native screens in bank 6.
// Event settings never replace the saved free-play configuration.
#include "poker.h"
const char *const styles[]={"TIGHT-AGG","BALANCED","LOOSE-AGG","DECEPTIVE",
 "CALLER","MANIAC","ANALYTICAL","ADAPTIVE"};
static const char *const traits[]={
 "PICKS STRONG HANDS. BETS BIG.",
 "MIXES BLUFFS WITH VALUE BETS.",
 "STEALS BLINDS. APPLIES PRESSURE.",
 "SLOW PLAYS. SETS CHECK-RAISE TRAPS.",
 "CALLS LIGHT. RARELY BLUFFS.",
 "BLUFFS BIG. RE-RAISES OFTEN.",
 "WEIGHS POT ODDS. BETS FOR VALUE.",
 "READS YOUR BETS. ADAPTS TO YOU."
};
extern const char *const finishes[];
void setupHint(void){
 label(16,10,'0',"TABLE");
 put(69,81,SMALL|CYAN,finishes[lib.felt]);
 put(8,185,SMALL|CYAN,"G MODES   T TITLE");
 right(244,185,SMALL|7,traits[choice.villain]);
}
// A preview never writes the selected style to the saved record until Enter.
void tableOptions(void){
 u8 t=lib.felt;
 for(;;){
  previewTable(t);
  for(u8 i=0;i<FELTS;i++){
   hotkey(i<3?8+88*i:8+88*(i-3),i<3?17:19,'1'+i,i==t?96:112);
   ink=i==t?GREEN:WHITE;text(finishes[i]);
  }
  put(10,169,96," ENTER  APPLY ");right(246,169,WHITE,"SPACE  CANCEL");
  swap();
  u8 k=get(TABLE_STYLE);blip(CLICK);
  if(k==' ')return;
  if(k==13){lib.felt=t;return;}
  if(k>='1'&&k<='5')t=k-'1';
 }
}
static const char *const goals[]={
 "FOUR WINS FROM ROOKIE TO EXPERT",
 "BEAT THE ORIGINAL FOUR ON EXPERT",
 "FIGHT BACK FROM JUST FIVE BIG BLINDS",
 "BLINDS DOUBLE AFTER EVERY HAND",
 "BEAT EXPERT FROM A 4 TO 1 DEFICIT",
 "BEAT EXPERT WITH ODDS LOCKED OFF",
 "WIN A DEEP STACK DUEL ON EXPERT",
 "FOUR SHORT MATCHES. FOUR WINS IN A ROW"
};
static const u8 order[]=TOUR_OPPONENTS;
static const u8 difficulty[]=CHAMPIONSHIP_LEVELS;
void eventSeat(void){
 if(tour(eventId)){
  put(40,19,SMALL|GOLD,"RD ");number(roundIndex+1);text("/4");
 }else put(40,19,SMALL|GOLD,"EVENT");
}
static void trophy(void){
 at(14,2);sprite(0xe2b8,4,3);
}
static void primary(const char *action,const char *back){
 rule(20);
 put(12,176,96,action);right(244,176,WHITE,back);
}
static void menu(void){
 head("GAME MODES");
 put(16,14,CYAN,lib.record.name);
 right(239,15,SMALL|GOLD,"EVENT WINS");
 rule(3);
 for(u8 i=0;i<8;i++){
  u8 y=4+2*i;
  u16 won=lib.awards[i];
  hotkey(16,y,'1'+i,i<2?112:104);
  ink=won?GOLD:WHITE;text(eventNames[i]);
  if(won){
   if(i==EXPERT_CUP-1)put(128,y*8+1,SMALL|GOLD,"UNDEFEATED");
   num(204,y*8,GREEN,won);
  }
  else put(204,y*8,7,"-");
 }
 rule(19);
 centred(162,"1-8 EVENTS    9 LEAGUE",SMALL|CYAN);
 centred(177,"SPACE  SETUP      Z  TITLE",WHITE);
}
static void rivals(u8 id,u8 current){
 for(u8 i=0;i<4;i++){
  u8 face=order[i],x=2+8*i;
  portrait(face,x,6);
  if(i<current)reaction(face,0,x+1,7);
  put(8*x,83,i<current?GREEN:i==current?GOLD:WHITE,faces[face]);
  put(8*x,96,SMALL|7,i<current?"WON":levels[id==CHAMPIONSHIP?difficulty[i]:eventCfg.level]);
 }
}
static void showEvent(u8 id,u8 round){
 head("EVENT");
 centred(15,eventNames[id-1],GOLD);
 centred(29,goals[id-1],SMALL|CYAN);
 rule(5);
 if(tour(id))rivals(id,round);
 else{
  portrait(eventCfg.villain,3,7);
  put(72,56,PINK,faces[eventCfg.villain]);
  put(136,56,WHITE,levels[eventCfg.level]);
  put(72,72,GOLD,styles[eventCfg.villain]);
  put(72,89,SMALL|7,traits[eventCfg.villain]);
 }
 rule(13);
 if(tour(id)){
  put(16,114,GOLD,"ROUND ");number(round+1);text("/4");
  put(130,115,SMALL|WHITE,"ONE LOSS ENDS RUN");
 }else centred(115,"WIN ALL THE CHIPS",SMALL|WHITE);
 put(16,130,CYAN,"YOU ");number(eventCfg.st[0]);
 put(130,130,PINK,"CPU ");number(eventCfg.st[1]);
 put(16,147,SMALL|7,"BLINDS ");number(eventCfg.sb);glyph('/');number(eventCfg.bb);
 put(130,147,SMALL|7,"DOUBLE EVERY ");number(eventCfg.period);
 text(eventCfg.period==1?" HAND":" HANDS");
}
u8 eventMenu(void){
 if(!playing)soundtrack(LOUNGE);
 for(;;){
  menu();swap();
  u8 k=get(EVENTS);
  if(k=='Z'&&confirmTitle())return 1;
  if(k==' ')return 0;
  if(k=='9'){if(leagueMenu(0))return 1;continue;}
  if(k<'1'||k>'8')continue;
  u8 id=k-'0';
  configureEvent(id,0);
  showEvent(id,0);
  primary(" ENTER  START ","SPACE  BACK");swap();
  do{k=get(EVENT_PREVIEW);}while(k!=' '&&k!=13);
  if(k==' ')continue;
  if(!replaceGame())continue;
  copy((u8*)&cfg,(u8*)&choice,sizeof(Config));
  music=cfg.musicOn;
  playing=finished=roundIndex=0;eventId=id;
  return 1;
 }
}
static void leaveEvent(void){
 discardGame();
 playing=finished=eventId=roundIndex=0;
 copy((u8*)&choice,(u8*)&cfg,sizeof(Config));
 if(!eventMenu())settings();
}
void pauseEvent(void){
 for(;;){
  showEvent(eventId,roundIndex);
  primary(" SPACE  RESUME ","X  QUIT EVENT");
  centred(176,"T TITLE",CYAN);swap();
  u8 k=get(EVENT_PAUSE);
  if(k=='T'&&confirmTitle())return;
  if(k==' '||k==13)return;
  if(k=='X'){
   clearPrompt();centred(171,"QUIT EVENT?  Y/N",GOLD);swap();
   if(get(CONFIRM)=='Y'){leaveEvent();return;}
  }
 }
}
void eventResult(void){
 u8 id=eventId;
 if(!winner&&tour(id)&&roundIndex<3){
  roundIndex++;
  configureEvent(id,roundIndex);
  for(;;){
   showEvent(id,roundIndex);
   primary(" ENTER  NEXT ROUND ","X  QUIT");centred(176,"T TITLE",CYAN);swap();
   u8 k;
   do{k=get(EVENT_NEXT);}while(k!=13&&k!=' '&&k!='X'&&k!='T');
   if(k=='T'){
    if(confirmTitle())return;
   }else if(k=='X'){
    clearPrompt();centred(171,"END RUN?  Y/N",GOLD);swap();
    if(get(CONFIRM)=='Y'){leaveEvent();return;}
   }else break;
  }
 }else{
  u8 k;
  if(!winner)presentTrophy(id,0);
  results:
  head("RESULTS");
  if(!winner)trophy();else portrait(eventCfg.villain,14,1);
  centred(48,eventNames[id-1],GOLD);
  centred(64,winner?"MATCH LOST":eventVictory(id),winner?PINK:GREEN);
  if(tour(id)){
   for(u8 i=0;i<4;i++){
    u8 x=2+8*i,won=i<roundIndex||(!winner&&i==roundIndex);
    portrait(order[i],x,11);
    put(x*8,126,won?GREEN:i==roundIndex?PINK:7,won?"WON":i==roundIndex?"LOST":"-");
   }
  }else{
   centred(90,faces[eventCfg.villain],PINK);
   centred(109,winner?"WON THE MATCH":"DEFEATED",WHITE);
  }
  put(56,145,SMALL|CYAN,me->name);
  put(106,145,SMALL|GOLD,"EVENT WINS ");number(lib.awards[id-1]);
  primary(winner?" ENTER  RETRY ":" ENTER  REPLAY ","SPACE  MODES");
  at(11,22);sprite(0xd596,9,1);swap(); // G GRAPH   Z TITLE
  endPresentation();
  do{k=get(EVENT_END);}while(k!=13&&k!=' '&&k!='G'&&k!='Z');
  if(k=='Z'){if(confirmTitle())return;goto results;}
  if(k=='G'){showStats();goto results;}
  if(k==' '){leaveEvent();return;}
  roundIndex=0;configureEvent(id,0);
 }
 playing=finished=0;
}
