// Menu code and text live above the sprite scratch area in RAM bank 6.
// All screen flips and interrupt services run from the fixed banks.
#include "poker.h"

const char *const suits[]={"SPADES","HEARTS","CLUBS","DIAMONDS"};
const u8 colours[]={0,2,1,4,3,5};
const char *const colourName[]={"BLACK","RED","BLUE","GREEN","MAGENTA","CYAN"};
void clearPrompt(void){
 for(u8 i=20;i<24;i++)bar(i,BLACK);
}
void rename(Record *r){
 clearPrompt();
 u8 n=0,k;
 char name[7];
 for(;;){
  name[n]=0;
  bar(21,BLACK);put(75,168,WHITE,"NAME   ");text(name);glyph('_');
  bar(22,BLACK);centred(178,"ENTER SAVE     0 ERASE     SPACE BACK",SMALL|CYAN);swap();
  k=get(NAME);
  if(k==' ')return;
  if(k==13&&n){copy(r->name,name,n+1);return;}
  if(k=='0'&&n)n--;
  if(n<6&&k>='A'&&k<='Z')name[n++]=k;
 }
}

const char *const themes[]={"CLASSIC","4-COLOUR","MONO","RED/BLUE","CUSTOM"};
const u8 palettes[][4]={{0,2,0,2},{0,2,4,1},{0,0,0,0},{1,2,1,2}};
const char suitKeys[]="RTYU";
const u16 smalls[]={5,10,25,50},stacks[]={500,1000,2000,5000};

// Use the colours themselves as the saved setting. Old profiles and
// any custom combination still work without a separate preset field.
u8 palette(const u8 *s){
 u8 i,j;
 for(i=0;i<4;i++){
  for(j=0;j<4&&s[j]==palettes[i][j];j++);
  if(j==4)break;
 }
 return i;
}
void swatch(u8 x,u8 y,const u8 *s){
 at(x,y);
 for(u8 i=0;i<4;i++){ink=120+s[i];paint(152+i);}
}
void label(u8 x,u8 y,u8 k,const char *s){
 hotkey(x,y,k,k>='A'?104:112);text(s);
}
void toggle(u8 x,u8 y,u8 value){
 put(x,y,value?GREEN:7,value?"ON":"OFF");
}
void pairText(u16 a,u16 b,u8 equalStacks){
 number(a);
 if(equalStacks&&a==b)text(" EACH");
 else {text(" / ");number(b);}
}
void item(u8 y,u8 k,const char *s){
 label(16,y,k,s);
 at(30,y);ink=5;paint(186);
 px(132,y*8);ink=CYAN;
}
void showSetup(u8 mode){
 Record *r=&lib.tab[choice.player];
 head("GAME SETUP");
 label(16,2,'1',"PROFILE");
 put(84,16,CYAN,r->name);
 num(145,17,SMALL|7,choice.player+1);text("/4");
 label(192,2,'2',"RENAME");
 rule(3);
 portrait(r->face,2,4);
 portrait(choice.villain,18,4);
 for(u8 y=4;y<=10;y++){at(15,y);ink=1;paint(184);}
 label(56,5,'3',"YOU");put(69,49,CYAN,faces[r->face]);
 label(184,5,'4',"CPU");at(30,5);ink=5;paint(186);
 put(197,49,PINK,faces[choice.villain]);
 put(184,59,SMALL|GOLD,styles[choice.villain]);
 label(16,9,'E',"SHOW ODDS");toggle(93,72,choice.guide);
 label(136,9,'5',"CPU SKILL");put(201,72,PINK,levels[choice.level]);
 rule(11);
 item(12,'6',"BLINDS");pairText(choice.sb,choice.bb,0);
 item(14,'7',"STACKS");pairText(choice.st[0],choice.st[1],1);
 item(16,'8',"DOUBLE EVERY");
 if(choice.period){number(choice.period);text(choice.period==1?" HAND":" HANDS");}
 else text("NEVER");
 item(18,'9',"SUITS");text(themes[palette(choice.suit)]);swatch(24,18,choice.suit);
 rule(19);
 label(16,20,'Q',"MUSIC");toggle(93,160,choice.musicOn);
 label(136,20,'W',"SOUND FX");toggle(201,160,choice.sfx);
 if(mode==RESUME){
  put(17,176,96," ENTER  RESUME ");label(176,22,'N',"RESTART");
 }else centred(176,mode==SETUP?"  ENTER  PLAY  ":"  ENTER  NEW MATCH  ",96);
 setupHint();
}

