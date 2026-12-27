# Heads Up Hold 'Em 128K

Heads-up Texas Hold’em for virtual chips on a ZX Spectrum 128K. The web page runs the same tape that loads on an emulator. All poker logic, graphics, keyboard scanning and sound commands execute as Z80 instructions.

## Play

On a Spectrum emulator, select the original ZX Spectrum 128K, mount `dist/HeadsUpHoldEm128K.tap` and choose Tape Loader. Start tape playback if required. On a physical machine, use a TAP player or a standard-speed TAP to audio conversion and the EAR input. The title picture arrives before the remaining banks. Wait for the tape to finish before pressing a key. The BASIC loader needs paging enabled. The three tape headers read `HEADS UP`, `HOLD 'EM` and `128K` in order.

On touch devices and narrow tabs, tap the keys below the picture in portrait or alongside it in landscape. The keypad follows the active native prompt, including amounts and player names. Tap R to choose a raise, then N for an exact total. Confirm the typed amount, then confirm the bet. The larger desktop layout retains the keyboard-only view.

| Key | Function |
| --- | --- |
| Space | Deal, advance a hand or leave a secondary screen |
| G on the title or setup screen | Open game modes and see this profile’s event wins |
| S during an event | See the current round, resume or quit |
| T in Setup or Event pause | Return to the title. Y confirms and N cancels. |
| S in free play | Set player profile, name, portraits, chip stacks, blind levels, doubling interval, difficulty, AY audio, tips and suit colours |
| H | Open the hand rankings, tie-breaks and controls |
| L | See the leaderboard, then use 1 through 4 for a player's records |
| C | Check or call |
| F | Fold when facing a bet |
| R | Open the bet or raise editor |
| 1, 2, 3 in the editor | One third, half or three quarters of the pot |
| M, P, A, N in the editor | Minimum, pot, maximum effective commitment or typed amount |
| O, I in the editor | Decrease or increase by one big blind |
| Enter, Space in the editor | Confirm or cancel |
| B | Toggle Show Odds, including draw targets |
| M at the table | Toggle music |

A raise is the total amount you are committing for this betting round. The game works out the pot after you call, rounds the chosen fraction down to whole chips and adds it to the current high bet. If you face 20 with 10 already in and a pot of 30, three quarters of the pot raises to 50. The minimum legal raise and the shorter stack limit every preset. You can fine-tune the amount before confirming.

## Game modes

Press **G** at the title or in setup, then pick a number to preview the stacks, blind schedule and opponent. Enter starts the event. Space goes back. Starting an event during a live match requires confirmation. **S** pauses the event to show the rules or progress. Space resumes and X asks to quit to the modes menu.

To return directly to the title screen, press **S** during a match or event, then **T**. Press **Y** to end the match or event, or **N** to stay in the menu. On touch devices, use **Setup** or **Event**, then **Title**. Completed results, saved settings and profiles remain intact. Dealing from the title starts a fresh match.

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

Four-round events start each match with fresh stacks. A loss ends the run. Space after a match shows the next opponent or the final result. Enter advances, retries or replays. Each profile keeps a win count for each event on the G screen. Every match also contributes to the usual statistics. An unfinished run lasts for the current session. In an emulator, use a snapshot to save mid-run.

## Help at the table

Press H at the title, during your turn or after a hand. The guide opens on **1 Hands**, with the strongest hand at the top. Every row has an example in your suit colours. **2 Ties** explains kickers, split pots and the ace-low straight. **3 Keys** shows the controls and odds information. The same choices are on the touch keypad.

Space returns to your hand or result. During play the cards, pot and current odds samples are preserved. When you open Help from the title, Space deals the first hand.

## Reading the table

The highlighted name shows whose turn it is. BET under a name shows the total that seat has put in this betting round. CALL shows the additional cost to you. If you have committed 20 and the CPU raises to 60, the action line offers CALL 40.

STACK is the amount left to bet. The CPU's pink chips and your cyan chips use the same scale as the gold chips beside the board. Blinds, bets, calls and raises slide into the pot. The pot counter updates on arrival. One moving sprite represents the whole transfer. The stationary towers have 32 steps across the total chips in the match, rounded to the nearest step. Even a single remaining chip is visible. The numbers are exact.

Both faces stay neutral during play, even when players are all in. Once a hand ends, the winner smiles and the loser looks disappointed. Split pots leave both faces neutral. Uncalled bets return to the bettor before the payout. The gold chips then slide out to the winner. A split sends two equal shares to opposite seats at the same time. The stack displays update on arrival and PAID shows the total awarded. Returning from Help or Records keeps this final view.

