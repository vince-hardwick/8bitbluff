// Expert. Every function in this file executes from RAM bank 1. Only
// fixed RAM switches banks. No access to the human cards or draw deck.
#include "poker.h"
typedef signed char i8;
enum {NONE, CHECKED, FLAT, BIG_CALL, OPENED, BIG_BET, RERAISE};
enum {LED=1, CHECK_FIRST=2, FACED=4, MUCKED=8, STABBED=16};
enum {NORMAL, TRAP, BARREL, SLOW, SEMI, BLUFF, VALUE, JAM, CHECK_RAISE};
u8 lineTaken[4],history[4],plan[4],intent,rangeEq;
u16 mass,points;

// In ascending rank order, suited hands go below the diagonal.
u8 handClass(u8 who){
 u8 a=h[who][0],b=h[who][1],i=rankOf[a],j=rankOf[b];
 u8 hi=max(i,j),lo=min(i,j);
 return suitOf[a]==suitOf[b]?13*hi+lo:13*lo+hi;
}

void resetLine(void){
 for(u8 i=0;i<4;i++)lineTaken[i]=history[i]=plan[i]=0;
 intent=NORMAL;
}

// Classify the price before any chips move. A check-raise, a 3-bet
// or an overbet is stronger evidence than an ordinary first bet.
void observe(u8 move){
 u8 *p=&history[stage],*line=&lineTaken[stage];
 if(actor){
  if(move=='R')*p|=LED;
  // A check behind ends the street. Only the first check can induce a bet.
  if(move=='C'&&!price&&!*line)*p|=CHECK_FIRST;
  plan[stage]=intent;
  return;
 }
 if(price&&(*p&LED))*p|=FACED;
 if(move=='F'){*p|=MUCKED;return;}
 if(move=='R'){
  u16 extra=desired-high,after=pot+price;
  if((*p&CHECK_FIRST)&&!*line)*p|=STABBED;
  *p&=~LED; // a subsequent CPU raise can regain the initiative
  *line=(raises||*line==CHECKED||extra>after)?RERAISE:
        extra>=after-after/3?BIG_BET:OPENED;
 }else if(!price)*line=CHECKED;
 else if(*line<OPENED)*line=(!stage&&!raises)?FLAT:price>=pot/3?BIG_CALL:FLAT;
}

// Decay each pair together so old evidence slowly loses influence.
// A weak river bet can be observed only if both hands were exposed.
static void note(u8 *total,u8 *hits,u8 yes){
 if(*total>=160){*total>>=1;*hits>>=1;}
 (*total)++;
 if(yes)(*hits)++;
}
void learn(void){
 Reads *r=&lib.reads[cfg.player];
 for(u8 i=0;i<=stage;i++){
  u8 f=history[i],raised=lineTaken[i]>=OPENED;
  if(i&&(lineTaken[i]||(f&MUCKED)))note(&r->opportunities,&r->aggression,raised);
  if(f&FACED)note(&r->faced,&r->folds,f&MUCKED);
  if(i&&(f&CHECK_FIRST))note(&r->checked,&r->stabs,f&STABBED);
 }
 if(folded==NOT&&stage==3&&lineTaken[3]>=OPENED){
  u8 weak=category(myscore)==0;
  // A single pair already on the board is also a weak showdown.
  if(category(myscore)==1)for(u8 i=1;i<5;i++)
   for(u8 j=0;j<i;j++)if(rankOf[board[i]]==rankOf[board[j]])weak=1;
  note(&r->shown,&r->weak,weak);
 }
}

