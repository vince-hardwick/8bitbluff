# 8-Bit Bluff player’s guide

Free single-player Texas Hold’em for the ZX Spectrum 128K. Virtual chips only. No deposits, purchases, cash prizes or prizes of real-world value. Intended for adults aged 18 and over.

An independent game with no official affiliation or endorsement. [Credits, licences and SDCC source](../dist/licenses.txt) accompany the game tape.

[Play in your browser](https://www.8bitbluff.com/) · [Game overview](../README.md)

[Controls](#play) · [Reading the table](#reading-the-table) · [Opponents](#opponents) · [Game modes](#game-modes) · [Setup](#game-setup) · [Saving](#saving-your-progress) · [Achievements](#achievements)

## Play

The browser runs the same game tape as a ZX Spectrum 128K. You play against the computer for virtual chips. Press **Space** to deal or tap **Deal**. Press **H** for hand rankings, tie-breaks and controls.

On a Spectrum emulator, select the original ZX Spectrum 128K, mount `dist/8BitBluff.tap` and choose Tape Loader. Start tape playback if required. On a physical machine, use a TAP player or a standard-speed TAP to audio conversion and the EAR input. The BASIC loader needs paging enabled. The three tape headers read `8-BIT`, `BLUFF` and `ZX 128K` in order.

Wait for **LOADING** to change to **SPACE DEAL** or **SPACE RESUME**. Each section of the strip turns gold when a block finishes, starting with the main program. Some blocks take longer than others. The browser loads them almost instantly. You can use the title controls as soon as they appear, even while the letters shine and the chips sparkle.

On touch devices and narrow tabs, tap the keys below the picture in portrait or alongside it in landscape. The keypad follows the active native prompt, including amounts and player names. Tap R to choose a raise, then N for an exact total. Confirm the typed amount, then confirm the bet. The larger desktop layout retains the keyboard-only view.

| Key | Function |
| --- | --- |
| Space | Deal, review a saved game, advance a hand or leave a secondary screen |
| D on the title | Open Data to save or load your player record |
| G on the title or setup screen | Open game modes and see your event wins |
| G at the table or on the event Results screen | Open Match Stats and the chip graph |
| S during an event | See the current round, resume or quit |
| Z at the table or on menus with the **Z Title** shortcut | Return to the title. Y confirms and N cancels. |
| T in Setup, a paused match or before the next event round | Return to the title with the same confirmation. |
| S in free play | Set your name, portraits, chip stacks, blind levels, doubling interval, difficulty, AY audio, tips and suit colours |
| 0 in Setup | Preview a table with 1 to 5. Enter applies it and Space cancels. |
| H | Open the hand rankings, tie-breaks and controls |
| L | Open your personal records |
| A in Records or after a hand | Open Achievements. Use 1 and 2 to change pages and Space to return. |
| T in Records or Achievements | Open the trophy cabinet. Use 1 and 2 for pages, 3 and 4 for awards and Space to return. |
| C | Check or call |
| F | Fold when facing a bet |
| R | Open the bet or raise editor |
| 1, 2, 3 in the editor | One third, half or three quarters of the pot |
| M, P, A, N in the editor | Minimum, pot, maximum effective commitment or typed amount |
| O, I in the editor | Decrease or increase by one big blind |
| Enter, Space in the editor | Confirm or cancel |
| B | Toggle Show Odds, including draw targets |
| D in Setup | Cycle the decision clock through Off, 10, 20, 30 and 60 seconds |
| O on the flop or turn | See the cards that can improve your hand when Show Odds is on |
| M at the table | Toggle music |

### Getting back to the title

At the table, press **Z** then **Y**, or tap **Title** then **Yes**. This works during your turn, between hands and after any match. It also works in Records, Achievements, the Trophy cabinet, Modes, event Results, League standings and Fixtures. **T** still opens Trophies in Records and Achievements.

If you cannot see Title, use **Space** to go back one screen or **N** to decline a replacement or restart. For example, from Graph press **Space**, **Z**, **Y**. In Setup, a paused match or the next round preview, use **T** then **Y**. To reach Setup from a finished competition, press **Z**, **Y**, **S**.

Confirming during a hand discards that unfinished hand and its bets. The last saved position remains available through Resume. Cancelling keeps your current hand and remaining decision time.

### Betting

A raise is the total amount you are committing for this betting round. The game works out the pot after you call, rounds the chosen fraction down to whole chips and adds it to the current high bet. If you face 20 with 10 already in and a pot of 30, three quarters of the pot raises to 50. The minimum legal raise and the shorter stack limit every preset. You can fine-tune the amount before confirming.

## Reading the table

The highlighted name shows whose turn it is. BET under a name shows the total that seat has put in this betting round. CALL shows the additional cost to you. If you have committed 20 and the CPU raises to 60, the action line offers CALL 40.

STACK is the amount left to bet. The CPU's pink chips and your cyan chips use the same scale as the gold chips beside the board. Blinds, bets, calls and raises slide into the pot. The pot counter updates on arrival. One moving sprite represents the whole transfer. The stationary towers have 32 steps across the total chips in the match, rounded to the nearest step. Even a single remaining chip is visible. The numbers are exact.

The two opening cards turn face up together. The flop turns as a group, followed by the turn and river separately. The opponent shows both cards once at showdown or when play is all in and further betting is impossible. A fold keeps the opponent's cards hidden.

Both players blink and glance towards the table while you decide. The CPU raises an eyebrow while thinking. The expressions during play depend only on public events and elapsed frames. After a showdown, a winner who survived an all-in briefly looks relieved. A player who lost with at least a 90% chance to win at the all-in or before the river looks shocked. The final faces show a smile and a disappointed look, or neutral expressions on a split.

Gold borders mark the winning five cards and the other cards dim. A split shows both best hands, so each player can contribute a different card of the same rank. If the board alone ties for best, only its five cards light up.

When you win a showdown outright with four of a kind or better, a short celebration follows the players’ reactions. It finishes automatically before the chips move. Wait for the next prompt, then press Space or tap the button marked Continue, Result or Standings.

| Winning hand | What you see | Extra time at 50 frames per second |
| --- | --- | ---: |
| Four of a kind | The four matching cards light up together twice. The kicker keeps its gold outline. | 52 frames (1.04 seconds) |
| Straight flush | A glint moves from the lowest card to the highest. In a five-high run it starts on the ace. | 50 frames (1 second) |
| Royal flush | The glint runs from ten to ace as gold crowns and white sparkles flank the result. | 70 frames (1.4 seconds) |

A win on the kicker counts when all four matching cards are on the board. Splits, folds, computer wins and simulated League fixtures have no celebration. Returning from another screen does not replay one.

Uncalled bets return to the bettor before the payout. The gold chips then slide out to the winner. A split sends two equal shares to opposite seats at the same time. The stack displays update on arrival and PAID shows the total awarded. Returning from Help or Records keeps this final view.

With Show Odds on, TABLE shows the preflop percentages immediately against a random legal hand. For example, ace-king wins outright about 66% of the time suited and 64% offsuit. After the flop, EST counts the deals sampled so far. EXACT means all possibilities have been checked. DECK counts the remaining physical cards and UNSEEN includes the two hidden CPU cards. When both hands are exposed the counts coincide and only DECK is shown.

With Show Odds on, an all-in before the river shows your chance in cyan, a split in gold and the opponent in pink. Chances before the turn are estimates. With both hands exposed and four cards on the board, the game scores every remaining card. It lists the exact winning rivers for the player with fewer ways to win, or for you on equal chances. Split cards do not count as wins. The game pauses before dealing the last card. A win from a starting chance of 10% or lower gets a brief long-shot reaction.

At showdown each row gives the hand category and best five ranks in comparison order. A custom 10 fits both digits into the same space as one face card rank. The gold highlight marks the winning category or the first rank that breaks a tie. A five-high straight shows the ace last. On a split, the explanation distinguishes playing the board from making equally strong hands using hole cards.

## Help at the table

Press H at the title, during your turn or after a hand. The guide opens on **1 Hands**, with the strongest hand at the top. Every row has an example in your suit colours. **2 Ties** explains kickers, split pots and the ace-low straight. **3 Keys** shows the controls and odds information. The same choices are on the touch keypad.

The keys listed on the How to play page describe table controls. Press **Space** to leave Help before using them. Space returns to your hand or result. During play the cards, pot and current odds samples are preserved. When you open Help from the title, Space always returns there without dealing.

### Timed poker

Press **S** at the title, then **D** or tap **Timer** in Setup. The limit starts at **Off**. Choose 10, 20, 30 or 60 seconds per decision. Your choice is saved for free play, League and all eight events. Set it before entering an event. Changing it during free play takes effect on your next decision.

The clock appears under **YOU** when you can act. It turns red for the final five seconds. It keeps running while you edit a bet, type an amount or change your mind. Toggling music or odds gives you no extra time. Opening Help, Graph, Outs, Records, Setup, the event pause screen or the Title confirmation suspends the clock. Returning restores the same time, including the fraction of a second.

At **TIME UP**, the game discards any unconfirmed bet. You automatically check if you owe nothing and fold if you face a bet. A key registered before the deadline takes priority. A new key on the expiry frame is too late. The computer's thinking time and dealing animations never use your allowance.

### Identify outs

On your turn after the flop or turn, press **O** or tap **Outs**. Use **1** and **2** to change pages when the list is long. **Space** returns to the same decision and resumes the odds calculation. **B** switches the assistance on or off. Flying Blind keeps it off. In the bet editor **O** still reduces the bet.

The table names a particular draw. The Outs screen includes every unseen next card that improves your made hand. It checks 47 cards on the flop and 46 on the turn. A higher straight, for example, counts. A better kicker alone does not. **Board Pair** means the new pair is on the shared board. Both players can use it.

Each card appears once under the strongest hand it makes. For example, with 6♠ 7♠ on 8♠ 9♠ K♦, the 5♠ and 10♠ each complete both draws. The 15 distinct straight or flush cards comprise two straight flushes, seven other flushes and six other straights. Another 14 cards make a pair.

- **Unbeaten** means no legal opposing hand could beat you immediately after that card. You may still tie. If the river is still to come, you may lose later.
- **Can lose** means a stronger opposing hand is possible. In the example, the 10♠ makes a straight flush but an opponent with J♠ Q♠ would have a higher one. The 5♠ makes an unbeaten straight flush.

The improvement count and your chance of winning answer different questions. The separate all-in display uses both hands once they are exposed.

## Opponents

Press S, then 4 in free play to see the eight rivals. The current selection is green. Press the number beside a portrait or tap it in the browser. Space leaves your selection unchanged. Choose Rookie, Regular or Expert separately with 5 in Setup. The eight events retain their original opponents, rounds and awards.

| Key | Opponent | What to look for |
| --- | --- | --- |
| 1 | Rex | Plays fewer hands and bets big with strong cards. |
| 2 | Ace | Balances bluffs and value bets. |
| 3 | Ruby | Contests more pots and tries to steal the blinds. |
| 4 | Duke | Slow-plays strong hands and sets up check-raises. |
| 5 | Pearl | Calls with marginal hands, often checks a winner and rarely bluffs. |
| 6 | Spike | Opens aggressively and can re-raise a bluff when there are chips left to win. |
| 7 | Tess | Compares estimated equity with the price of a call. Usually bets half or three quarters of the pot for value. |
| 8 | Ivy | Probes after a check, bluffs more against frequent folders and tries to induce bets from aggressive players. |

## Playing against Expert

Press S and use 5 to select Expert. Before the flop, all three levels use starting hand tables. From the flop onwards, Rookie, Regular and Expert sample 32, 96 and 192 deals respectively. Rookie and Regular add more uncertainty to each estimate and use simpler decisions. Show Odds still measures the player's chances against a random legal holding.

Expert uses a range, a set of possible hands with different likelihoods. A preflop re-raise gives more weight to strong starting hands. A big call on a two-suit flop can also give weight to a flush draw. A later card can complete that draw, but the flop call is always evaluated using only the flop. A check leaves some room for slow play. A raise leaves some room for a bluff.

Alongside VPIP and PFR, the game counts postflop aggression, folds when facing a CPU bet, attacks after a CPU check and river bets revealed with high card or just a pair on the board. That last statistic is a proxy for bluffing. Intent cannot be observed. Folded hands provide no private card evidence. The counters update after completed hands at every level. Ivy uses them on all three levels. All eight opponents use them for Expert hand estimates. These observations take eight bytes. Each pair of counters halves after 160 opportunities so the model can adapt as play changes.

Expert considers draw quality, blockers, position and the effective stack left after calling. It can induce a bet on a dry board, check-raise, slow-play, semi-bluff, bet again when the next card is threatening or abandon a missed draw. Bet sizes range from a third of the pot to an effective all-in. The opponent uses approximate likelihoods and a short plan across betting rounds. It can misread a line or lose a hand.

## Game modes

Press **G** at the title or in setup, then pick **1–8** to preview the stacks, blind schedule and opponent. Enter starts the event. Space goes back. Starting an event during a live match requires confirmation. **S** pauses the event to show the rules or progress. Space resumes and X asks to quit to the modes menu.

You can leave a competition with **Z** then **Y** at the table. From a pause screen use **T** then **Y**. Both routes keep your saved position.

| Key | Event | Target |
| --- | --- | --- |
| 1 | Championship | Beat Rex on Rookie, Ruby on Regular, then Duke and Ace on Expert. The final doubles blinds every five hands. |
| 2 | Expert Cup | Beat the same four opponents on Expert for the Undefeated Expert award. |
| 3 | Chip and a Chair | Start with 100 against Rex’s 3,900 on Regular. |
| 4 | Sudden Death | Start with 1,000 each against Ruby on Regular. The blinds double every hand. |
| 5 | The Comeback | Overturn an 800 to 3,200 deficit against Duke on Expert. |
| 6 | Flying Blind | Beat Ace on Expert with odds and draw assistance locked off. |
| 7 | High Roller | Play Ruby on Expert with 9,999 each and 25/50 blinds. |
| 8 | Clean Sweep | Beat all four on Regular with 500 per player and blinds doubling every four hands. |

Four-round events start each match with fresh stacks. A loss ends the run. Space after a match shows the next opponent or the final result. Enter advances, retries or replays. The G screen shows your win count for each event. Every match also contributes to the usual statistics. An intermediate win saves the next round as soon as the pot is paid. **T** on the next opponent screen lets you leave before dealing. Confirming **X** ends the run.

### League

Press **G** then **9** at the title or in Setup. Choose the CPU skill in Setup before starting. Press **Enter** to create a season and see the standings. Changing difficulty later leaves that season at its original level.

You play all eight opponents once in nine rounds. Each match starts with 2,000 chips apiece and 10/20 blinds, doubling every ten hands. Show Odds and the optional decision clock work as usual. Four matches take place per round. One player rests and earns no points. On your bye in round five, press **Enter** to simulate all four matches.

| Key | In the standings |
| --- | --- |
| Enter | Play your next fixture or simulate your bye |
| F | See fixtures and winners. Use 1 and 2 for previous and next rounds, then Space to return. |
| N | Start a new season at the current Setup skill. Y replaces the old season and keeps your title count. N cancels. |
| Space | Return to Modes. G then 9 reopens your season from the title or Setup. |

**P, W and L** count matches played, won and lost. A win earns three points and a loss earns zero. **H2H** counts wins against the players currently level with you on points. Those wins break ties. Players still tied share their place. Everyone sharing first at the end earns a league title.

Computer opponents settle each of their 28 fixtures with a best-of-three series. Each showdown deals two cards per player and five community cards. The first player to win two showdowns wins the fixture. Splits are replayed. These quick results use the normal hand scorer and skip betting. They leave your records and the opponents' memory of your play alone.

After a match, **Space** shows the updated standings. A finished season stays available for review. During a match, **S** pauses play. **Space** resumes, **X** asks to leave for the table and **T** asks to return to the title. Use **Space Resume** at the title to continue an unfinished fixture. Confirming **X** abandons the match so that the fixture starts again next time. Completed rounds stay saved. Hands already paid out still count in your personal records.

## Game setup

Press S to open setup. You start as PLAYER. Changing your name or portrait keeps all your results. The main screen shows current settings and the actions available for the current match.

| Key | Setting |
| --- | --- |
| 2 | Rename your player |
| 3 | Cycle through all eight portraits |
| 4 | Open the opponent line-up. Press 1 to 8 to pick a rival or Space to go back. |
| 5 | Cycle Rookie, Regular and Expert |
| 6 | Select 5/10, 10/20, 25/50 or 50/100 blinds. A sets the big blind to twice the small blind. Use 5 and 6 to enter each amount separately. |
| 7 | Start with 500, 1,000, 2,000 or 5,000 chips each. A sets both stacks to a custom amount. Use 5 and 6 for separate amounts. |
| 8 | Set the number of hands between blind increases (0 to 999) |
| 9 | Choose Classic, 4-Colour, Mono or Red/Blue. Use R, T, Y and U to adjust individual suits. |
| 0 | Choose a table theme independently of suit colours. |
| A | Open [Tracks](#music) to choose the soundtrack. |
| Q, W, E | Toggle music, sound effects and Show Odds independently |

Press **0** in Setup and choose **1 Classic** (the original green outline), **2 Midnight** (blue and cyan), **3 Casino** (red and gold), **4 Royal** (magenta and gold) or **5 Monochrome** (black, white and grey). The preview uses a fixed example hand. Enter saves the table for free play and events. Space cancels. You can change it in the middle of a free game without restarting. Portraits, chips, action prompts and suit colours stay independent.

In the blinds, stacks and suits menus, select a preset with 1 to 4. Enter applies the preview and Space cancels. Enter on the main setup screen starts or resumes play. When a match is in progress, N offers a restart. Changes to blinds, stacks or doubling interval need a new match. Declining the restart keeps the original match and retains your appearance, sound and odds preferences.

Numeric fields accept digits, D to erase and Enter to accept. Player names use up to six letters and 0 to erase. Blind increases double both blinds after the chosen number of completed hands. Set the interval to zero to keep the blinds fixed. A round gold D marks the dealer. The dealer posts the small blind and acts first preflop. Only the shorter stack can be put at risk. Uncalled amounts return to their owner.

Press **L** to see your playing record, including hands played and matches won. **Space** returns to play during a match. If you opened Records from the title, Space returns there without dealing.

VPIP measures hands where the player voluntarily invested chips before the flop. PFR measures hands where they raised before the flop. Best hand is the strongest five-card hand reached, including a hand later folded. A lower Kev rank is stronger. Bad beats record the largest outright win chance above 50% that was lost, at the all-in decision or before the river for an ordinary showdown. Lucky wins reverse the two seats.

## Sound effects

Press W in Setup to switch Sound FX on or off independently of Music. Each hand starts with a short riffle. Each card swishes as it flies. Chips make two soft taps as they move into the pot or back to a stack. The second tap is quieter. These sounds alternate between two versions without using cards or drawing random numbers. An ordinary hand win ends with a short, gentle tone.

Four of a kind chimes twice with the flashes. A straight flush plays a rising note for each highlighted card and a royal flush has its own longer notes. These cues follow the same rules as the animations. Winning a match adds a short flourish, including in an intermediate round or a League fixture. Winning a trophy brings a longer fanfare during the ceremony, even if you shared first place or lost the last fixture. You can play on as soon as the controls appear. A new sound can interrupt the previous one.

## Music

Music starts off on a fresh game. Turn it on with **Q** in Setup or **M** at the table. Press **A** in Setup for Tracks. Use the number keys or tap a choice to preview it with music on. **Enter** saves your choice. **Space** cancels. You can also choose silently with music off.

- **1 Auto** plays After Hours on the title and main menus. Free play opens with River Swing, followed by the three original rags, then repeats. Final Table covers event matches and League fixtures through their results and trophies. Leaving the competition returns to After Hours.
- **2 Original Rags** repeats the original three tunes in order, about 3 minutes 27 seconds in all.
- **3 through 8** repeat a single tune throughout the game, in the order shown below.

New hands, temporary screens and pauses keep the current music going. Muting preserves the next step. A fresh game uses Auto.

| Tune | Key | Frames per pair of eighth notes | Tempo | Length |
| --- | --- | --- | --- | --- |
| The Cut Card Rag | C major | 14 + 13 | 111 BPM | 69 s |
| Double or Nothing | G major | 12 + 12 | 125 BPM | 61 s |
| Velvet Table | F major | 15 + 15 | 100 BPM | 77 s |
| River Swing | D major | 16 + 10 | 115 BPM | 67 s |
| After Hours | E minor | 17 + 17 | 88 BPM | 87 s |
| Final Table | D minor | 11 + 11 | 136 BPM | 56 s |

## Saving your progress

The game keeps a place for one unfinished game, whether in free play, one of the eight events or a League fixture. It saves the opening position before the first deal and updates it after each payout. Returning to the title or reloading during a hand discards that hand and its bets. You get a fresh deal from the last paid balances. Use an emulator snapshot if you need the exact cards and bets mid-hand.

1. Press **Z** then **Y** at the table to return to the title. On a Spectrum, also save your data to tape before switching off.
2. Choose **Space Resume** to see the opponent, difficulty, round, stacks, blinds and next hand number. Press **Enter** to play or **Space** to go back. Your match totals and progress towards awards carry over. The graph starts again at the restored balances.
3. **N** offers a new free-play match. You must confirm before replacing the saved game, including when starting from Setup or Modes. Looking at Help or Records keeps your place.

The saved game restores the opponent, skill, starting stacks, blinds and doubling interval. The current timer, display and sound preferences still apply. A completed match clears the saved game unless you have earned another event round. Completed League rounds stay in your record.

### Player data tapes

Press **D** or tap **Data** on the title screen. **Space** returns to the title without dealing. A player data tape holds your name, portrait, settings, playing record, betting tendencies, event wins, achievements, trophies and League progress through the last completed round. It also holds your saved game if you have one.

### Browser

The browser saves automatically. Version 37 starts fresh as PLAYER. Earlier browser records stay untouched and earlier data tapes are rejected. Clearing site data removes that copy. If automatic saving fails, a warning appears. If the stored record cannot be read at startup, automatic saving stays off for that session so the original copy is protected. Export a backup before closing or reloading the tab.

- **1 Export** downloads `8BitBluff-Data.tap`. Keep this file separately from the game tape. You can rename it and keep several backups.
- **2 Import** opens a file chooser. Select a player data TAP. The browser reads the file locally. A recording from a physical machine must first be converted to TAP format.

### Spectrum and emulators

Load the game tape first. The game starts with an empty record on a fresh machine.

- **1 Save** asks you to start recording on a separate tape. Press **Enter**, wait for **Stop tape**, then stop the recorder. You can check the recording by loading it to the preview and pressing **N**.
- **2 Load** asks for the data tape. Position it at the start of your recording, start playback and press **Enter**. Stop playback when the preview appears. In an emulator, turn off automatic game startup before mounting a data tape. If instant loading is enabled, mount the data tape and press **Enter** without starting playback manually.
- **Space** cancels a recorder prompt. During a transfer, hold **Space** until the game responds. The ROM may finish the opening tone first. Music pauses while the cassette routines run.

### Checking a load

Both versions show the current and incoming names, hands played, match wins and whether each has a saved game side by side. **Y** replaces the whole record, including preferences and any saved game. **N** or **Space** cancels. Back up your current record first if you want to keep both. A failed read or rejected file leaves your current record intact. Use the game tape for startup and the data tape only from Data.

## Achievements

You can earn 32 achievements. Press **L** then **A** to see your progress. During a timed decision, the clock stays paused while you browse Records and Achievements.

After a hand, **A NEW** means you earned at least one achievement. Press **A** or tap **Achievements** to jump to the first page with a new award. Look for **NEW** beside each one. You can also go straight to the next deal.

| Page | How to earn the eight awards |
| --- | --- |
| Hands | Win a pot, win a showdown and win an all-in showdown. Win at showdown with at least a flush, a full house, four of a kind, a straight flush or a royal flush. A higher hand earns all the lower thresholds too. |
| Milestones | Win three and five hands in a row, win a match, win a match on Expert, make a comeback, beat all eight rivals, win all eight events and take a League title. Shared first place counts. |
| Rivals | Beat each opponent in a match. Switching rivals during a match rules out credit for that rival, even if you switch back. |
| Events | Win each event. In a four-round event you must beat all four opponents in one run. |

Only outright wins count. A split or loss breaks your streak. A comeback means winning a match after a previous hand left you with 10% or less of all the chips. For example, starting with 100 against 3,900 in Chip and a Chair does not qualify by itself. All modes count, and games simulated between two opponents earn nothing.

## Trophy presentation

Win any of the eight events or finish first in the League, alone or jointly, to see a large gold cup with a moving glint, waving ribbons and falling confetti. Press **Space** or tap **Result** or **Standings** after the match. The presentation runs automatically for about two seconds, then the usual results and controls appear. Keys and taps during the ceremony have no effect.

The four-round events award the cup only after the final victory. The League uses the final standings, so you can earn a title even if you lose the last fixture. Each new victory gets a presentation. Reviewing a saved season or returning from Graph or Fixtures does not repeat one.

## Trophy cabinet

Press **L** then **T** or tap **Records** then **Trophies** to see your collection. From an achievement checklist, **T** opens the matching shelf. **Space** restores the page you left, and a paused decision clock stays paused throughout.

Use **1** and **2** to browse medals for hands, winged badges for milestones, rival shields and event cups. **3** and **4** move the turquoise brackets between awards. The caption explains how to earn the selected award. Blue silhouettes with padlocks mark the ones still to collect.

After a hand, press **A** then **T** to find your first new award. Each new prize has a **NEW** plate for that result. You keep the award when the plate returns to its usual number.

## Match Stats

Press **G** or tap **Graph** on your turn, after a hand or on the event Results screen. The top row counts completed hands, outright wins for each player, split pots and showdowns. Big Pot is the largest pot either player contested, after returning any uncalled chips. A split at showdown counts once in each of those two columns.

The graph starts before the first blinds and adds a bar after each payout. Above the dotted line, cyan shows how far you led. Below it, magenta shows the CPU lead. A mark on the line means equal stacks. **Max** is the largest lead on the displayed page. A small lead always gets at least one pixel. The gold arrows select a hand and the numbers below give the exact stacks and lead at that point. An unfinished hand leaves the graph at the last payout.

| Key | Move around the graph |
| --- | --- |
| 1 / 2 | Previous / next hand |
| 3 / 4 | Go back / forward 30 points |
| 5 / 0 | First available point / latest result |
| Space | Return to the game |

Each new match, event round or retry starts a fresh graph. Resuming keeps the match totals and starts the graph again at the restored balances. After 2,048 hands, **Last 2048** marks the retained window. The totals still include earlier hands. At 65,535 completed hands the counters and graph stop together and the screen says **Stats full**. Your lifetime records under **L** remain separate.
