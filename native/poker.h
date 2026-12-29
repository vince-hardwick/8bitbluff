#pragma once
#include <stddef.h>
typedef unsigned char u8;
typedef unsigned int u16;
typedef signed int i16;
typedef unsigned long u32;
#define byte(a) (*(volatile u8*)(a))
#define word(a) (*(volatile u16*)(a))
#define proc(a) ((void(*)(void))(a))()
#define send(a,v) ((void(*)(u8))(a))(v)
#define rnd() ((u8(*)(void))0x6043)()
#define frames word(0x5b00)
#define key byte(0x5b02)
// Output-only key group for optional emulator keyboards. The Z80 reads
// every action from the unmodified Spectrum keyboard matrix.
#define panel byte(0x5b13)
enum { BUSY, TITLE, PLAY, SIZE, NUMERIC, SETUP, NAME, RECORDS, CONFIRM, AGAIN, TITLE_RECORDS, CHECK, FACING_ALL, OPEN,
       RESUME, NEW_MATCH, BLINDS, STACKS, SUITS, HELP, TITLE_HELP, EVENTS, EVENT_PREVIEW,
       EVENT_PAUSE, EVENT_END, EVENT_NEXT, BLIND_PLAY, BLIND_ALL, BLIND_CHECK, BLIND_OPEN, EVENT_DONE, EVENT_HAND, BLIND_HAND,
       EVENT_PLAY, EVENT_ALL, EVENT_CHECK, EVENT_OPEN, LINEUP, TABLE_STYLE, GRAPH, OUTS_VIEW, OUTS_PAGES,
       LEAGUE_INTRO, LEAGUE_TABLE, LEAGUE_FIXTURES, LEAGUE_PAUSE, LEAGUE_FINAL, LEAGUE_BYE, LEAGUE_DONE,
       ACHIEVEMENTS, CABINET, TRACKS, DATA_TAPE, DATA_FILE, RECORDER, REPLACE_DATA, SAVED_TITLE, SAVED_GAME };
#define HAS_OUTS 64
#define music byte(0x5b04)
#define seed (*(volatile u32*)0x5b06)
#define ink byte(0x5b0b)
#define pen word(0x5b40)
#define px(x,y) (pen=(u8)(x)|((u16)(y)<<8))
#define SMALL 128u
#define text(p) ((void(*)(const char*))0xe150)(p)
#define glyph(c) send(0xe153,(c))
#define width(p) ((u8(*)(const char*))0xe156)(p)
#define dest word(0x5b0c)
#define src word(0x5b0e)
#define cols byte(0x5b10)
#define rows byte(0x5b11)
#define swap() proc(0x6046)
#define vsync() proc(0x604f)
#define page(x) send(0x6052,0x18|(x))
#define clear() proc(0x6055)
#define paint(c) send(0x604c,(c))
#define at(x,y) (dest=0x5800+(x)+32*(y))
#define fill() proc(0x6061)
#define min(a,b) ((a)<(b)?(a):(b))
#define max(a,b) ((a)>(b)?(a):(b))
#define WHITE 71
#define GOLD 70
#define CYAN 69
#define GREEN 68
#define PINK 67
#define RED 66
#define BLACK 64
#define SYM 13
#define NOT 255
#define hero 0
#define cpu 1
enum { DEAL, CLICK, POT, WIN, LOSE, SHUFFLE, QUADS, MATCH_FANFARE, TROPHY_FANFARE,
       STRAIGHT_CHIME, ROYAL_CHIME=STRAIGHT_CHIME+5 };

