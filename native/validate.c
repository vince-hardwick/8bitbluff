// Validate staged bytes before any string, card or table lookup. The same
// checks apply to cassette loads and browser files.
#include "poker.h"
#undef cfg

static u8 cards(const u8 *p,u8 n){
 for(u8 i=0;i<n;i++){
  if(p[i]>=52)return 0;
  for(u8 j=0;j<i;j++)if(p[i]==p[j])return 0;
 }
 return 1;
}
static u8 memorable(u16 chance,u8 stage,const u8 *p){
 if(!chance)return !stage;
 return chance>50&&chance<=100&&(stage==0||stage==3||stage==4)&&cards(p,9);
}
static u8 validRecord(const Record *r){
 if(!r->name[0]||r->name[6]||r->face>=8)return 0;
 for(u8 i=0;i<6&&r->name[i];i++)if(r->name[i]<'A'||r->name[i]>'Z')return 0;
 if(r->best>7462||r->big>19998)return 0;
 if(r->won>r->played||r->ties>r->played-r->won||r->matches>r->played||
    r->titles>r->matches||r->expert>r->titles||r->run>r->streak||
    r->raised>r->played||r->entered>r->played||r->shown>r->played||
    r->all>r->shown||r->good>r->all||r->chopped>r->all-r->good)return 0;
 if(r->best){
  u8 n=7;
  while(n>5&&r->bestCards[n-1]==NOT)n--;
  if(!cards(r->bestCards,n))return 0;
 }
 return memorable(r->bad,r->badAt,r->badCards)&&memorable(r->lucky,r->luckyAt,r->luckyCards);
}
static u8 validRules(const Config *c){
 if(!c->sb||c->sb>=c->bb||c->bb>min(c->st[0],c->st[1])||
    c->st[0]>9999||c->st[1]>9999||c->period>999)return 0;
 if(c->level>2||c->villain>=8||c->musicOn>1||c->sfx>1||c->guide>1)return 0;
 for(u8 i=0;i<4;i++)if(c->suit[i]>5)return 0;
 return 1;
}
u8 validPlayer(const Library *p){
 if(p->sig!=0x33ab||p->end!=0xa136||p->felt>=FELTS||p->soundtrack>7)return 0;
 u8 t=p->seconds;
 if(t&&t!=10&&t!=20&&t!=30&&t!=60)return 0;
 const Season *s=&p->league;
 if(s->skill>3||s->played>9||s->offset>7||(!s->skill&&(s->played||s->offset||s->titles)))return 0;
 // Four results per completed round. No future winner may be set.
 for(u8 i=s->played;i<10;i++)
  if(s->results[i>>1]&(i&1?240:15))return 0;
 const u8 *reads=(const u8*)&p->reads;
 for(u8 i=0;i<sizeof(Reads);i+=2)
  if(reads[i]>160||reads[i+1]>reads[i])return 0;
 return validRules(&p->cfg)&&validRecord(&p->record);
}