// Log likelihoods in half-bit steps. Columns run from air to a monster.
// Flat calls favour medium hands and draws. Even a very strong line
// retains some weak holdings for bluffs, and checks allow slow plays.
#include "../build/ranges.h"
static i8 bias[4][8];
static u8 sticky,foldy,attacks,loose,careful,splash,passive,bluffsSeen;
// Ivy also uses these public observations on the lower levels. Keep
// the more expensive street-by-street range weighting Expert-only.
static void readTable(void){
 Reads *r=&lib.reads[cfg.player];
 splash=r->opportunities>=10&&r->aggression>r->opportunities/2;
 passive=r->opportunities>=10&&r->aggression<=r->opportunities/6;
 bluffsSeen=r->shown>=4&&r->weak>r->shown/4;
 foldy=r->faced>=8&&r->folds>r->faced/2;
 sticky=r->faced>=8&&r->folds<=r->faced/5;
 attacks=r->checked>=6&&r->stabs>=r->checked/2;
 loose=splash||bluffsSeen;
 careful=passive&&!bluffsSeen;
}
static u8 tendencies(void){
 u8 column=lineTaken[0];
 u16 hands=me->played;
 u8 vp=hands>=10?(u32)me->entered*100/hands:50;
 u8 pfr=hands>=10?(u32)me->raised*100/hands:28;
 readTable();
 for(u8 k=0;k<=stage;k++){
  u8 line=lineTaken[k];
  i8 adjust=0;
  if(line>=OPENED){
   if(!k)adjust=pfr<15?-2:pfr>=45?2:0;
   else adjust=(k==3&&bluffsSeen)?3:(splash||(attacks&&(history[k]&CHECK_FIRST)))?2:passive?-2:0;
  }else if(line>=FLAT)adjust=vp<34?-1:(vp>70||sticky)?1:0;
  // After no action and check, each line has a tight, typical and
  // loose column. Only preflop betting can select an opening range.
  if(!stage&&line>=FLAT)
   column=3+3*(line-FLAT)+(adjust<0?-1:adjust>0?1:0);
  for(u8 j=0;j<7;j++)bias[k][j]=evidence[line][j]+(j<3?adjust:0);
 }
 return column;
}

// One page for each board prefix. The largest rank pair has index
// CC (ace, ace), leaving space for suit scores. Use the first page
// for temporary counts. The starting ranks now live in constant data.
__at(0xfc00) u8 grid[4][256];
#define cnt (grid[0]+0xd0)
#define suits (grid[0]+0xe0)
#define single (grid[0]+0xf0)
#define suited(k) (grid[k]+0xf0)
#define pairIndex(a,b) (((a)<<4)|(b))
static u8 highest,secondRank,wet,paired;
static u16 boardMask;

// Heads-up preflop tiers, from disconnected low cards to premium pairs.
#include "../build/strength.h"

static void upgrade(u8 *g,u8 a,u8 b,u8 value){
 if(g[pairIndex(a,b)]<value)g[pairIndex(a,b)]=g[pairIndex(b,a)]=value;
}

// Populate a grid only from the cards that had appeared when the human
// acted. A draw counts as live on flop and turn, never on the river.
static void makeGrid(u8 k){
 u8 *g=grid[k],*f=suited(k),n=k+2;
 u8 i,j,a,b,v,twoTone=0,connected=0;
 highest=secondRank=255;paired=wet=0;boardMask=0;
 for(i=0;i<13;i++)cnt[i]=0;
 for(i=0;i<4;i++)suits[i]=0;
 for(i=0;i<n;i++){
  a=rankOf[board[i]];
  if(cnt[a]++)paired=1;
  suits[suitOf[board[i]]]++;
  boardMask|=bits[a];
 }
 for(i=13;i--;){
  if(cnt[i]){
   if(highest==255)highest=i;
   else if(secondRank==255)secondRank=i;
  }
  single[i]=cnt[i]>=2?5:cnt[i]?(i==highest?4:i==secondRank?2:1):i==12?1:0;
 }
 for(i=0;i<13;i++)for(j=0;j<=i;j++){
  if(i==j)v=cnt[i]?5:i>highest?4:i>secondRank?2:1;
  else if(cnt[i]&&cnt[j])v=5;
  else v=max(single[i],single[j]);
  g[pairIndex(i,j)]=g[pairIndex(j,i)]=v;
 }
 for(i=0;i<4;i++)for(j=0;j<=i;j++){
  u8 same=suits[i]+1+(i==j);
  if(suits[i]>=2)twoTone=1;
  if(suits[i]>=3)wet=2;
  v=max(same,suits[j]+1);
  f[i*4+j]=f[j*4+i]=v>=5?6:v==4&&k<3?3:0;
 }
 for(i=0;i<10;i++){
  u16 missing=straights[i]&~boardMask;
  u8 need[4],count=0;
  for(j=0;j<13&&count<4;j++)if(missing&bits[j])need[count++]=j;
  if(count==4)continue;
  if(count<=2)connected=1;
  if(count==0)continue;
  a=need[0];
  if(count==1){
   for(j=0;j<13;j++)upgrade(g,a,j,6);
  }else{
   b=need[1];
   if(count==2){
    upgrade(g,a,b,6);
    if(k<3)for(j=0;j<13;j++){
     upgrade(g,a,j,3);upgrade(g,b,j,3);
    }
   }else if(k<3){
    upgrade(g,a,b,3);upgrade(g,a,need[2],3);upgrade(g,b,need[2],3);
   }
  }
 }
 if(!wet)wet=twoTone+connected;
}