With Show Odds on, EST counts the deals sampled so far. EXACT means all possibilities have been checked. DECK counts the remaining physical cards and UNSEEN includes the two hidden CPU cards. When both hands are exposed the counts coincide and only DECK is shown.

With Show Odds on, an all-in before the river shows your chance in cyan, a split in gold and the opponent in pink. Chances before the turn are estimates. With both hands exposed and four cards on the board, the game scores every remaining card. It lists the exact winning rivers for the player with fewer ways to win, or for you on equal chances. Split cards do not count as wins. The game pauses before dealing the last card. A win from a starting chance of 10% or lower gets a brief long-shot reaction.

At showdown each row gives the hand category and best five ranks in comparison order. A custom 10 fits both digits into the same space as one face card rank. The gold highlight marks the winning category or the first rank that breaks a tie. A five-high straight shows the ace last. On a split, the explanation distinguishes playing the board from making equally strong hands using hole cards.

## Game setup

Press S to open setup. The number next to your name identifies your profile. All four profiles keep their own records, name and portrait. The main screen shows current settings and the actions available for the current match.

| Key | Setting |
| --- | --- |
| 1, 2 | Cycle profiles or rename the selected profile |
| 3, 4 | Change your portrait or the CPU character |
| 5 | Cycle Rookie, Regular and Expert |
| 6 | Select 5/10, 10/20, 25/50 or 50/100 blinds. A sets the big blind to twice the small blind. Use 5 and 6 to enter each amount separately. |
| 7 | Start with 500, 1,000, 2,000 or 5,000 chips each. A sets both stacks to a custom amount. Use 5 and 6 for separate amounts. |
| 8 | Set the number of hands between blind increases (0 to 999) |
| 9 | Choose Classic, 4-Colour, Mono or Red/Blue. Use R, T, Y and U to adjust individual suits. |
| Q, W, E | Toggle music, sound effects and Show Odds independently |

In the three preset menus, select a preset with 1 to 4. Enter applies the preview and Space cancels. Enter on the main setup screen starts or resumes play. When a match is in progress, N offers a restart. Changes to profile, blinds, stacks or doubling interval need a new match. Declining the restart keeps the original match and retains your appearance, sound and odds preferences.

Numeric fields accept digits, D to erase and Enter to accept. Player names use up to six letters and 0 to erase. Blind increases double both blinds after the chosen number of completed hands. Set the interval to zero to keep the blinds fixed. The dealer posts the small blind and acts first preflop. Only the shorter stack can be put at risk. Uncalled amounts return to their owner.

Records are kept per player slot. The board sorts by match wins and then by hands won. VPIP measures hands where the player voluntarily invested chips before the flop. PFR measures hands where they raised before the flop. Best hand is the strongest five-card hand reached, including a hand later folded. A lower Kev rank is stronger. Bad beats record the largest outright win chance above 50% that was lost, at the all-in decision or before the river for an ordinary showdown. Lucky wins reverse the two seats.

The browser stores the 512-byte region at 5E00h in local storage. The native game reads and updates the records itself. Clearing site data removes them. An emulator snapshot can preserve the complete game across power cycles. The original tape contains a clean start.

## Opponents

Use 4 in setup to pick an opponent in free play. Rex plays fewer hands and bets big with strong cards. Ace balances bluffs and value bets. Ruby contests more pots and tries to steal the blinds. Duke slow-plays strong hands and sets up check-raises. Skill is separate from personality, so each style is available on all three levels.

## Playing against Expert

Press S and use 5 to select Expert. The three levels still sample 32, 96 and 192 deals respectively. Rookie and Regular add more uncertainty to each estimate and use simpler decisions. Show Odds still measures the player's chances against a random legal holding.

Expert uses a range, a set of possible hands with different likelihoods. A preflop re-raise gives more weight to strong starting hands. A big call on a two-suit flop can also give weight to a flush draw. A later card can complete that draw, but the flop call is always evaluated using only the flop. A check leaves some room for slow play. A raise leaves some room for a bluff.

Each player slot retains its own observations. Alongside VPIP and PFR, the game counts postflop aggression, folds when facing a CPU bet, attacks after a CPU check and river bets revealed with high card or just a pair on the board. That last statistic is a proxy for bluffing. Intent cannot be observed. Folded hands provide no private card evidence. The new counters update on completed hands at every level and influence Expert only. They occupy 32 previously unused bytes in the saved area. Each pair of counters halves after 160 opportunities so the model can adapt as play changes.

