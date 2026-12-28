# Heads Up Hold 'Em 128K

Heads-up Texas Hold’em for virtual chips on a ZX Spectrum 128K. The web page runs the same tape that loads on an emulator. All poker logic, graphics, keyboard scanning and sound commands execute as Z80 instructions.

## Play

[Play the current release in your browser](https://spectrum-poker-128k.adroitjet512.chatgpt.site) or run `npm start` in the project folder with Node.js 22 or later and open [localhost](http://127.0.0.1:8080). The built game is included. Each browser address keeps one player record.

On a Spectrum emulator, select the original ZX Spectrum 128K, mount `dist/HeadsUpHoldEm128K.tap` and choose Tape Loader. Start tape playback if required. On a physical machine, use a TAP player or a standard-speed TAP to audio conversion and the EAR input. The BASIC loader needs paging enabled. The three tape headers read `HEADS UP`, `HOLD 'EM` and `128K` in order.

Wait for **LOADING** to change to **SPACE DEAL** or **SPACE RESUME**. Each section of the strip turns gold when a block finishes, starting with the main program. Some blocks take longer than others. The browser loads them almost instantly. You can use the title controls as soon as they appear, even while the letters shine and the chips sparkle.

On touch devices and narrow tabs, tap the keys below the picture in portrait or alongside it in landscape. The keypad follows the active native prompt, including amounts and player names. Tap R to choose a raise, then N for an exact total. Confirm the typed amount, then confirm the bet. The larger desktop layout retains the keyboard-only view.

| Key | Function |
| --- | --- |
| Space | Deal, review a saved game, advance a hand or leave a secondary screen |
| D on the title | Open Data to save or load your player record |
| G on the title or setup screen | Open game modes and see your event wins |
| G at the table or on the event Results screen | Open Match Stats and the chip graph |
| S during an event | See the current round, resume or quit |
| T in Setup, Event pause or before the next event round | Return to the title. Y confirms and N cancels. |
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

A raise is the total amount you are committing for this betting round. The game works out the pot after you call, rounds the chosen fraction down to whole chips and adds it to the current high bet. If you face 20 with 10 already in and a pot of 30, three quarters of the pot raises to 50. The minimum legal raise and the shorter stack limit every preset. You can fine-tune the amount before confirming.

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

## Game modes

Press **G** at the title or in setup, then pick **1–8** to preview the stacks, blind schedule and opponent. Enter starts the event. Space goes back. Starting an event during a live match requires confirmation. **S** pauses the event to show the rules or progress. Space resumes and X asks to quit to the modes menu.

To return directly to the title screen, press **S** during a match or event, then **T**. Press **Y** to keep your place and return, or **N** to stay in the menu. On touch devices, use **Setup** or **Event**, then **Title**.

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

## Help at the table

Press H at the title, during your turn or after a hand. The guide opens on **1 Hands**, with the strongest hand at the top. Every row has an example in your suit colours. **2 Ties** explains kickers, split pots and the ace-low straight. **3 Keys** shows the controls and odds information. The same choices are on the touch keypad.

Space returns to your hand or result. During play the cards, pot and current odds samples are preserved. When you open Help from the title, Space returns to the title if you have a saved game. Otherwise it deals the first hand.

### Timed poker

Press **S** at the title, then **D** or tap **Timer** in Setup. The limit starts at **Off**. Choose 10, 20, 30 or 60 seconds per decision. Your choice is saved for free play, League and all eight events. Set it before entering an event. Changing it during free play takes effect on your next decision.

The clock appears under **YOU** when you can act. It turns red for the final five seconds. It keeps running while you edit a bet, type an amount or change your mind. Toggling music or odds gives you no extra time. Opening Help, Graph, Outs, Records, Setup or the event pause screen suspends the clock. Returning restores the same time, including the fraction of a second.

At **TIME UP**, the game discards any unconfirmed bet. You automatically check if you owe nothing and fold if you face a bet. A key registered before the deadline takes priority. A new key on the expiry frame is too late. The computer's thinking time and dealing animations never use your allowance.

### Identify outs

On your turn after the flop or turn, press **O** or tap **Outs**. Use **1** and **2** to change pages when the list is long. **Space** returns to the same decision and resumes the odds calculation. **B** switches the assistance on or off. Flying Blind keeps it off. In the bet editor **O** still reduces the bet.

The table names a particular draw. The Outs screen includes every unseen next card that improves your made hand. It checks 47 cards on the flop and 46 on the turn. A higher straight, for example, counts. A better kicker alone does not. **Board Pair** means the new pair is on the shared board. Both players can use it.

Each card appears once under the strongest hand it makes. For example, with 6♠ 7♠ on 8♠ 9♠ K♦, the 5♠ and 10♠ each complete both draws. The 15 distinct straight or flush cards comprise two straight flushes, seven other flushes and six other straights. Another 14 cards make a pair.

- **Unbeaten** means no legal opposing hand could beat you immediately after that card. You may still tie. If the river is still to come, you may lose later.
- **Can lose** means a stronger opposing hand is possible. In the example, the 10♠ makes a straight flush but an opponent with J♠ Q♠ would have a higher one. The 5♠ makes an unbeaten straight flush.

The improvement count and your chance of winning answer different questions. The separate all-in display uses both hands once they are exposed.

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
| A | Open [Tracks](#native-ay-playlist) to choose the soundtrack. |
| Q, W, E | Toggle music, sound effects and Show Odds independently |

Press **0** in Setup and choose **1 Classic** (the original green outline), **2 Midnight** (blue and cyan), **3 Casino** (red and gold), **4 Royal** (magenta and gold) or **5 Monochrome** (black, white and grey). The preview uses a fixed example hand. Enter saves the table for free play and events. Space cancels. You can change it in the middle of a free game without restarting. Portraits, chips, action prompts and suit colours stay independent.

In the blinds, stacks and suits menus, select a preset with 1 to 4. Enter applies the preview and Space cancels. Enter on the main setup screen starts or resumes play. When a match is in progress, N offers a restart. Changes to blinds, stacks or doubling interval need a new match. Declining the restart keeps the original match and retains your appearance, sound and odds preferences.

Numeric fields accept digits, D to erase and Enter to accept. Player names use up to six letters and 0 to erase. Blind increases double both blinds after the chosen number of completed hands. Set the interval to zero to keep the blinds fixed. A round gold D marks the dealer. The dealer posts the small blind and acts first preflop. Only the shorter stack can be put at risk. Uncalled amounts return to their owner.

Press **L** to see your playing record, including hands played and matches won. **Space** returns to play during a match. If you came from the title, it returns there when you have a saved game or deals the first hand otherwise.

VPIP measures hands where the player voluntarily invested chips before the flop. PFR measures hands where they raised before the flop. Best hand is the strongest five-card hand reached, including a hand later folded. A lower Kev rank is stronger. Bad beats record the largest outright win chance above 50% that was lost, at the all-in decision or before the river for an ordinary showdown. Lucky wins reverse the two seats.

## Saving your progress

The game keeps a place for one unfinished game, whether in free play, one of the eight events or a League fixture. It saves the opening position before the first deal and updates it after each payout. Returning to the title or reloading during a hand discards that hand and its bets. You get a fresh deal from the last paid balances. Use an emulator snapshot if you need the exact cards and bets mid-hand.

1. Press **S**, then **T** and **Y** to return to the title. On a Spectrum, also save your data to tape before switching off.
2. Choose **Space Resume** to see the opponent, difficulty, round, stacks, blinds and next hand number. Press **Enter** to play or **Space** to go back. Your match totals and progress towards awards carry over. The graph starts again at the restored balances.
3. **N** offers a new free-play match. You must confirm before replacing the saved game, including when starting from Setup or Modes. Looking at Help or Records keeps your place.

The saved game restores the opponent, skill, starting stacks, blinds and doubling interval. The current timer, display and sound preferences still apply. A completed match clears the saved game unless you have earned another event round. Completed League rounds stay in your record.

### Player data tapes

Press **D** or tap **Data** on the title screen. **Space** returns to the title without dealing. A player data tape holds your name, portrait, settings, playing record, betting tendencies, event wins, achievements, trophies and League progress through the last completed round. It also holds your saved game if you have one.

### Browser

The browser saves automatically. Version 35 starts with a fresh record and leaves older browser data unused. Earlier player data tapes are incompatible. Clearing site data removes that copy. If automatic saving fails, a warning appears. If the stored record cannot be read at startup, automatic saving stays off for that session so the original copy is protected. Export a backup before closing or reloading the tab.

- **1 Export** downloads `HeadsUpHoldEm128K-Data.tap`. Keep this file separately from the game tape. You can rename it and keep several backups.
- **2 Import** opens a file chooser. Select a player data TAP. The browser reads the file locally. A recording from a physical machine must first be converted to TAP format.

### Spectrum and emulators

Load the game tape first. The game starts with an empty record on a fresh machine.

- **1 Save** asks you to start recording on a separate tape. Press **Enter**, wait for **Stop tape**, then stop the recorder. You can check the recording by loading it to the preview and pressing **N**.
- **2 Load** asks for the data tape. Position it at the start of your recording, start playback and press **Enter**. Stop playback when the preview appears. In an emulator, turn off automatic game startup before mounting a data tape. If instant loading is enabled, mount the data tape and press **Enter** without starting playback manually.
- **Space** cancels a recorder prompt. During a transfer, hold **Space** until the game responds. The ROM may finish the opening tone first. Music pauses while the cassette routines run.

### Checking a load

Both versions show the current and incoming names, hands played, match wins and whether each has a saved game side by side. **Y** replaces the whole record, including preferences and any saved game. **N** or **Space** cancels. Back up your current record first if you want to keep both. A failed read or rejected file leaves your current record intact. Use the game tape for startup and the data tape only from Data.

### Single-player save format

The browser stores the 179 bytes beginning at 5E00h under `poker128k.player.v2`. The game owns the record. All two-byte values store the low byte first.

| Byte offsets | Contents |
| --- | --- |
| 0–1 | Format marker 33ABh |
| 2–20 | Blinds, stacks, interval, difficulty, audio switches, odds, suit colours and opponent |
| 21 | Table theme |
| 22–98 | Name, playing record, portrait and memorable hands |
| 99–106 | Betting tendencies |
| 107–122 | Eight event win counts |
| 123 | Decision timer |
| 124–133 | League season and titles |
| 134–137 | Achievements |
| 138 | Soundtrack choice |
| 139–140 | Game mode plus one (zero for no game) and round index |
| 141–152 | Starting blinds, starting stacks, interval, skill and opponent |
| 153–161 | Player balance, next blinds, hand number and dealer |
| 162–164 | Expert, same opponent and comeback eligibility |
| 165–176 | Completed hands, wins by each side, splits, showdowns and biggest pot |
| 177–178 | End marker A136h |

A portable data TAP is 207 bytes. The first block is a standard CODE header named `HOLD DATA` with a declared length of 182 bytes and address 8000h. The second block contains format version 2, the two-byte length 179 and the record above. Each TAP block has a two-byte length, a flag, its payload and a checksum. The loader always reads into temporary storage and never executes the file or uses its address as a destination.

The Z80 prepares both payloads in the idle simulation buffer at 5B80h. The browser supplies the TAP framing and checks both blocks before passing them to the game. On the Spectrum the ROM supplies the checksums and cassette signals. The transfer code bypasses the ROM’s return to BASIC on a break so the player can stop a transfer safely. Both routes check the header, version, size, markers, settings and record fields before showing the preview. Lifetime statistics use 16-bit counters. The loader checks the totals using the same arithmetic, including a hand count that rolls over at 65,536. Browser saves wait for payout calculations to finish. Only a confirmed load copies the staged record into the live 179 bytes.

The computer’s balance is the combined starting stacks less the player’s balance. The saved game excludes hole cards, the deck, pending bets and graph samples. The loader checks the match totals, blind schedule and dealer before accepting a saved game. It checks competition rules against the event or League fixture. During a payout the browser waits until both the career record and the saved game are ready.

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

### How it fits

Before the flop there are 13 pairs, 78 suited hands and 78 offsuit hands. For each class, `tools/preflop.mjs` counts every combination of 1,225 legal opposing hands and 1,712,304 possible boards per opposing hand. Renaming the suits preserves the winner, so the build scores one representative of each group of equivalent boards. For each board it sorts the remaining two-card hands by strength, counts weaker and tied hands and removes combinations that share a card. All the counts are integers. The build checks all 338 win and split percentages against [Numericana](https://numericana.com/answer/holdem.htm) to three decimal places without any network access.

Each class occupies 19 bytes in bank 0. Two store rounded win and split percentages, with the remainder assigned to losses. The other 17 store whole percentages of equity, counting half of each split before rounding. One column assumes a random hand and one covers a check. Each of five call and raise categories has three columns for tight, typical and loose play. `tools/ranges.mjs` applies the same seven strength groups and weights as the native range model. These are exact counts under a model. The model can still misjudge the player.

The Z80 copies one row into the idle sample buffer at 5B80h. Expert selects a column using public betting and your betting history. Rookie and Regular use the random-hand column with their usual judgement errors. The eight rivals still choose their actions and bet sizes independently. Revealing both hands changes the possible deals, so all-ins retain their own calculation.

On later streets the Z80 shuffles the unseen cards and pairs them at successive offsets on a ring. The first 192 pairs are distinct. Each unseen card appears in almost the same number of pairs. The remaining community cards are drawn without replacement for each trial. This reduces wasted samples and excludes cards held by the CPU or already on the board. The two proposed human cards and the win, loss or split result occupy three bytes per trial in the buffer at 5B80h. Help and the all-in display can reuse that buffer between decisions.

After sampling, fixed code pages in bank 1. In `native/expert.c` each street has a rank grid and a suit grid built from its own board prefix. A four-bit index for each rank allows a pair of ranks to address a byte directly. The game adds small signed scores in log space, then looks up a bounded weight. Two points for a win and one for a split yield weighted equity using only integer arithmetic. This avoids floating-point multiplication per street. At most 192 × 128 × 2 points accumulate, which fits in 16 bits.

Two ranks fit into a byte as a pair of four-bit numbers. The largest valid pair, ace and ace, uses index CCh. Each 256-byte grid therefore has spare space at the end. The later streets use it for suit scores. The opening rank grid is constant. The page at FC00h holds temporary counts.

## Native engine

Pasmo assembles the bootstrap, keyboard, AY interrupt service, paging, random generator and graphics primitives in `native/boot.asm`, and the shared evaluator in `native/rank.asm`. SDCC compiles the rules, betting, strategy and probability simulations into Z80 code. The loader uses the Spectrum ROM's LD-BYTES routine at 0556h. The game then installs its own IM 2 handler. Fixed code handles all paging so no routine switches out its own instructions.

| RAM bank | Purpose |
| --- | --- |
| 0 | Starting hand tables at C000h–CC8Ah, Match Stats and celebration code from CC8Bh, drawing resources at DB00h–E263h, match counters in EFE0h–EFFFh and stack history at F000h–FFFFh |
| 3 | Trophy artwork from C000h, shared drawing resources at DB00h–E263h, achievement checklist, cabinet, trophy presentation and Tracks from E400h |
| 4 | Outs, Help, records and data validation from C000h, shared drawing resources at DB00h–E263h, League and achievement scoring and player data transfers from E400h |
| 1 | Dealing, match scoring, opponents, likelihood tables, table effects and Expert scratch space and three board grids at FC00h–FFFFh |
| 2 | Fixed upper program code, playlist, two additional scores and the current unpacked tune, state, card masks, IM 2 vectors and stack |
| 5 | Standard ULA picture, scratch and saved records, bootstrap and lower program code |
| 6 | Events, all-in display, table key strip, fonts, text renderer, sprites and their backing store, Setup and showdown text |
| 7 | Shadow ULA picture, hand evaluator, Help tabs, packed pictures and music, title animation at FB00h |

### Hand scoring

Each suit has a 13-bit mask with one bit per rank. A bit present in two masks identifies a pair. Further intersections identify trips and quads. Shifting and intersecting successive ranks finds straights, with a separate check for an ace playing low. The evaluator reads all five, six or seven cards once. Simulations compare the resulting category, principal ranks and kickers directly.

Records still use the original [Cactus Kev hand values](https://suffe.cool/poker/evaluator.html) from 1 to 7,462. The evaluator counts how many combinations precede the chosen ranks. For example, if two different ranks have zero-based positions `i < j`, there are `j × (j − 1) / 2` pairs with a lower top rank, and another `i` with the same top rank. Small precomputed binomial coefficients generalise this to more cards. Removing the ranks already used by a pair or trips leaves the legal kickers in the right order. The flush and high-card calculations skip straights. This frees the 45,712 bytes previously reserved for five-card score tables.

The code at DD00h in bank 7 shares the card index at BB00h in fixed RAM with the draw display. The evaluator uses 16 bytes at BBD0h for suit and rank masks. Bank 7 also supplies byte population counts at DB00h, scoring constants at DC00h and the two highest-bit lookups at DFE0h. At showdown, the game puts the best five cards in comparison order and highlights the decisive rank. In a tie it scores the board separately to check whether both players play the board.

### Pictures, Help and event wins

The tape loads a standard 6,912-byte SCREEN$ before the machine code. The loader updates the footer after the main program and each of eight bank blocks. The complete strip stays visible while the game unpacks the ready title with its controls. Returning to the title skips the loader.

The packed table and ready title sit together in bank 7 from E500h and occupy 547 and 4,146 bytes respectively. At build time `tools/pictures.js` chooses literal runs or copies of previously decoded bytes. On the Z80, each group uses up to 64 consecutive LDI instructions to write directly into the hidden picture. No separate unpacking buffer is needed.

The tape builder checks all ten example hands with the independent reference scorer. Help uses 256 bytes at E000h followed by two 512-byte tabs at E100h and E300h in bank 7. The game copies the selected tab to 5B80h before restoring the font bank. The odds counters and sample pool survive the switch. The all-in display can also reuse 88 bytes of this buffer for 44 possible river cards and their outcomes.

Event settings temporarily replace free-play rules. The eight event win counts each stop at 65,535.

### Table colours

The Spectrum stores eight by eight pixels of ink and paper colours in one attribute byte. The renderer reuses the original table bitmap, then changes just the attributes of the cloth, rails, empty spaces and trim before showing a frame. That saves four extra pictures and keeps the card faces intact. The preview uses fixed cards so browsing themes never touches the deck. The game starts on Classic.

### Match history

The native game records a hand once, immediately after settlement. Reopening a result cannot award chips or count a win again. Every chip belongs to one of the two players at this point. Storing just your balance in a two-byte slot lets the game recover the other stack by subtraction. The 4,096-byte buffer reuses the oldest slot when full. Only the start and the settled results go into the graph. No cards or live bets are needed.

On opening the graph, fixed code copies the fonts, text routine and header art from bank 6 to bank 0 through the hidden screen. This keeps the existing lettering without adding another copy to the tape. Moving within a page redraws only the changed columns and balances before flipping the screen. It took six frames (about 120 ms) to move one hand in the browser emulator on both a short and a full page.

### Next-card analysis

`native/outs.c` tries each unseen card with the evaluator in bank 7. It has no need to read the CPU cards, the shuffled deck or the future board. To check whether a stronger hand exists, it tests which ranks and suits an opponent could supply with at most two legal cards. For a straight flush, for instance, any missing card held by the player rules out that run for the opponent. This gives an exact answer for the resulting board without scoring up to 1,035 opposing pairs for every improvement on the Spectrum.

The lists use the idle Help buffer. The live simulation keeps its own cards, counters and sample pool. The player can browse without changing the wager or saved profile.

### Timing and bank switching

The Spectrum's 50 Hz interrupt counts down the decision in game frames. The seconds, partial second and running flag occupy 5B1Ch–5B1Eh. The clock works through long calculations and across the normal frame counter's rollover. If the browser suspends emulation in a background tab, game time stops too. The saved limit uses one byte. Zero and unknown values select Off.

The odds calculation checks the keyboard and clock between samples. After the initial estimate, a timed batch can run for up to 144 samples. A change of second ends the batch early so the clock and odds can share a screen update. Between updates the game can redraw just the four clock cells.

The linker places the code from `native/views.c` and `native/outs.c` together in the VIEWS section. The build checks that the combined code fits below DB00h. On the first visit to one of these screens, fixed code copies the fonts, text renderer and header from bank 6. Later visits reuse that copy. Fixed code also fetches portraits from bank 6 and Help text from bank 7 before returning to bank 4.

### League storage

The loader places League and achievement scoring above the shared drawing resources in bank 4. Loading this code separately keeps a second copy of the drawing resources off the tape. Between matches, `native/league.c` uses the idle Help buffer for the draw and standings. For each round it rests one seat and pairs players at equal distances on either side. Rotating the resting seat gives each pair one fixture. The CPU seats rotate at the start of a season.

The season uses ten bytes. One byte each stores the number of completed rounds, the skill and the seat rotation. Five bytes hold 36 results, one bit per fixture identifying which player won. Two bytes count titles up to 65,535. The game holds your record in the same temporary buffer while it scores the last hand and the other fixtures. It writes your record and the completed round within one frame, so the browser can save them together. It rebuilds the standings from the results.

### Achievement storage

`native/achievements.c` shares the PROGRESS section in bank 4 with League. The checklist uses four bytes, one per page. Each bit represents one row, starting with the lowest bit. The game sets bits at payout. Comparing the bits before and after payout identifies new awards. The highlights last for the current result. The saved game retains eligibility for Expert wins, beating a rival and making a comeback.

`native/collection.c` draws both views from the same saved bits and requirements. The cabinet adds no save fields. At build time, `tools/cabinet.mjs` draws each 32 by 32 pixel award in 16 tiles. Each tile stores its own colour and an index into 199 shared eight-byte patterns. The game expands one award at a time. Eight awards share one locked silhouette. Two tape blocks carry the artwork and display code. Bank 3 shares memory access with the Spectrum display, so the build prepares the header and footer strips in advance to save time drawing letters. On the first visit, the game copies the fonts, text renderer and rainbow into the space between the two blocks via the hidden screen. It copies directly from bank 6 after a hand or from bank 4 in Records.

### Trophy animation

`tools/trophy.mjs` draws the 96 by 96 pixel cup and six poses for each ribbon when building the tape. The Z80 draws the cup once. For each of 16 pictures, `native/trophy.c` updates the glint, both ribbons and 20 pieces of confetti. The confetti follows fixed paths and uses no random numbers from the game.

The presentation shares the cabinet’s fonts and screen switching in bank 3. The last picture stays visible while the game draws the result. At 50 frames per second the ceremony was visible for 101 frames on event wins and 105 on League titles, including this final redraw.

### RAM budget for v35 and v36

The tape builder measures free space in bytes. It excludes the stack, display buffers, interrupt vectors and holes inside lookup tables.

| Region | v34 | v35 and v36 |
| --- | ---: | ---: |
| Bank 0 | 3,585 | 470 |
| Bank 3 | 1,216 | 3,556 |
| Bank 4 | 1,480 | 1,343 |
| Fixed program | 262 | 383 |
| Opponents, match code and effects | 717 | 939 |
| Events | 103 | 356 |
| Setup and showdown | 227 | 227 |
| Space beside banked tables and pictures | 1,028 | 1,028 |
| Smaller gaps and reserved format padding | 646 | 604 |
| **Total spare** | **9,264** | **8,906** |

The saved game takes 38 bytes beside the personal record, leaving 333 bytes there. Sharing award patterns recovers 2,340 bytes after accounting for the drawing code. The overall cost of v35 is 358 bytes.

The first eight rows account for 8,302 spare bytes. The Z80 maps one bank into the upper 16 KiB at a time. Bank 0 has 158 bytes free below the drawing resources and 312 bytes above. The loader moves the resume code above those resources before the first deal. It travels in the same block as the graph code so the tape needs no extra block or padding.

The rainbow now follows the text renderer. Banks 0, 3 and 4 stop copying there, leaving the chip tiles, small cup and card backs in bank 6. This saves 412 bytes in each bank and can bring up the first trophy picture one frame sooner.

Until the hands are revealed each seat can use only its own two cards and the public board. The physical deck count is 48 minus the board size. The unseen set includes the two unknown hole cards. There are no burns. On the flop and turn the live estimate refines in batches until the player acts or 16,384 deals are sampled. On the river, a shuffled ring of 45 cards with offsets 1 through 22 covers all 990 unordered pairs once, without favouring low ranks in the early samples. With both hands exposed on the turn the 44 possible rivers are enumerated exactly. Other earlier all-in estimates use sampling. Percentages are rounded, and a draw completing need not win.

## Display and host

`native/title.asm` runs a 400-frame loop while the title waits for a key. The shine changes only the colours of the top three rows. Each glint uses four sizes of star and restores the original chip cell. After roughly three seconds the title rests for five seconds. Returning starts the sequence again. Keyboard scans and music continue every frame.

Text uses pixel coordinates anywhere in the 256 by 192 bitmap. `tools/tiles.js` defines two original fonts, drawn separately at seven and five pixels high. Each character has eight bytes, starting with the distance to the next letter. A narrow I leaves room for a wider W, while equal-width digits keep the counters aligned. Ten has a separate two-digit design for its card tile and a rotated version for the opposite corner.

The Z80 routine in `native/type.asm` measures a line by adding those distances. It shifts each scanline of a letter across one or two screen bytes and combines the bits with OR so adjacent letters can share a byte. As OR can only set pixels, the game clears a changing strip before drawing new text. The routine follows the Spectrum's interleaved screen addresses when a letter crosses a scanline group. The two 512-byte fonts start at DB00h and DD00h in bank 6.

The build reads Rex, Ace, Ruby and Duke from `art/portraits.scr` and Pearl, Spike, Tess and Ivy from `art/opponents.scr`. The three columns show neutral, pleased and disappointed faces. The eight neutral 32×32 portraits occupy D680h–DAFFh in bank 6. Only the four central cells change with the result, so each reaction needs 36 bytes. All 16 patches fit into the 576 bytes at E444h previously occupied by four neutral portraits. The round dealer marker occupies the last four cells at FFDCh.

The five additional poses in `native/effects.c` replace individual rows inside each face while preserving the colour attributes. Spike's eyes extend one scanline lower, so the game mirrors an extra row of cells for him. Idle movements use the frame clock. With odds enabled, the game can continue sampling while the eyes move. The poses never consume random numbers.

The build generates the intermediate turning surfaces with `tools/turn.mjs`. A turn starts with a patterned back, narrows to an edge, then widens to show the face. The face uses the same rank tiles, pips and suit colours as a fully open card. For movement on a stable table, a small Z80 routine at the jump entry 6067h mirrors just the changed rectangle at vertical blank. This saves a full-screen copy at each step. The opening deal also reuses the table that has just been drawn for the action prompt.

After scoring, `selectFive` matches each of the five ordered ranks to an unused card. Searching community cards first resolves interchangeable ranks consistently. A flush or straight flush restricts the search to the qualifying suit. The two seven-bit selections are used only for display. The existing evaluator determines the winner and payout.

`native/celebrate.c` uses the same selection and ordered ranks to change only the border colours of the relevant cards. This keeps a duplicate rank in the wrong suit out of a straight flush. The royal flush saves eight cells of the table rail on the stack, then restores their pixels and colours before payout. Bank 0 has room for the animation and already supports displaying a frame and switching back to its own code. Only the short check and call need fixed memory.

Each chip tower uses five pairs of graphic tiles from E268h, just beyond the rainbow. In `native/chips.c`, five steps of binary division compute a stack's share of the starting total on a 32-step scale. Doubling a remainder smaller than 19,998 fits in 16 bits, so no wide multiply is needed.

One attribute byte controls all 64 pixels in each 8 by 8 cell. All artwork is encoded into legal Spectrum cells before it enters the tape. A moving sprite saves the eight scanlines and the attribute of every cell it covers. Restoring those cells removes the sprite without leaving recoloured neighbours. During a split, each chip sprite uses its own 18-byte patch in the buffer normally used by a flying card. The Z80 prepares both positions before each screen swap so both shares travel in the same frame. During edits, the ULA shows bank 7. At a frame interrupt the complete bank 5 picture becomes visible while it is copied to 7. A later interrupt selects 7 again. An interrupted copy can never show through.

The browser has a dedicated Z80 and RAM/port model, with a fast loader for the supplied blocks, a 256 by 192 picture inside a 320 by 240 raster, keyboard matrix, frame interrupts, approximate contention and AY tone channels. The canvas clips the hardware border and scales the complete 256 by 192 active picture to the largest centred 4:3 rectangle that fits the tab. Pixelated rendering preserves the sharp edges of the original artwork. This is a purpose-built emulator with no embedded ROM. It models the hardware used by this program. The browser does not calculate odds, choose actions or draw any extra game elements. The browser rolls off the sharp upper harmonics of an ideal square wave with a 1.3 kHz low-pass filter.

The byte at 5B13h identifies the current keyboard group. Bit 6 adds the Outs button to an eligible table prompt. The web keypad mirrors that group and feeds taps through the same keyboard matrix as physical keys. Letter and number taps wait for the preceding key to be consumed by the interrupt handler. The game only writes the group byte, except to re-use its own setting during live odds. It never requires a response from a browser.

The title uses the same 6,912-byte ULA format as gameplay. Its illustration uses solid inks on black, with a two-colour exception for the heart. The build step draws the lettering at native resolution and corrects mixed-colour cells at contact points between objects. The packed background in bank 7 supplies the table rail and dividers. The status bands, labels and action keys are drawn in Z80 code.

## Sound effects

Press W in Setup to switch Sound FX on or off independently of Music. Each hand starts with a short riffle. Each card swishes as it flies. Chips make two soft taps as they move into the pot or back to a stack. The second tap is quieter. These sounds alternate between two versions without using cards or drawing random numbers. An ordinary hand win ends with a short, gentle tone.

Four of a kind chimes twice with the flashes. A straight flush plays a rising note for each highlighted card and a royal flush has its own longer notes. These cues follow the same rules as the animations. Winning a match adds a short flourish, including in an intermediate round or a League fixture. Winning a trophy brings a longer fanfare during the ceremony, even if you shared first place or lost the last fixture. You can play on as soon as the controls appear. A new sound can interrupt the previous one.

The Spectrum plays the pitch and volume pairs in `native/sound.c` at 50 frames per second. The effects stay in fixed memory so the interrupt can read them while the game switches banks. A single Z80 instruction sets the address of the next effect, keeping the interrupt from reading half of a new address.

## Native AY playlist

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

The interrupt routine in `native/tune.asm` reads one melody byte and one accompaniment byte per eighth note. Channel A plays the syncopated tune. The melody uses six bits for pitch, leaving two bits to add a grace note from above or below, or to strike the note again halfway through the step. This gives the tune sixteenth-note accents without doubling the score size.

Channel B alternates bass notes with the bottom note of a two-note chord. Channel C adds the top note unless a sound effect needs it. That keeps the melody and rhythm audible during play and celebrations. The six tunes share three volume curves. Each tune has a 256-step score. When the eight-bit step counter wraps, the player waits for the final note to finish before loading the next tune.

The first score lives in `native/rags.asm`. In bank 2, `native/playlist.asm` holds the other two rags and the playback tables at B300h through B7FBh. Each of the six tunes has 32 bars.

The tape builder finds matching eight-step bars in `native/songs.asm` and stores each once. The three new tunes take 848 bytes in bank 7, including their bar lists. When the selection changes, fixed code expands the required tune into one 512-byte slot at B100h. The interrupt can then play every note while the game switches banks. Keyboard scans and sound effects continue during the copy.

## Build and test

### Release checks

Every branch push starts [Regression](https://github.com/vince-hardwick/heads-up-hold-em-128k/actions/workflows/regression.yml). GitHub rebuilds the game on Linux, checks the 8 KiB RAM reserve, runs the game tests and compares earlier releases. The rebuilt TAP, test symbols, browser emulator and licence file must match the commit. Open the failed step in the run log to see what changed.

1. Complete local testing and two independent reviews, one against project standards and one against the agreed specification. Push the candidate commit to `main` without a version tag.
2. In **Actions → Regression**, choose **Run workflow** on `main`. This extended run includes the standard checks, every five-card hand, six- and seven-card rank patterns and the opening strategy comparisons.
3. Before tagging or publishing, verify that **Standard regression** and **Extended regression** both passed for the exact commit you intend to release. Check the TAP checksum in **Check generated files against the commit** against the file you will distribute. If the candidate changes, repeat the checks on the new commit.

The workflow has read-only access. Tagging and publication remain manual. Keep the ROM cassette tests, independent 128K Tape Loader check and local browser checks in the release process. Verify the live game after publication.

### Local build

Use Node.js 22 or later and `npm ci`. On Windows, use WSL or another POSIX shell for the native build. Use `npm start` to play locally from the checked-in files without installing any dependencies. The checked-in tape can be played without a compiler. Rebuilding the native binary also requires Pasmo 0.5.3, SDCC 4.5.0 and makebin on PATH.

```sh
npm ci
npm run tape
npm run build
npm test
```

Serve `dist/` as static files. The emulator, tape, HTML, stylesheet and emulator licences ship together. The web build uses the same tape as a physical Spectrum. For a new release, update the version query in `dist/index.html` and `src/browser.js` together before rebuilding. The test harness uses symbols produced by the tape build and a reference scorer excluded from the web bundle. Tests cover both fonts at all eight horizontal offsets, both orientations of 10, all 7,462 hand values, seven-card comparisons, exact river totals, hidden information, live draw messages in screen RAM, keyboard play, keypad group transitions, payout frames for wins, folds, all-ins and splits, 10,368 frames of music including track changes, mute, resume and effects priority, saved records, bank flips and writes to the displayed ULA page.

`title-test.mjs` checks the loading strip between blocks, the moving highlight, each chip glint, exact restoration, repetition and immediate keyboard response. The comparison suite checks the ready picture, a saved profile, 480 frames of title music and animation, payouts and competition results against v34. It accounts for the Resume and Title labels and checks all four cabinet pages with every award locked and every award earned.

`sound-test.mjs` checks the AY output against the visible card, chip and celebration frames. It covers variations, match and trophy fanfares, exclusions, return visits, muted effects and uninterrupted melody and bass.

`tracks-test.mjs` checks all six loops, the new lead pitches against the written scores, the free-play rotation, previews, cancellation, saved choices, all eight events and League play. It also checks the memory limit on the shared artwork copies.

The theme suite in `themes-test.mjs` loads the tape in the emulator and checks the colour cells on both dividers, card faces, the saved byte, cancellation, a live hand and event play.

`resume-test.mjs` checks restored stacks, blinds, graph and totals across restarts, replacement prompts, awards, every event and a League fixture.

`data-test.mjs` checks the Data controls, the standard TAP layout, preview, confirmation, cancellation and rejection of damaged or incompatible files. To exercise the cassette routines too, set `SPECTRUM_ROM` to the path of your local 128K machine’s 16 KiB BASIC ROM (128-1) before running `npm test`. The optional test decodes recorded pulses, plays them back, tests interrupted transfers and loads browser data through the ROM.

`player-test.mjs` checks the default name, renaming, portrait changes, reloading, lifetime totals, access to achievements and trophies, and that a paid hand leaves the spare space after the record alone.

The table suite in `table-test.mjs` checks both seats and all 24 character states, including split pots, each possible chip value under five stack settings, and each step of the growing pot. It compares every animation frame and the restored screen with the expected bitmap and attributes.

The motion suite in `motion-test.mjs` captures the visible screen at each swap. It checks every portrait in both seats, hidden cards on folds, matching thinking poses with different hole cards, the card turns, the all-in reactions and a return from Help. It also checks all three celebrations, an early Space press and returning to a paid hand from Help, Achievements, Match Stats and Records. The showdown tests independently enumerate all 21 five-card subsets per player to check which physical cards have gold borders.

The Expert suite in `expert-test.mjs` intercepts memory reads during a decision, guards the human hole cards, private score, future board and undealt pack, and verifies how the same samples are reweighted. It tests bet sizes, draw classification, traps, turn plans, saved tendencies and short stacks.

The Match Stats suite in `stats-test.mjs` checks payouts, hand navigation, long matches, reset behaviour and hidden cards. The tape builder checks that the code and data fit the regions listed in the [native engine](#native-engine) table.

`outs-test.mjs` independently scores five-card subsets and checks every legal opposing pair for each improvement in its test deals. It also verifies the ranks, suit graphics, risk labels, page navigation, privacy and return to play on the emulated Spectrum.

The event suite in `events-test.mjs` drives all eight events, including victory, defeat, retry, mid-match confirmation, blind increases and repeat wins. It checks the three bet shortcuts and all 24 opponent and skill combinations. An independent five-card scorer checks the exact winning rivers, with assertions on the actual animated bar, every card tile, colour and suit, and the Flying Blind lock.

`timer-test.mjs` checks every time limit, the last legal input frame, automatic checks and folds, chip balances, both bet editors, pauses, all eight events and saved settings. It compares odds sampling with the clock on and off on the same flop. The comparison with v16 excludes the new Timer cells in Setup, which this suite checks directly.

`achievements-test.mjs` checks wins against an independent hand scorer, the exact comeback threshold, changes of opponent, streaks and the checklist on the Spectrum screen. The event and League suites also check their own awards.

`cabinet-test.mjs` reads the Spectrum picture for all 32 unlocks, checks new awards and navigation, and guards against reading private cards while browsing.

`league-test.mjs` reads the fixtures from the Spectrum picture, checks all 36 pairings and verifies every table against a separate list of defeated opponents. It sets up the last call in each match, independently scores both hands in every simulated showdown and checks byes, shared places, titles, restarts, retained titles and return to play.

The event and League suites capture the trophy pictures on the emulated display. They check the captions and timing, the moving glint, ribbons and confetti, late input, saved records and returning from Graph or Fixtures. The League tests include a shared title after losing the last match and a shared first place involving only computer players.

The [release checks](#release-checks) require both tests below on GitHub. You can also run them locally against the actual Z80 tape.

- `npm run test:exhaustive` scores all 2,598,960 five-card combinations and 107,068 six- and seven-card cases against an independent scorer. The latter cover every legal rank multiset with mixed suits, plus a flush variant where possible.
- `npm run test:compare` uses v16, v24 and v26 through v34 from local Git history. It compares v34 and the current game over 12 controlled payouts, seven competition results and 48 computer decisions. It checks hidden cards on folds, pictures, timings, chip balances and the equivalent fields in both records. Only the tests read four-player records. Earlier releases provide additional checks for the original playlist over 10,368 frames, the title artwork, menus, achievements, celebrations and trophies. The suite also compares 500 repeatable deals for each hand length. Standalone routines use the same starting raster phase with interrupts off. Input timings include interrupts and display swaps.

After building the tape, run `npm run test:compare -- --openings` with the v20 tag available. This compares the opening decision routine for one fixed seed per class at each level against the full counts, with no betting history. These are mean absolute errors in percentage points before deliberate judgement errors, and mean emulated times without interrupts. The thinking pose still lasts at least 22 frames (about 440 ms).

| Level | v20 error | v21 error | v20 time | v21 time |
| --- | ---: | ---: | ---: | ---: |
| Rookie | 7.149 | 0.249 | 143.4 ms | 6.7 ms |
| Regular | 3.967 | 0.249 | 380.3 ms | 6.5 ms |
| Expert | 2.667 | 0.249 | 892.0 ms | 7.4 ms |

The Expert suite checks the 169 rounded equities across all 2,652 ordered deals. For an independent check of all 2,873 range entries, download [Daniel Felipe Montenegro's matchup matrix](https://github.com/dafmontenegro/holdem-preflop-equity/blob/8c4b5b86fce565acdb8f89bdc4540ca6d88bf2c5/web/headsup-matrix.json) and run `node expert-test.mjs path/to/headsup-matrix.json`. It weights the published matchups by the number of legal card combinations and the native likelihoods. The maximum observed difference was 0.500 percentage points rounded to three decimals.

Earlier release verification also used JSSpeccy 3.2.0 with its Spectrum 128K ROMs, both fast loads and playback of standard tape pulses with ROM load traps disabled. No emulator ROMs are included in this project. Physical hardware remains untested.