// Assign weights to the sampled physical combinations. Because the
// sampler has removed the CPU cards, blocked combinations never enter.
// Each level of evidence adds to log-weight. Clamp at both ends to
// avoid collapsing the range into a single rare combination.
u8 likelihood(u8 a,u8 b){
 u8 ix=pairIndex(rankOf[a],rankOf[b]),s=4*suitOf[a]+suitOf[b];
 u8 tier=starting[ix];
 if(suitOf[a]==suitOf[b]&&tier<5)tier++;
 i8 z=bias[0][tier];
 for(u8 k=1;k<=stage;k++){
  u8 v=grid[k][ix],f=suited(k)[s];
  z+=bias[k][max(v,f)];
 }
 return scale[z<=-7?0:z>=7?14:z+7];
}

void estimate(void){
 u8 column=tendencies();
 if(!stage){wet=0;rangeEq=opening.equity[column];return;}
 for(u8 i=1;i<=stage;i++)makeGrid(i);
 Probe *p=probes;
 mass=points=0;
 for(u8 n=0;n<DEALS;n++,p++){
  u8 w=likelihood(p->a,p->b);
  mass+=w;
  if(p->result){points+=w;if(p->result==1)points+=w;}
 }
 // 192 * 128 * 2 = 49152. Widen only for the final percentage.
 rangeEq=((u32)points*50+mass/2)/mass;
}

// Texture and blocker information for the bot's own cards. The number
// of outs is a tactical hint, never added to simulated equity again.
u8 wetBoard,drawOuts,nutBlock,scareCard,holding;
static u8 tier(u8 a,u8 b){
 u8 index=pairIndex(rankOf[a],rankOf[b]);
 if(!stage)return starting[index];
 u8 v=grid[stage][index];
 u8 f=suited(stage)[suitOf[a]*4+suitOf[b]];
 return max(v,f);
}
void texture(void){
 u8 a=h[cpu][0],b=h[cpu][1],i,j,flushDraw=0,straightMade=0;
 u16 ours=bits[rankOf[a]]|bits[rankOf[b]],hits=0;
 holding=tier(a,b);
 drawOuts=nutBlock=scareCard=0;
 wetBoard=wet;
 if(!stage)return;
 for(i=0;i<4;i++){
  u8 have=(suitOf[a]==i)+(suitOf[b]==i);
  if(have&&have+suits[i]==4)flushDraw=1;
  if(have&&suits[i]>=3){
   // Highest missing card of a threatening suit, even when its ace
   // is already on the board.
   u8 top=12;
   for(;;){
    for(j=0;j<street;j++)if(board[j]==13*i+top)break;
    if(j==street)break;
    top--;
   }
   if(a==13*i+top||b==13*i+top)nutBlock=1;
  }
 }
 for(i=0;i<10;i++){
  u16 need=straights[i]&~boardMask,missing=need&~ours;
  if(!missing)straightMade=1;
  if(need&&!(need&(need-1))&&(need&ours))nutBlock=1;
  if(missing&&!(missing&(missing-1))&&(need&ours))hits|=missing;
 }
 if(stage>1){
  u8 last=board[street-1];
  scareCard=(rankOf[last]==highest&&cnt[highest]==1)||suits[suitOf[last]]==3;
 }
 if(stage<3&&holding!=6){
  if(flushDraw)drawOuts=9;
  if(!straightMade)while(hits){
   hits&=hits-1;
   drawOuts+=flushDraw?3:4;
  }
  if(paired&&drawOuts)drawOuts--;
 }
}