void section(u8 y,const char *title){
 at(1,y);ink=1;
 for(u8 i=0;i<10;i++)paint(185);
 at(21,y);
 for(u8 i=0;i<10;i++)paint(185);
 centred(y*8+1,title,SMALL|CYAN);
}
void footer(u8 valid){
 rule(19);
 put(17,176,valid?96:7," ENTER  APPLY ");right(239,176,WHITE,"SPACE  CANCEL");
}
u16 editNumber(const char *what,u16 old,u16 lo,u16 up){
 clearPrompt();
 put(17,160,WHITE,what);num(137,160,CYAN,lo);text(" TO ");number(up);
 if(lo==0)centred(177,"0 FOR FIXED BLINDS",SMALL|CYAN);
 centred(185,"D ERASE      ENTER OK      SPACE BACK",SMALL|7);
 return enterNumber(21,min(old,up),lo,up);
}
void pairs(u8 chips){
 u16 a=chips?choice.st[0]:choice.sb,b=chips?choice.st[1]:choice.bb;
 const char *left=chips?"YOUR STACK":"SMALL BLIND",*right=chips?"CPU STACK":"BIG BLIND";
 const u16 *values=chips?stacks:smalls;
 for(;;){
  head(chips?"CHIP STACKS":"BLINDS");
  put(16,16,WHITE,chips?"YOU / CPU":"SMALL / BIG");
  px(143,16);ink=GOLD;pairText(a,b,chips);
  section(4," PRESETS ");
  for(u8 i=0;i<4;i++){
   u16 v=values[i];
   label(i&1?144:16,i&2?8:6,'1'+i,"");
   ink=(v==a&&b==(chips?v:2*v))?GREEN:WHITE;
   pairText(v,chips?v:2*v,chips);
  }
  section(10," CUSTOM ");
  label(16,12,'A',chips?"SET BOTH STACKS":"SET SMALL / BIG AUTO X2");
  label(16,14,'5',left);num(143,112,CYAN,a);
  label(16,16,'6',right);num(143,128,CYAN,b);
  const char *error=0;
  if(!chips&&a>=b)error="SMALL MUST BE BELOW BIG";
  else if(chips?(a<choice.bb||b<choice.bb):(b>choice.st[0]||b>choice.st[1]))
    error=chips?"STACKS MUST COVER BIG BLIND":"BIG BLIND EXCEEDS A STACK";
  footer(!error);
  if(error)centred(161,error,SMALL|RED);
  swap();
  u8 k=get(chips?STACKS:BLINDS);blip(CLICK);
  if(k==' ')return;
  if(k==13&&!error){
   if(chips){choice.st[0]=a;choice.st[1]=b;}
   else {choice.sb=a;choice.bb=b;}
   return;
  }
  if(k>='1'&&k<='4'){
   a=values[k-'1'];b=chips?a:2*a;
  }else if(k=='A'){
   u16 v=editNumber(chips?"BOTH STACKS":"SMALL BLIND",a,chips?2:1,chips?9999:4999);
   if(v!=CANCEL){a=v;b=chips?v:2*v;}
  }else if(k=='5'){
   u16 v=editNumber(left,a,chips?2:1,chips?9999:9998);
   if(v!=CANCEL)a=v;
  }else if(k=='6'){
   u16 v=editNumber(right,b,2,9999);
   if(v!=CANCEL)b=v;
  }
 }
}
u8 indexOfColour(u8 c){
 u8 i=0;
 while(i<6&&colours[i]!=c)i++;
 return i;
}
void suitMenu(void){
 u8 s[4],i;
 copy(s,choice.suit,4);
 for(;;){
  u8 p=palette(s);
  head("SUIT COLOURS");
  put(16,16,GOLD,themes[p]);swatch(25,2,s);
  section(4," PRESETS ");
  for(i=0;i<4;i++){
   u8 x=i&1?136:16,y=i&2?8:6;
   label(x,y,'1'+i,"");ink=p==i?GREEN:WHITE;text(themes[i]);
   swatch(i&1?26:11,y,palettes[i]);
  }
  section(10," CUSTOM ");
  for(i=0;i<4;i++){
   u8 y=12+2*i,n=indexOfColour(s[i]);
   label(16,y,suitKeys[i],suits[i]);
   if(n<6)put(143,y*8,CYAN,colourName[n]);
   at(28,y);ink=120+s[i];paint(152+i);
  }
  footer(1);swap();
  u8 k=get(SUITS);blip(CLICK);
  if(k==' ')return;
  if(k==13){copy(choice.suit,s,4);return;}
  if(k>='1'&&k<='4')copy(s,palettes[k-'1'],4);
  for(i=0;i<4;i++)if(k==suitKeys[i]){
   u8 n=indexOfColour(s[i]);
   s[i]=colours[n<5?n+1:0];
  }
 }
}

static void caption(u8 centre,u8 y,u8 colour,const char *s){
 ink=colour;px(centre-width(s)/2,y);text(s);
}
static void lineup(void){
 static const char *const shortStyle[]={"TIGHT","BALANCED","AGGRESSIVE","TRAPPER"};
 head("THE LINEUP");
 for(u8 i=0;i<CAST_SIZE;i++){
  u8 x=4+8*(i&3),y=i<4?3:13,chosen=choice.villain==i;
  portrait(i,x-2,y);
  hotkey((x-3)*8,y-1,'1'+i,chosen?96:112);
  caption(x*8,y*8+40,chosen?GREEN:i<4?CYAN:GOLD,faces[i]);
  caption(x*8,y*8+51,SMALL|7,i<4?shortStyle[i]:styles[i]);
 }
 rule(11);rule(21);
 put(9,178,WHITE,"1-8  CHOOSE YOUR OPPONENT");
 right(247,178,CYAN,"SPACE BACK");
 swap();
 u8 k;
 do{k=get(LINEUP);}while(k!=' '&&(k<'1'||k>'8'));
 if(k!=' ')choice.villain=k-'1';
 blip(CLICK);
}

void changeSetting(u8 k){
 Record *r=&lib.tab[choice.player];
 switch(k){
  case '1':choice.player=(choice.player+1)&3;break;
  case '2':rename(r);break;
  case '3':r->face=(r->face+1)%CAST_SIZE;break;
  case '4':lineup();break;
  case '5':choice.level=(choice.level+1)%3;break;
  case '6':pairs(0);break;
  case '7':pairs(1);break;
  case '8':{
   u16 v=editNumber("HANDS",choice.period,0,999);
   if(v!=CANCEL)choice.period=v;
   break;
  }
  case '9':suitMenu();break;
  case 'Q':choice.musicOn=!choice.musicOn;music=choice.musicOn;break;
  case 'W':choice.sfx=!choice.sfx;break;
  case 'E':choice.guide=!choice.guide;break;
 }
}
