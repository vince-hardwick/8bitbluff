// Bank 0, above the shared drawing resources.
#include "poker.h"

// Validate the next deal before any menu uses its opponent or event.
static u16 raisedBlind(u16 start,u16 steps){
 while(steps--&&start<20000)start=min(20000,start*2);
 return start;
}
u8 validGame(const Library *p){
 const SavedGame *g=&p->game;
 if(!g->mode){
  for(u8 i=1;i<sizeof(SavedGame);i++)if(((const u8*)g)[i])return 0;
  return 1;
 }
 const Totals *t=&g->totals;
 u16 total=g->st[0]+g->st[1],hands=t->hands;
 if(g->mode>LEAGUE+1||!g->sb||g->sb>=g->bb||g->bb>min(g->st[0],g->st[1])||
    g->st[0]>9999||g->st[1]>9999||g->period>999||g->level>2||g->villain>=8||
    !g->chips||g->chips>=total||g->dealer>1||g->expert>1||g->rival>1||g->low>1||
    (g->expert&&g->level!=2)||!g->small||g->big<g->small||g->big>20000)return 0;
 if((u32)t->won[0]+t->won[1]+t->won[2]!=hands||t->shown>hands||t->won[2]>t->shown||
    t->big>total||(!hands&&(t->big||g->low||g->chips!=g->st[0])))return 0;
 if(hands!=65535){
  u16 steps=g->period?hands/g->period:0;
  if(g->number!=hands+1||g->dealer!=(hands&1)||
     raisedBlind(g->sb,steps)!=g->small||raisedBlind(g->bb,steps)!=g->big)return 0;
 }
 u8 id=g->mode-1,r=g->round;
 if(!id)return !r;
 Config expected;
 if(id==LEAGUE){
  const Season *s=&p->league;
  if(!s->skill||r!=s->played||r>=9||r==4)return 0;
  // YOU occupies seat 8. The opposite seat is twice the round modulo 9.
  expected.villain=((2*r)%9+s->offset)&7;
  expected.level=s->skill-1;
  expected.st[0]=expected.st[1]=2000;
  expected.sb=expected.period=10;expected.bb=20;
 }else{
  if(r>(tour(id)?3:0))return 0;
  eventRules(&expected,id,r);
 }
 for(u8 j=0;j<RULE_BYTES;j++)if(((const u8*)&expected)[j]!=((const u8*)&g->sb)[j])return 0;
 return g->villain==expected.villain&&g->rival&&g->expert==(g->level==2);
}
void initialize(void){
 u8 i;
 if(lib.sig!=0x33ab||lib.end!=0xa136){
  zero((u8*)&lib,sizeof(lib));
  cfg.st[0]=cfg.st[1]=2000;
  cfg.sb=10;cfg.bb=20;cfg.period=10;
  cfg.guide=cfg.sfx=cfg.level=1;
  cfg.suit[1]=cfg.suit[3]=2;
  copy(lib.record.name,"PLAYER",7);
  lib.record.face=1;
  lib.end=0xa136;lib.sig=0x33ab;
 }
 // An interrupted edit may contain inconsistent blinds. Repair only
 // the affected settings, so completed hand records always survive.
 if(cfg.sb<1||cfg.sb>=cfg.bb||cfg.bb>min(cfg.st[0],cfg.st[1])||cfg.st[0]>9999||cfg.st[1]>9999){
  cfg.sb=10;cfg.bb=20;cfg.st[0]=cfg.st[1]=2000;
 }
 cfg.villain%=CAST_SIZE;cfg.level%=3;
 if(lib.felt>=FELTS)lib.felt=CLASSIC;
 if(lib.soundtrack>7)lib.soundtrack=0;
 lib.seconds=limits[timeIndex()];
 lib.record.face%=CAST_SIZE;
 if(!validGame(&lib))zero((u8*)&savedGame,sizeof(SavedGame));
 me=&lib.record;
 for(i=0;i<52;i++){
  rankOf[i]=i%13;suitOf[i]=i/13;
  u8 *slot=(u8*)0xbb00+4*i;
  // Four rank masks in BBD0..BBD7 follow the 52 four-byte slots.
  slot[0]=0xd0+2*suitOf[i];
  word(slot+1)=bits[rankOf[i]];
 }
 seed=0x7fced531UL;
 playing=finished=eventId=roundIndex=0;
}