// Amounts are totals for the current betting round, like the R editor.
// A pot-size raise adds the pot AFTER the call. Never leave a token
// stack behind or ask for more chips than the shorter stack can cover.
static u16 after,behind;
enum {THIRD=1, HALF, THREE_QUARTERS, POT_SIZE, ALL_IN};
static u8 push(u8 why,u8 size){
 u16 inc=after;
 if(size==THIRD)inc=after/3;
 if(size==HALF)inc=after/2;
 if(size==THREE_QUARTERS)inc=after-after/4;
 if(size==ALL_IN)inc=behind;
 if(inc>=behind||behind-inc<=after/6)desired=ceiling;
 else desired=max(minimum,high+inc);
 intent=why;
 return 'R';
}
static u8 preflop(u8 eq,u8 need,u8 roll){
 u8 a=h[cpu][0],b=h[cpu][1],suitedHand=suitOf[a]==suitOf[b];
 u8 highAce=rankOf[a]==12||rankOf[b]==12;
 u8 shortStack=(u32)blind*10>=ceiling;
 u8 premium=holding>=6;
 if(ceiling==high)return eq>=need?'C':'F';
 if(shortStack){
  // An unopened button can profit from folds. Calling a shove needs
  // actual pot equity and re-shoving over a raise needs a stronger hand.
  if(premium||eq>=(raises?54:btn?45:51)||
      (!raises&&btn&&holding>=2&&roll<(foldy?70:30)))
    return push(JAM,ALL_IN);
  if(raises&&eq<need+2)return 'F';
  if(!price||eq>=need+10)return 'C';
  return 'F';
 }
 if(!raises){
  if(premium||(eq>=55&&roll<92)||(eq>=47&&roll<(btn?75:44))||
     (btn&&roll<(sticky?10:foldy?65:29)))
    return push(VALUE,btn?THREE_QUARTERS:POT_SIZE);
  if(!price||eq>=need+9||suitedHand||highAce)return 'C';
  return 'F';
 }
 if(premium&&eq>=48&&roll<90)return push(VALUE,behind<=after?ALL_IN:POT_SIZE);
 if(eq>=63&&roll<70)return push(VALUE,THREE_QUARTERS);
 if(raises==1&&highAce&&suitedHand&&foldy&&behind>after&&roll<18)
  return push(BLUFF,POT_SIZE);
 return eq>=need+(suitedHand?3:7)?'C':'F';
}

