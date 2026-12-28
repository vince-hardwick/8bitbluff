// Bank 4 shares the same text renderer as Records, Help and Outs.
#include "poker.h"

#define YOU 8
typedef struct {u8 a,b;} Fixture;
typedef struct {u8 played,wins,direct;} Standing;
// Help and deal samples are idle between matches. Rebuild the draw
// from the seat rotation each time we enter this screen.
typedef struct {
 Season season;
 Fixture matches[36];
 u8 bye[9];
 Standing table[9];
 u8 order[9];
} Draw;
static __at(0x5b80) Draw draw;
typedef char DrawMustFit[sizeof(Draw)<=PAYOUT_RECORD-0x5b80?1:-1];
#define season draw.season

static const char *name(u8 id){return id==YOU?"YOU":faces[id];}
static u8 seat(u8 position){
 if(position>=9)position-=9;
 return position==YOU?YOU:(position+season.offset)&7;
}
static void schedule(void){
 // Opposite distances from the resting seat pair off. Moving the
 // centre once around the circle gives each pair exactly one meeting.
 Fixture *f=draw.matches;
 for(u8 r=0;r<9;r++){
  u8 centre=(r+4)%9;
  draw.bye[r]=seat(centre);
  for(u8 i=1;i<=4;i++,f++){
   f->a=seat(centre+i);
   f->b=seat(centre+9-i);
  }
 }
}
// One bit per fixture. Only completed rounds have winners.
static u8 victor(u8 i){
 Fixture *f=draw.matches+i;
 return (season.results[i>>3]&(1<<(i&7)))?f->b:f->a;
}
static u8 loadSeason(u8 player){
 copy((u8*)&season,(u8*)&lib.league[player],sizeof(Season));
 return season.skill&&season.skill<=3&&season.played<=9&&season.offset<=7;
}
// Recover only human victories from completed rounds of a retained season.
u8 defeatedLeagueRivals(u8 player){
 if(!loadSeason(player)||!season.played)return 0;
 schedule();
 u8 wins=0;
 for(u8 i=0;i<4*season.played;i++){
  if(victor(i)!=YOU)continue;
  Fixture *f=draw.matches+i;
  wins|=1<<(f->a==YOU?f->b:f->a);
 }
 return wins;
}
// Deal nine distinct cards. The two hands share five board cards.
// Never shuffle the match deck or enter the learning and records paths.
static u8 simulate(void){
 u8 a=0,b=0,cards[9];
 do{
  for(u8 i=0;i<9;i++){
   u8 j;
   do{
    cards[i]=uniform(52);
    for(j=0;j<i&&cards[i]!=cards[j];j++);
   }while(j<i);
  }
  copy(temp,cards,7);
  u16 leftScore=outScore(7);
  temp[0]=cards[7];temp[1]=cards[8];
  u16 rightScore=outScore(7);
  if(leftScore<rightScore)a++;
  if(rightScore<leftScore)b++;
 }while(a<2&&b<2);
 return b==2;
}
static u8 rankingKey(u8 id){
 // Even eight head-to-head wins cannot outweigh one extra match win.
 return 9*draw.table[id].wins+draw.table[id].direct;
}
static void standings(void){
 u8 end=4*season.played;
 for(u8 i=0;i<9;i++){
  Standing *p=draw.table+i;
  p->played=p->wins=p->direct=0;
 }
 for(u8 i=0;i<end;i++){
  draw.table[draw.matches[i].a].played++;
  draw.table[draw.matches[i].b].played++;
  draw.table[victor(i)].wins++;
 }
 // Count only meetings within each group level on points.
 for(u8 i=0;i<end;i++){
  Fixture *f=draw.matches+i;
  if(draw.table[f->a].wins==draw.table[f->b].wins)draw.table[victor(i)].direct++;
 }
 for(u8 i=0;i<9;i++){
  u8 j=i;
  while(j&&rankingKey(i)>rankingKey(draw.order[j-1])){
   draw.order[j]=draw.order[j-1];j--;
  }
  draw.order[j]=i;
 }
}
static u8 playerTitle(void){
 return season.played==9&&rankingKey(YOU)==rankingKey(draw.order[0]);
}
static u8 sharedTitle(void){
 return rankingKey(draw.order[0])==rankingKey(draw.order[1]);
}
static void saveSeason(u8 player){
 // Publish a whole season from scratch RAM at a frame boundary.
 vsync();
 copy((u8*)&lib.league[player],(u8*)&season,sizeof(Season));
}
static void complete(u8 player){
 u8 i=4*season.played;
 for(u8 j=0;j<4;j++,i++){
  Fixture *f=draw.matches+i;
  u8 second=f->a==YOU?winner:f->b==YOU?!winner:simulate();
  if(second)season.results[i>>3]|=1<<(i&7);
 }
 season.played++;
 standings();
 if(playerTitle()&&season.titles<65535)season.titles++;
 saveSeason(player);
}
void leagueResult(void){
 copy((u8*)&season,(u8*)&lib.league[cfg.player],sizeof(Season));
 schedule();
 complete(cfg.player);
}
static void fixtures(u8 r){
 for(;;){
  head("FIXTURES");
  put(16,16,GOLD,"ROUND ");number(r+1);text("/9");
  right(240,16,CYAN,lib.tab[choice.player].name);
  put(16,33,SMALL|7,"PLAYER");put(96,33,SMALL|7,"RIVAL");put(176,33,SMALL|7,"WINNER");
  for(u8 i=0;i<4;i++){
   Fixture *f=draw.matches+4*r+i;
   u8 y=48+24*i;
   put(16,y,f->a==YOU?CYAN:WHITE,name(f->a));
   put(72,y,7,"V");
   put(96,y,f->b==YOU?CYAN:WHITE,name(f->b));
   if(r<season.played)put(176,y,GREEN,name(victor(4*r+i)));
   else put(176,y,7,"-");
  }
  put(16,144,GOLD,"BYE");put(96,144,CYAN,name(draw.bye[r]));
  rule(20);
  put(16,176,WHITE,"1 PREV   2 NEXT");right(240,176,CYAN,"SPACE TABLE");
  viewFlip();
  u8 k=get(LEAGUE_FIXTURES);
  if(k==' ')return;
  if(k=='1')r=r?r-1:8;
  if(k=='2')r=r==8?0:r+1;
 }
}
static void newSeason(void){
 proc(0x605b);
 season.offset=uniform(8);
 season.skill=choice.level+1;
 season.played=0;
 for(u8 i=0;i<5;i++)season.results[i]=0;
 saveSeason(choice.player);
}
static u8 start(void){
 head("LEAGUE");
 put(16,16,CYAN,lib.tab[choice.player].name);
 right(240,16,GOLD,levels[choice.level]);
 rule(4);
 centred(48,"9 PLAYERS   9 ROUNDS",WHITE);
 centred(64,"PLAY EACH RIVAL ONCE",CYAN);
 centred(80,"WIN 3 PTS    LOSS 0",WHITE);
 centred(96,"TIES BY HEAD TO HEAD WINS",SMALL|7);
 centred(112,"2000 CHIPS EACH",GOLD);
 centred(128,"10/20 BLINDS DOUBLE EVERY 10 HANDS",SMALL|WHITE);
 centred(144,"CPU FIXTURES   BEST OF 3 SHOWDOWNS",SMALL|CYAN);
 rule(20);
 put(16,176,96," ENTER START ");right(240,176,WHITE,"SPACE MODES");
 viewFlip();
 u8 k;
 do{k=get(LEAGUE_INTRO);}while(k!=' '&&k!=13);
 if(k==' ')return 0;
 newSeason();
 return 1;
}
static u8 confirm(const char *message){
 for(u8 i=20;i<24;i++)bar(i,BLACK);
 centred(171,message,GOLD);viewFlip();
 return get(CONFIRM)=='Y';
}
u8 leaguePause(void){
 for(;;){
  head("LEAGUE");
  centred(32,"MATCH PAUSED",GOLD);
  put(56,56,CYAN,"ROUND ");number(roundIndex+1);text("/9   V ");text(name(eventCfg.villain));
  centred(80,levels[eventCfg.level],WHITE);
  centred(104,"LEAVE NOW TO REPLAY THIS MATCH",SMALL|WHITE);
  centred(120,"COMPLETED ROUNDS STAY SAVED",SMALL|CYAN);
  centred(144,"X LEAVE MATCH     T TITLE",WHITE);
  rule(20);centred(176," SPACE RESUME ",96);
  viewFlip();
  u8 k=get(LEAGUE_PAUSE);
  if(k==' '||k==13||k=='T')return k;
  if(k=='X'&&confirm("LEAVE MATCH?  Y/N"))return k;
 }
}
static u8 opponent(void){
 if(season.played==9)return NOT;
 Fixture *f=draw.matches+4*season.played;
 for(u8 i=0;i<4;i++,f++){
  if(f->a==YOU)return f->b;
  if(f->b==YOU)return f->a;
 }
 return NOT;
}
static void play(u8 id){
 copy((u8*)&cfg,(u8*)&choice,sizeof(Config));
 music=cfg.musicOn;
 playing=finished=0;
 eventId=LEAGUE;roundIndex=season.played;
 eventCfg.st[0]=eventCfg.st[1]=2000;
 eventCfg.sb=10;eventCfg.bb=20;eventCfg.period=10;
 eventCfg.level=season.skill-1;
 eventCfg.villain=id;
}
static void tableView(u8 id){
 u8 rank=1;
 head(season.played==9?"FINAL TABLE":"LEAGUE");
 put(16,16,CYAN,lib.tab[choice.player].name);
 put(88,16,SMALL|WHITE,"TITLES ");number(season.titles);
 right(240,16,GOLD,levels[season.skill-1]);
 put(16,29,SMALL|7,"POS");put(40,29,SMALL|7,"PLAYER");
 put(104,29,SMALL|7,"P");put(128,29,SMALL|7,"W");put(152,29,SMALL|7,"L");
 put(176,29,SMALL|7,"H2H");put(216,29,SMALL|GOLD,"PTS");
 for(u8 i=0;i<9;i++){
  u8 n=draw.order[i],y=40+12*i;
  Standing *p=draw.table+n;
  if(i&&rankingKey(n)!=rankingKey(draw.order[i-1]))rank=i+1;
  u8 colour=n==YOU?CYAN:rank==1&&season.played?GOLD:WHITE;
  num(16,y,colour,rank);put(40,y,colour,name(n));
  num(104,y,colour,p->played);num(128,y,colour,p->wins);
  num(152,y,colour,p->played-p->wins);num(176,y,colour,p->direct);
  num(216,y,colour,3*p->wins);
 }
 if(season.played==9){
  u8 top=draw.order[0];
  if(sharedTitle())centred(152,"SHARED TITLE",GOLD);
  else{put(56,152,GOLD,"CHAMPION    ");text(name(top));}
 }else{
  put(16,152,WHITE,"ROUND ");number(season.played+1);text("/9");
  if(id!=NOT){text("   V ");text(name(id));right(240,152,96," ENTER PLAY ");}
  else{text("   BYE");right(240,152,96," ENTER SIM ");}
 }
 rule(20);
 put(16,176,WHITE,"F FIXTURES");put(96,176,GOLD,"N NEW");right(240,176,CYAN,"SPACE MODES");
 viewFlip();
}
u8 league(u8 fromMatch){
 if(!loadSeason(choice.player)&&!start())return 0;
 schedule();
 standings();
 if(fromMatch&&playerTitle())presentTrophy(LEAGUE,sharedTitle());
 for(;;){
  u8 id=opponent();
  tableView(id);
  endPresentation();
  u8 k=get(season.played==9?LEAGUE_FINAL:id==NOT?LEAGUE_BYE:LEAGUE_TABLE);
  if(k==' ')return 0;
  if(k=='F')fixtures(min(season.played,8));
  if(k=='N'){
   for(u8 i=20;i<24;i++)bar(i,BLACK);
   centred(164,"REPLACE SEASON?  Y/N",GOLD);
   put(56,180,SMALL|WHITE,"NEW SEASON AT ");text(levels[choice.level]);
   viewFlip();
   if(get(CONFIRM)=='Y'){newSeason();schedule();standings();}
  }
  if(k==13&&season.played<9&&id==NOT){proc(0x605b);complete(choice.player);}
  if(k==13&&id!=NOT){
   if(playing&&!finished&&!confirm("LEAVE MATCH?  Y/N"))continue;
   play(id);
   return 1;
  }
 }
}