typedef struct {
 char name[7];
 u16 played, won, ties, folds, shown, victories, matches, titles, streak, run;
 u16 big, best, all, good, chopped, bad, lucky, raised, entered, stole, expert;
 u8 face,badCards[9],luckyCards[9],bestCards[7],badAt,luckyAt;
} Record;
// During League settlement the idle Help buffer holds the draw first
// and a pending player record at its upper end.
#define PAYOUT_RECORD 0x5d80
typedef char PayoutMustFit[sizeof(Record)<=0x5e00-PAYOUT_RECORD?1:-1];
typedef struct {
 u16 sb,bb,st[2],period;
 u8 level,musicOn,sfx,guide,suit[4],villain;
} Config;
typedef struct {
 u8 opportunities,aggression,faced,folds,checked,stabs,shown,weak;
} Reads;
typedef struct {
 u8 played,skill,offset,results[5]; // skill 1..3, zero means no season yet
 u16 titles;
} Season;
typedef struct {
 u8 hands,milestones,rivals,events;
} Achievements;
typedef struct {
 u16 hands,won[3],shown,big;
} Totals;
typedef struct {
 u8 mode,round; // zero means empty, otherwise event number + 1
 u16 sb,bb,st[2],period;
 u8 level,villain;
 u16 chips,small,big,number;
 u8 dealer,expert,rival,low;
 Totals totals;
} SavedGame;
// Only the rule prefix belongs to the match. Sound and display settings
// follow the player. The opponent is copied separately.
#define RULE_BYTES offsetof(Config,musicOn)
typedef char MatchPrefixCheck[RULE_BYTES==offsetof(SavedGame,villain)-offsetof(SavedGame,sb)
 && offsetof(Config,level)==offsetof(SavedGame,level)-offsetof(SavedGame,sb)?1:-1];
typedef struct {
 u16 sig;
 Config cfg;
 u8 felt;
 Record record;
 Reads reads;
 u16 awards[8];
 u8 seconds;
 Season league;
 Achievements earned;
 u8 soundtrack;
 SavedGame game;
 u16 end;
} Library;
// The browser persists just this span. The rest of 5E00h..5FFFh is free.
typedef char SaveSizeCheck[sizeof(Library)==179?1:-1];
enum { CLASSIC, MIDNIGHT, CASINO, ROYAL, MONOCHROME, FELTS };
void colourTable(u8 theme,u8 dealt);
void tableOptions(void);
void previewTable(u8 theme);
#define put(x,y,a,s) do{ px(x,y); ink=(a);text(s); }while(0)
#define num(x,y,a,n) do{ px(x,y); ink=(a);number(n); }while(0)

extern __at (0x5e00) Library lib;
extern const char *const levels[];
extern const char *const eventNames[];
extern const char *const faces[];
extern const char *const cats[];
extern u8 fiveRanks[2][5],kind[2],decider,boardPlays,winner;
void explain(void);
extern Config choice;
void copy(u8 *to,const u8 *p,u8 n);
void hotkey(u8 x,u8 row,u8 code,u8 colour);
void right(u8 x,u8 y,u8 a,const char *s);
void number(u16 n);
void space(void);
void bar(u8 y,u8 a);
void centred(u8 y,const char *s,u8 a);
void brand(void);
void head(const char *s);
void rule(u8 y);
void pile(u16 value,u8 bottom,u8 colour);
u8 units(u16 value);
void portrait(u8 who,u8 x,u8 y);
void reaction(u8 who,u8 pleased,u8 x,u8 y);
void blip(u8 type);
u8 get(u8 mode);
#define CANCEL 65535u
u16 enterNumber(u8 row,u16 old,u16 lo,u16 up);
void showSetup(u8 mode);
void changeSetting(u8 k);
void clearPrompt(void);

// Bank 1 entry points. Only fixed RAM may page a different bank in.
// During a decision the Help buffer can hold the two hypothetical
// cards and result of each deal.
#define DEALS 192
typedef struct {u8 a,b,result;} Probe;
#define probes ((Probe*)0x5b80)
typedef struct {u8 win,tie,equity[17];} Opening;
extern __at(0x5b80) Opening opening;
u8 handClass(u8 who);
u8 openingMove(u8 skill);
extern u8 street,stage,raises,actor,btn,folded,board[],h[2][2],rankOf[],suitOf[];
extern u16 price,blind,high,ceiling,minimum,pot,current[],stack[],myscore;
extern const u16 bits[],straights[];
extern u16 desired;
extern Record *me;
u8 uniform(u8 n);
u8 category(u16 n);
void resetLine(void);
void observe(u8 move);
void learn(void);
u8 decide(void);