// The same equity can warrant different actions in a shallow pot, a
// check-raise line or a draw-heavy board. Keep the stochastic choice
// separate from evaluation so scripted tests can exercise mixed plays.
u8 policy(u8 roll){
 u8 eq=rangeEq,need,previous,continuation,inPosition=btn==cpu;
 u8 shortPot,draw,canRaise,valueAt,trap,hasLead;
 after=pot+price;
 behind=ceiling-high;
 // Round the break-even call percentage up, including all-in calls.
 need=((u32)price*100+after-1)/after;
 intent=NORMAL;
 if(!stage)return preflop(eq,need,roll);
 previous=plan[stage-1];
 continuation=previous==BARREL||previous==SEMI||previous==BLUFF;
 hasLead=history[stage-1]&LED;
 shortPot=behind<=after;
 draw=drawOuts>=8;
 canRaise=behind>0;
 trap=plan[stage]==TRAP&&(history[stage]&CHECK_FIRST);
 if(price){
  // Committed or all in: no bluffs with zero fold equity.
  if(!canRaise)return eq>=need?'C':'F';
  if(eq>=77||(shortPot&&eq>=62)||(trap&&eq>=62)){
   if(!trap&&stage<3&&!shortPot&&!wet&&eq>=82&&roll<(loose?45:20)){
    intent=SLOW;return 'C';
   }
   if(trap||roll<90||shortPot||stage==3)
    return push(trap?CHECK_RAISE:VALUE,shortPot?ALL_IN:wet?POT_SIZE:THREE_QUARTERS);
  }
  // A live draw can win by a fold now, or by improving later.
  if(raises<=1&&draw&&eq>=29&&behind>=after/2&&!sticky&&
      roll<(drawOuts>=12?48:foldy?35:19))return push(SEMI,THREE_QUARTERS);
  if(raises==1&&stage==3&&nutBlock&&eq<24&&behind>after&&
     foldy&&roll<12)return push(BLUFF,POT_SIZE);
  // On the river there are no future bets. On earlier streets allow
  // for having to pay again, particularly out of position.
  if(stage<3&&!shortPot)need+=draw?1:inPosition?4:7;
  if(careful&&raises>1)need+=3;
  if(eq>=need)return 'C';
  return 'F';
 }
 if(!canRaise)return 'C';
 // Try to induce a bet on safe boards. Traps expire with the street.
 if(eq>=81&&stage<3&&!wet&&!shortPot&&previous!=SLOW&&previous!=TRAP&&
    roll<(inPosition?12:attacks?57:26)){
  intent=inPosition?SLOW:TRAP;return 'C';
 }
 valueAt=sticky?53:stage==3?60:57;
 if(eq>=valueAt&&(eq>=70||roll<(wet?92:75)||previous==TRAP||previous==SLOW)){
  if(shortPot&&eq>=62)return push(JAM,ALL_IN);
  return push(VALUE,eq>=80&&(sticky||wet||stage==3)?POT_SIZE:wet?THREE_QUARTERS:HALF);
 }
 if(shortPot||sticky)return 'C';
 if(draw&&eq>=24&&roll<(inPosition||hasLead?62:39))return push(SEMI,wet?THREE_QUARTERS:HALF);
 // Only attack weak lines. Give up missed draws on most blank rivers.
 if(lineTaken[stage]<=CHECKED&&eq<49){
  if(stage==1&&hasLead&&roll<(wet?22:foldy?75:52))return push(BARREL,wet?HALF:THIRD);
  if(stage>1&&continuation&&(nutBlock||scareCard)&&roll<(foldy?58:29))
   return push(BARREL,THREE_QUARTERS);
  if(inPosition&&roll<(nutBlock?30:foldy?21:8))return push(BLUFF,HALF);
 }
 return 'C';
}

// Share the same decisions across skill levels. On the lower levels eq
// includes judgement noise, so it can be negative or greater than 100.
// A zero result lets the normal skill policy handle the situation.
static u8 personality(u8 face,i16 eq,u8 need,u8 roll){
 u8 skill=rules.level;
 if(face==PEARL){
  // Follows draws and bluff-catches with marginal pairs. A raise
  // from Pearl is much more likely to mean strength than a bluff.
  if(behind&&eq>=79&&roll<30+12*skill)return push(VALUE,HALF);
  if(behind&&!price&&eq<28&&roll<2)return push(BLUFF,THIRD);
  return !price||eq+8>=need||roll<25-8*skill?'C':'F';
 }
 if(face==SPIKE){
  // Spike pressures limpers and can fire back at a single raise.
  // Save speculative raises for stacks deep enough to force a fold.
  if(behind&&eq>=54+raises*8&&roll<86)return push(VALUE,POT_SIZE);
  if(behind>after/2&&raises<2&&roll<(raises?23:stage?45:53))
   return push(BLUFF,roll<14?POT_SIZE:THREE_QUARTERS);
  return !price||eq+3>=need?'C':'F';
 }
 if(face==TESS){
  // A repeatable sizing ladder and an explicit break-even price.
  // Only the Expert sees the draw count from texture().
  if(behind&&eq>=(raises?74:stage?59:53))
   return push(VALUE,eq>=79?THREE_QUARTERS:HALF);
  if(skill==2&&behind>after&&stage&&!price&&drawOuts>=8&&eq>=32&&roll<25)
   return push(SEMI,HALF);
  return !price||eq>=need?'C':'F';
 }
 // Ivy probes cheaply after a check. With enough history she bets
 // thinner against callers and induces a bet from frequent attackers.
 if(skill!=2)readTable();
 if(!behind)return !price||eq>=need?'C':'F';
 if(price){
  if(plan[stage]==TRAP&&eq>=64)return push(CHECK_RAISE,POT_SIZE);
  if(loose&&eq+4>=need&&eq<61)return 'C';
  if(careful&&raises&&eq<need+9)return 'F';
 }else{
  if(stage&&!btn&&attacks&&eq>=67&&roll<78){intent=TRAP;return 'C';}
  if(sticky&&eq>=52)return push(VALUE,eq>=73?POT_SIZE:HALF);
  if(foldy&&eq<50&&roll<66)return push(BLUFF,HALF);
  if(stage&&btn&&!sticky&&lineTaken[stage]==CHECKED&&eq<48&&roll<35)
   return push(BLUFF,THIRD);
 }
 if(!stage&&btn&&!raises&&foldy&&roll<81)return push(eq>=50?VALUE:BLUFF,HALF);
 return 0;
}