static const u8 order[]=TOUR_OPPONENTS;
static const u8 difficulty[]=CHAMPIONSHIP_LEVELS;
typedef struct {u16 you,opp;u8 sb,period,face,skill;} Match;
static const Match presets[]={
 {2000,2000,10,10,0,0},{2000,2000,10,10,0,2},
 {100,3900,10,10,REX,1},{1000,1000,10,1,RUBY,1},
 {800,3200,10,10,DUKE,2},{2000,2000,10,10,ACE,2},
 {9999,9999,25,20,RUBY,2},{500,500,25,4,0,1}
};
void eventRules(Config *c,u8 id,u8 round){
 const Match *p=&presets[id-1];
 c->st[0]=p->you;c->st[1]=p->opp;
 c->sb=p->sb;c->bb=p->sb*2;
 c->period=p->period;
 c->level=id==CHAMPIONSHIP?difficulty[round]:p->skill;
 c->villain=tour(id)?order[round]:p->face;
 // The two Expert rounds have different blind clocks.
 if(id==CHAMPIONSHIP&&round==3)c->period=5;
}

static void openingGame(const Config *c,u8 round){
 SavedGame *g=&savedGame;
 zero((u8*)g,sizeof(SavedGame));
 g->mode=eventId+1;g->round=round;
 copy((u8*)&g->sb,(const u8*)c,RULE_BYTES);
 g->villain=c->villain;
 g->chips=c->st[0];
 g->small=c->sb;g->big=c->bb;g->number=1;
 g->expert=c->level==2;g->rival=1;
}
void saveOpening(void){openingGame(&rules,roundIndex);}
u8 resumeMenu(void){
 const SavedGame *g=&savedGame;
 u8 id=g->mode-1;
 head("SAVED GAME");
 put(24,16,GOLD,id==LEAGUE?"LEAGUE":id?eventNames[id-1]:"FREE PLAY");
 if(id){put(176,16,WHITE,"ROUND ");number(g->round+1);}
 rule(4);
 put(24,48,PINK,faces[g->villain]);put(152,48,WHITE,levels[g->level]);
 put(24,72,CYAN,"YOU");put(152,72,PINK,"CPU");
 num(24,88,WHITE,g->chips);num(152,88,WHITE,g->st[0]+g->st[1]-g->chips);
 put(24,104,CYAN,"BLINDS");put(152,104,CYAN,"NEXT HAND");
 num(24,120,WHITE,g->small);glyph('/');number(g->big);num(152,120,WHITE,g->number);
 rule(17);
 centred(152," ENTER  CONTINUE ",96);
 put(16,176,GOLD,"N  NEW MATCH");right(240,176,WHITE,"SPACE  TITLE");
 proc(0x606d);
 u8 k;
 do{k=get(SAVED_GAME);}while(k!=' '&&k!=13&&k!='N');
 return k;
}

void savePayout(void){
 SavedGame *g=&savedGame;
 if(finished){
  if(!winner&&tour(eventId)&&roundIndex<3){
   Config next;
   eventRules(&next,eventId,roundIndex+1);
   openingGame(&next,roundIndex+1);
  }else zero((u8*)g,sizeof(SavedGame));
  return;
 }
 g->chips=stack[0];
 g->number=hand+1;
 g->dealer=!btn;
 if(g->period&&hand%g->period==0){
  g->small=raisedBlind(small,1);g->big=raisedBlind(blind,1);
 }
 g->low=lowStack;
 copy((u8*)&g->totals,(const u8*)&stats.counts,sizeof(Totals));
}

void restoreGame(void){
 const SavedGame *g=&savedGame;
 eventId=g->mode-1;roundIndex=g->round;
 Config *c=&rules;
 copy((u8*)c,(const u8*)&g->sb,RULE_BYTES);
 c->villain=g->villain;
 playing=1;finished=0;
 sameRival=g->rival;lowStack=g->low;expert=g->expert;
 stats.start=stack[0]=g->chips;
 stats.total=g->st[0]+g->st[1];
 stack[1]=stats.total-g->chips;
 copy((u8*)&stats.counts,(const u8*)&g->totals,sizeof(Totals));
 stats.base=stats.counts.hands;
}