Expert considers draw quality, blockers, position and the effective stack left after calling. It can induce a bet on a dry board, check-raise, slow-play, semi-bluff, bet again when the next card is threatening or abandon a missed draw. Bet sizes range from a third of the pot to an effective all-in. The opponent uses approximate likelihoods and a short plan across betting rounds. It can misread a line or lose a hand.

### How it fits

The Z80 shuffles the unseen cards and pairs them at successive offsets on a ring. The first 192 pairs are distinct. Each unseen card appears in almost the same number of pairs. The remaining community cards are drawn without replacement for each trial. This reduces wasted samples and excludes cards held by the CPU or already on the board. The two proposed human cards and the win, loss or split result occupy three bytes per trial in the evaluator's idle scratch space.

After sampling, fixed code pages in bank 1. In `native/expert.c` each street has a rank grid and a suit grid built from its own board prefix. A four-bit index for each rank allows a pair of ranks to address a byte directly. The game adds small signed scores in log space, then looks up a bounded weight. Two points for a win and one for a split yield weighted equity using only integer arithmetic. This avoids floating-point multiplication per street. At most 192 × 128 × 2 points accumulate, which fits in 16 bits.

To free bank 1, the loader stores the flush table in the gaps of the ordinary rank table. A five-card hand sets at most five bits in a 13-bit rank mask. A flush necessarily has five distinct ranks, so inverting those 13 bits sets eight. The two sets of addresses cannot overlap. The evaluator still reads an exact score in one lookup.


## Native engine

Pasmo assembles the bootstrap, keyboard and AY interrupt service, paging, card evaluator, random generator and graphics primitives in `native/boot.asm`. SDCC compiles `native/main.c` into Z80 code including the rules, betting, strategy and probability simulations. No calls into a host language are made. The loader uses the Spectrum ROM's LD-BYTES routine at 0556h. The game then owns the machine and installs its own IM 2 handler.

| RAM bank | Purpose |
| --- | --- |
| 0 | Interleaved ordinary and flush ranks using the 13-bit complement for flushes |
| 1 | Dealing, match scoring, opponent logic, likelihood tables, rank and suit grids |
| 2 | Fixed upper program code, playlist and two additional scores, state, IM 2 vectors and stack |
| 3 and 4 | Two sorted tables of 2,444 prime products and 16-bit scores each. The end of bank 3 holds the three Help tabs. The end of bank 4 holds the compressed table background. |
| 5 | Standard ULA picture, scratch and saved records, bootstrap and lower program code |
| 6 | Event screens, all-in display, two bitmap fonts, text renderer, suit glyphs, characters, card backs, chip sprites, a buffer for covered cells, setup menus and showdown text |
| 7 | Packed startup data, shadow ULA picture, high-bit and rank-mask tables for simulations |

The game caches the 6,912-byte loading picture once at startup. The bitmap occupies 5,120 bytes in bank 1 (E700h–FAFFh) and 1,024 in bank 6 (D700h–DAFFh). Its 768 colour attributes reuse space in bank 7 (DD00h–DFFFh) after the loader has built the rank tables. Returning to the title restores those blocks into the hidden screen in bank 5 before the normal screen swap. This avoids storing a second copy on tape. The main loop handles the return so repeated visits to the title consume no extra stack space.

The original 6,912-byte table picture has long runs of repeated bytes. Encoding each run as a count and a byte reduces it to 1,008 bytes including the literal sections. The Z80 expands it straight into the hidden screen. This frees C000h to DAFFh in bank 6 for the new screens. Fixed RAM handles all paging so no routine switches out its own code.

Event settings temporarily replace free-play rules without overwriting them. Eight 16-bit counters per seat follow the original 364 bytes of settings, records and tendencies. Each counter stops at 65,535. The browser still saves the same 512 bytes. During the all-in display the evaluator is idle, so the 44 card and outcome pairs can reuse 88 bytes of its workspace.

The setup screens in `native/setup.c` compile into the MENU section at E780h in bank 6, above the sprite buffer. Keeping the menu with the graphics leaves more room for gameplay code in fixed RAM. The screen swap runs in fixed RAM and restores bank 6 before control returns to the menu. The tape builder checks the section boundaries. Presets store the same underlying amounts and colours as custom selections, so the saved record layout remains compatible with earlier versions.

