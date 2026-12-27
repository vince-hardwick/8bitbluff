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
static const char *const titles[]={
 "CHAMPIONSHIP","EXPERT CUP","CHIP AND A CHAIR","SUDDEN DEATH",
 "THE COMEBACK","FLYING BLIND","HIGH ROLLER","CLEAN SWEEP"
};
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
static const u8 order[]={REX,RUBY,DUKE,ACE};
static const u8 difficulty[]={0,1,2,2};
typedef struct {u16 you,opp;u8 sb,period,face,skill;} Match;
static const Match presets[]={
 {2000,2000,10,10,0,0},{2000,2000,10,10,0,2},
 {100,3900,10,10,REX,1},{1000,1000,10,1,RUBY,1},
 {800,3200,10,10,DUKE,2},{2000,2000,10,10,ACE,2},
 {9999,9999,25,20,RUBY,2},{500,500,25,4,0,1}
};
void configureEvent(u8 id,u8 round){
 const Match *p=&presets[id-1];
 eventCfg.st[0]=p->you;eventCfg.st[1]=p->opp;
 eventCfg.sb=p->sb;eventCfg.bb=p->sb*2;
 eventCfg.period=p->period;
 eventCfg.level=id==CHAMPIONSHIP?difficulty[round]:p->skill;
 eventCfg.villain=tour(id)?order[round]:p->face;
 // The two Expert rounds have different blind clocks.
 if(id==CHAMPIONSHIP&&round==3)eventCfg.period=5;
}
void eventSeat(void){
 if(tour(eventId)){
  put(40,19,SMALL|GOLD,"RD ");number(roundIndex+1);text("/4");
 }else put(40,19,SMALL|GOLD,"EVENT");
}
static void trophy(void){
 at(14,2);sprite(0xe290,4,3);
}
static void primary(const char *action,const char *back){
 rule(20);
 put(12,176,96,action);right(244,176,WHITE,back);
}
static void menu(void){
 head("GAME MODES");
 put(16,14,CYAN,lib.tab[choice.player].name);
 right(239,15,SMALL|GOLD,"EVENT WINS");
 rule(3);
 for(u8 i=0;i<8;i++){
  u8 y=4+2*i;
  u16 won=lib.awards[choice.player][i];
  hotkey(16,y,'1'+i,i<2?112:104);
  ink=won?GOLD:WHITE;text(titles[i]);
  if(won){
   if(i==EXPERT_CUP-1)put(128,y*8+1,SMALL|GOLD,"UNDEFEATED");
   num(204,y*8,GREEN,won);
  }
  else put(204,y*8,7,"-");
 }
 rule(19);
 centred(162,"1-8 EVENTS    9 LEAGUE",SMALL|CYAN);
 centred(177,"SPACE   GAME SETUP",WHITE);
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
 centred(15,titles[id-1],GOLD);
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
 for(;;){
  menu();swap();
  u8 k=get(EVENTS);
  if(k==' ')return 0;
  if(k=='9'){if(leagueMenu())return 1;continue;}
  if(k<'1'||k>'8')continue;
  u8 id=k-'0';
  configureEvent(id,0);
  showEvent(id,0);
  primary(" ENTER  START ","SPACE  BACK");swap();
  do{k=get(EVENT_PREVIEW);}while(k!=' '&&k!=13);
  if(k==' ')continue;
  if(playing&&!finished){
   clearPrompt();centred(171,"LEAVE MATCH?  Y/N",GOLD);swap();
   if(get(CONFIRM)!='Y')continue;
  }
  copy((u8*)&cfg,(u8*)&choice,sizeof(Config));
  music=cfg.musicOn;
  playing=finished=roundIndex=0;eventId=id;
  return 1;
 }
}
static void leaveEvent(void){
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
  showEvent(id,roundIndex);
  primary(" ENTER  NEXT ROUND ","X  QUIT");swap();
  for(;;){
   u8 k=get(EVENT_NEXT);
   if(k==13||k==' ')break;
   if(k!='X')continue;
   clearPrompt();centred(171,"END RUN?  Y/N",GOLD);swap();
   if(get(CONFIRM)=='Y'){leaveEvent();return;}
   showEvent(id,roundIndex);primary(" ENTER  NEXT ROUND ","X  QUIT");swap();
  }
 }else{
  u8 k;
  results:
  head("RESULTS");
  if(!winner)trophy();else portrait(eventCfg.villain,14,1);
  centred(48,titles[id-1],GOLD);
  centred(64,winner?"MATCH LOST":id==EXPERT_CUP?"UNDEFEATED EXPERT":
   tour(id)?"CHAMPION":"CHALLENGE COMPLETE",winner?PINK:GREEN);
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
  put(106,145,SMALL|GOLD,"EVENT WINS ");number(lib.awards[cfg.player][id-1]);
  primary(winner?" ENTER  RETRY ":" ENTER  REPLAY ","SPACE  MODES");
  centred(177,"G GRAPH",SMALL|CYAN);swap();
  do{k=get(EVENT_END);}while(k!=13&&k!=' '&&k!='G');
  if(k=='G'){showStats();goto results;}
  if(k==' '){leaveEvent();return;}
  roundIndex=0;configureEvent(id,0);
 }
 playing=finished=0;
}