// Preserve the same equity and information for every rival.
// Only the choice of line changes. Ace uses the balanced policy directly.
u8 styledPolicy(u8 roll){
 u8 face=rules.villain;
 if(face==ACE||ceiling==high)return policy(roll);
 u8 eq=rangeEq;
 after=pot+price;behind=ceiling-high;
 intent=NORMAL;
 if(face>=PEARL){
  u8 move=personality(face,eq,((u32)price*100+after-1)/after,roll);
  if(move)return move;
 }else if(face==REX){
  if(!stage&&holding<4&&eq<50&&price&&price>=blind/2&&roll<65)return 'F';
  if(stage&&!price&&eq<42&&drawOuts<8&&roll<72)return 'C';
  if(eq>=76&&roll<86)return push(VALUE,POT_SIZE);
 }else if(face==RUBY){
  if(!stage&&!raises&&btn&&holding>=1&&roll<66)
   return push(eq>=55||holding>=5?VALUE:BLUFF,THREE_QUARTERS);
  if(stage&&!price&&!sticky&&behind>after&&eq<55&&roll<(nutBlock?53:32))
   return push(drawOuts>=8?SEMI:BLUFF,THREE_QUARTERS);
  if(stage&&price&&raises==1&&behind>after&&drawOuts>=8&&eq>=30&&roll<48)
   return push(SEMI,POT_SIZE);
 }else if(stage&&stage<3&&eq>=75&&behind>after&&!wet&&!raises&&!price&&roll<66){
  intent=btn==cpu?SLOW:TRAP;
  return 'C';
 }else if(stage&&stage<3&&price&&eq>=80&&behind>after&&!wet&&
          plan[stage]!=TRAP&&roll<52){
  intent=SLOW;
  return 'C';
 }
 return policy(roll);
}

// Rookie and Regular keep their judgement noise on every street.
// Use the same raise-size guard as Expert. Once the other player is
// all in there is nothing left to bluff or raise.
u8 casual(u8 power){
 u8 skill=rules.level,face=rules.villain;
 i16 eq=(i16)power+(skill?(i16)uniform(25)-12:(i16)uniform(71)-35);
 u8 need=(u32)price*100/(pot+price),roll=uniform(100);
 u8 foldAt=need+(skill?6:1),threshold=skill?61:69;
 u8 frequency=skill?62:38,bluffs=skill?6:2;
 after=pot+price;behind=ceiling-high;
 intent=NORMAL;
 if(face>=PEARL){
  if(face==TESS)need=((u32)price*100+after-1)/after;
  u8 move=personality(face,eq,need,roll);
  if(move)return move;
 }
 if(face==REX){foldAt+=8;threshold+=6;bluffs=1;if(eq>=78)frequency=88;}
 if(face==RUBY){foldAt=need;threshold-=6;bluffs+=14;frequency+=16;}
 if(face==DUKE&&stage&&stage<3&&eq>=72&&!price&&roll<58){
  intent=TRAP;return 'C';
 }
 if(behind&&!raises&&eq<threshold&&roll<bluffs)return push(BLUFF,face==RUBY?THREE_QUARTERS:HALF);
 if(price&&eq<foldAt&&uniform(100)>(skill?9:37))return 'F';
 if(behind&&face==DUKE&&price&&plan[stage]==TRAP&&eq>=63)return push(CHECK_RAISE,POT_SIZE);
 if(behind&&eq>threshold+raises*7&&uniform(100)<frequency)
  return push(VALUE,face==REX?POT_SIZE:face==RUBY?THREE_QUARTERS:HALF);
 return 'C';
}
u8 decide(void){
 estimate();
 texture();
 return styledPolicy(uniform(100));
}
u8 openingMove(u8 skill){
 if(skill==2)return decide();
 return casual(opening.equity[0]);
}