The showdown evaluator implements [Cactus Kev’s five-card method](https://suffe.cool/poker/evaluator.html). Distinct ranks have a unique bit mask. Repeated ranks need their multiplicities, so a prime per rank gives an order-independent product. The Z80 searches the banked product tables and keeps the lowest score across all 21 five-card subsets at showdown. Build tools generate the tables from rank multisets.

The tape builder checks all ten example hands against the five-card evaluator. Each Help tab occupies 512 bytes starting at FA00h, FC00h or FE00h in bank 3. The evaluator is idle while Help is open, so the Z80 can copy the selected tab into the evaluator's temporary buffer at 5B80h. This frees the bank window for the font and suit graphics in bank 6. The odds counters and the sample pool live elsewhere and survive the switch.

Once Kev has settled the pot, the Z80 reuses the simulation evaluator to put each five-card hand in comparison order. It expands paired ranks before kickers and compares the two rows from left to right. On a tie, one more Kev evaluation of the five community cards identifies a shared board hand. Only then does the program page in the text formatter in `native/showdown.c`. Keeping that code in bank 6 means it can draw using the font in the same bank without switching out its own instructions.

For repeated simulation, the Z80 compares seven cards in one pass over four suit masks. Pair, trip and quad masks come from intersections. Bank 7 supplies population counts and straight highs. This avoids up to 42 five-card evaluations per trial. A native assembly loop builds suit masks with the card lookup page at BB00h. Bank 7 remains accessible to the fast comparator throughout the sampling pass.

Until the hands are revealed each seat can use only its own two cards and the public board. The physical deck count is 48 minus the board size. The unseen set includes the two unknown hole cards. There are no burns. The live estimate refines in batches until the player acts or 16,384 deals are sampled. On the river, a shuffled ring of 45 cards with offsets 1 through 22 covers all 990 unordered pairs once, without favouring low ranks in the early samples. With both hands exposed on the turn the 44 possible rivers are enumerated exactly. Other earlier all-in estimates use sampling. Percentages are rounded, and a draw completing need not win.

## Display and host

Text uses pixel coordinates anywhere in the 256 by 192 bitmap. `tools/tiles.js` defines two original fonts, drawn separately at seven and five pixels high. Each character has eight bytes, starting with the distance to the next letter. A narrow I leaves room for a wider W, while equal-width digits keep the counters aligned. Ten has a separate two-digit design for its card tile and a rotated version for the opposite corner.

The Z80 routine in `native/type.asm` measures a line by adding those distances. It shifts each scanline of a letter across one or two screen bytes and combines the bits with OR so adjacent letters can share a byte. As OR can only set pixels, the game clears a changing strip before drawing new text. The routine follows the Spectrum's interleaved screen addresses when a letter crosses a scanline group. The two 512-byte fonts start at DB00h and DD00h in bank 6. The bootstrap creates the high-bit table directly in bank 7 to make space.

The build reads the 32×32 portraits of Rex, Ace, Ruby and Duke directly from `art/portraits.scr`. The three columns show neutral, pleased and disappointed faces. Only the four central cells change, so the surrounding artwork and every colour attribute stay fixed. The eight reactions retain the existing 3×2 sprite layout in bank 6 at FE50h (432 bytes). The rightmost column repeats the original cells.

Each chip tower uses five pairs of graphic tiles from E240h, just beyond the text renderer. In `native/chips.c`, five steps of binary division compute a stack's share of the starting total on a 32-step scale. Doubling a remainder smaller than 19,998 fits in 16 bits, so no wide multiply is needed.

One attribute byte controls all 64 pixels in each 8 by 8 cell. All artwork is encoded into legal Spectrum cells before it enters the tape. A moving sprite saves the eight scanlines and the attribute of every cell it covers. Restoring those cells removes the sprite without leaving recoloured neighbours. During a split, each chip sprite uses its own 18-byte patch in the buffer normally used by a flying card. The Z80 prepares both positions before each screen swap so both shares travel in the same frame. During edits, the ULA shows bank 7. At a frame interrupt the complete bank 5 picture becomes visible while it is copied to 7. A later interrupt selects 7 again. An interrupted copy can never show through.

The browser has a dedicated Z80 and RAM/port model, with a fast loader for the supplied blocks, a 256 by 192 picture inside a 320 by 240 raster, keyboard matrix, frame interrupts, approximate contention and AY tone channels. The canvas clips the hardware border and scales the complete 256 by 192 active picture to the largest centred 4:3 rectangle that fits the tab. Pixelated rendering preserves the sharp edges of the original artwork. This is a purpose-built emulator with no embedded ROM. It models the hardware used by this program. The browser does not calculate odds, choose actions or draw any extra game elements. The browser rolls off the sharp upper harmonics of an ideal square wave with a 1.3 kHz low-pass filter.

The byte at 5B13h identifies which keyboard group is useful. The web keypad mirrors that group and feeds taps through the same keyboard matrix as physical keys. Letter and number taps wait for the preceding key to be consumed by the interrupt handler. The game only writes the group byte, except to re-use its own setting during live odds. It never requires a response from a browser.

The title uses the same 6,912-byte ULA format as gameplay. Its illustration uses solid inks on black, with a two-colour exception for the heart. The build step draws the lettering at native resolution and corrects mixed-colour cells at contact points between objects. The frame background in bank 6 supplies the table rail and dividers. The status bands, labels and action keys are drawn in Z80 code.

## Native AY playlist

Turn music on with Q in Setup or M at the table. The three original 32-bar rags play in sequence for about 3 minutes 27 seconds. Dealing a new hand leaves the music running. Muting preserves the next step for when you turn it back on.

| Tune | Key | Frames per pair of eighth notes | Tempo | Length |
| --- | --- | --- | --- | --- |
| The Cut Card Rag | C major | 14 + 13 | 111 BPM | 69 s |
| Double or Nothing | G major | 12 + 12 | 125 BPM | 61 s |
| Velvet Table | F major | 15 + 15 | 100 BPM | 77 s |

The interrupt routine in `native/tune.asm` reads one melody byte and one accompaniment byte per eighth note. Channel A plays the syncopated tune. The melody uses six bits for pitch, leaving two bits to add a grace note from above or below, or to strike the note again halfway through the step. This gives the tune sixteenth-note accents without doubling the score size.

Channel B alternates bass notes with the bottom note of a two-note chord. Channel C adds the top note unless a card or chip sound needs it. That keeps the rhythm audible during deals and payouts. Each tune has a distinct volume curve and a 256-step score. When the eight-bit step counter wraps, the player waits for the final note to finish before loading the next tune.

The first score lives in `native/rags.asm`. In bank 2, `native/playlist.asm` holds the two other scores (1,024 bytes) and the playlist, pitches, chords and volume curves (210 bytes). These use B300h through B7D1h, so the interrupt can play music while the game switches banks. The tape builder checks the score lengths and memory limits.

## Build and test

Use Node.js 22 or later and npm ci. The checked-in tape can be played without a compiler. Rebuilding the native binary also requires Pasmo 0.5.3, SDCC 4.5.0 and makebin on PATH.

```sh
npm ci
npm run tape
npm run build
npm test
```

Serve dist as static files. Only the emulator, tape, HTML and emulator licences ship. The test harness uses symbols produced by the tape build and a reference scorer excluded from the web bundle. Tests cover both fonts at all eight horizontal offsets, both orientations of 10, all 7,462 hand values, seven-card comparisons, exact river totals, hidden information, live draw messages in screen RAM, keyboard play, keypad group transitions, payout frames for wins, folds, all-ins and splits, 10,368 frames of music including track changes, mute, resume and effects priority, saved records, bank flips and writes to the displayed ULA page.

The table suite in `table-test.mjs` checks both seats and all twelve character states, including split pots, each possible chip value under five stack settings, and each step of the growing pot. It compares every animation frame and the restored screen with the expected bitmap and attributes.

The Expert suite in `expert-test.mjs` intercepts memory reads during a decision, guards the human hole cards, private score, future board and undealt pack, and verifies how the same samples are reweighted. It tests bet sizes, draw classification, traps, turn plans, saved tendencies and short stacks. The two overlaid code sections share the same link image at separate offsets. Their tape blocks are loaded into banks 1 and 6. The tape builder checks the sizes before writing the image.

The event suite in `events-test.mjs` drives all eight events, including victory, defeat, retry, mid-match confirmation, blind increases and separate profiles. It checks the three bet shortcuts and all twelve opponent and skill combinations. An independent five-card scorer checks the exact winning rivers, with assertions on the actual animated bar, every card tile, colour and suit, and the Flying Blind lock.

Earlier release verification also used JSSpeccy 3.2.0 with its Spectrum 128K ROMs, both fast loads and playback of standard tape pulses with ROM load traps disabled. No emulator ROMs are included in this project. Physical hardware remains untested.