enum { REX, ACE, RUBY, DUKE, PEARL, SPIKE, TESS, IVY, CAST_SIZE };
enum { FREE_PLAY, CHAMPIONSHIP, EXPERT_CUP, CHIP_CHAIR, SUDDEN_DEATH, COMEBACK, FLYING_BLIND, HIGH_ROLLER, CLEAN_SWEEP, LEAGUE };
// Both the preview and the dealer need local copies in their own bank.
#define TOUR_OPPONENTS {REX,RUBY,DUKE,ACE}
#define CHAMPIONSHIP_LEVELS {0,1,2,2}
// Match presets live outside the saved settings. Only ordinary play
// uses the user's stack sizes, blind schedule, CPU and skill.
extern u8 eventId,roundIndex,titlePending;
extern __at(0x5b60) Config eventCfg;
#define cfg lib.cfg
#define rules (*(eventId?&eventCfg:&cfg))
#define oddsOn (eventId!=FLYING_BLIND && cfg.guide)
#define tour(id) ((id)==CHAMPIONSHIP||(id)==EXPERT_CUP||(id)==CLEAN_SWEEP)
// Results and the trophy run in separate banks. Keep a local copy
// of each caption in both so neither has to switch banks to read it.
#define eventVictory(id) ((id)==EXPERT_CUP?"UNDEFEATED EXPERT": \
 tour(id)?"CHAMPION":"CHALLENGE COMPLETE")
extern u8 playing,finished,handDone,locked,expert,allAt,allHuman,allCpu;
extern u8 deck[],left,visibleBoard,preRaise,vpip,lastMove,acted;
extern u16 hand,last,small,lastPot,prize,cpuscore;
extern u16 tries,successful,split;
extern u8 trial[];
extern const char *const styles[];
void setupHint(void);
void settings(void);
void wait(u8 n);
void mini(u8 c);
void sprite(u16 where,u8 w,u8 ht);
void label(u8 x,u8 y,u8 k,const char *s);
void section(u8 y,const char *title);
void beginHand(void);
void scoreMatch(void);
// Bank 0. Graph samples stay in this bank across deals.
#define savedGame lib.game
#define paying byte(0x5b7d)
void initialize(void);
u8 validGame(const Library *p);
u8 validImport(const Library *p);
void saveOpening(void);
void eventRules(Config *c,u8 id,u8 round);
void configureEvent(u8 id,u8 round);
void discardGame(void);
u8 resumeMenu(void);
void zero(u8 *p,u16 n);
u8 timeIndex(void);
extern const u8 limits[5];
void savePayout(void);
void restoreGame(void);
typedef struct {u16 start,total; Totals counts;u16 base;} Stats;
typedef char StatsMustFit[sizeof(Stats)<=0x20?1:-1];
extern __at(0xefe0) Stats stats;
void recordStats(void);
void matchStats(void);
void showStats(void);
extern u8 winningMask[2];
void celebrate(void);
// Bank 4 secondary screens. Only fixed code switches to the bank
// containing the guide text or scorer (7).
#define viewFlip() proc(0x6073)
void records(void);
void playerData(void);
u8 validPlayer(const Library *p);
void guide(void);
u8 *helpTab(u8 tab);
extern u8 qbuf[8];
u8 digits(u16 n);
extern u8 temp[7];
u16 outScore(u8 n);
u8 identifyOuts(void);
void showOuts(void);
u8 leagueMenu(u8 fromMatch);
u8 league(u8 fromMatch);
u8 leaguePause(void);
void leagueResult(void);
void earnAchievements(void);
// Bank 3. Share the same catalogue and status in both display modes.
extern u8 fresh[4];
void openCollection(u8 mode,u8 returnBank);
void presentTrophy(u8 id,u8 shared);
void endPresentation(void);
void trophyScreen(u8 id,u8 shared);
void collection(u8 mode);
void tracks(void);
void listen(u8 pick,u8 returnBank);
enum { LOUNGE=6, FINALS, TABLE_MIX };
void soundtrack(u8 scene);
#define collectionFlip() proc(0x6079)
extern u8 sameRival,lowStack,firstNewPage;
u8 casual(u8 power);
u8 eventMenu(void);
void eventResult(void);
void pauseEvent(void);
u8 confirmTitle(void);
u8 bankTitle(u8 bank);
u8 replaceGame(void);
void eventSeat(void);
u8 allInPanel(u8 previous);
void luckyFlash(void);
u16 percent(u16 n);
// Help and Expert's samples are idle during the exposed turn.
#define rivers ((u8*)0x5b80)

// Bank 1 visual effects. Pose depends only on public table state.
enum { BLINK, LOOK, THINK, RELIEF, SHOCK };
void pose(u8 p,u8 expression);
void showWinners(void);
void turnSurface(u8 y,u8 step);
