# Development guide

[Game overview](../README.md) · [Player’s guide](player-guide.md) · [Release checks](#release-checks) · [Native engine](#native-engine) · [Memory budget](#ram-budget) · [Save format](#single-player-save-format)

## Build and test

### Release checks

Every branch push starts [Regression](https://github.com/vince-hardwick/8bitbluff/actions/workflows/regression.yml). GitHub rebuilds the game on Linux, checks the 8 KiB RAM reserve, runs the game tests and compares earlier releases. The rebuilt distribution and test symbols must match the commit. Open the failed step in the run log to see what changed.

1. Complete local testing and two independent reviews, one against project standards and one against the agreed specification. Push the candidate commit to `main` without a version tag.
2. In **Actions → Regression**, choose **Run workflow** on `main`. This extended run includes the standard checks, every five-card hand, six- and seven-card rank patterns and the opening strategy comparisons.
3. Before tagging or publishing, verify that **Standard regression** and **Extended regression** both passed for the exact commit you intend to release. Check the TAP checksum in **Check generated files against the commit** against the file you will distribute. If the candidate changes, repeat the checks on the new commit.

4. Push the game version tag (for example, `v38`) at the tested tip of `main`. Check **Publish game** and download the assets from [Releases](https://github.com/vince-hardwick/8bitbluff/releases). Verify both files against `SHA256SUMS.txt` and the local build. Publish the browser Site separately.

Regression has read-only repository access. The extended run uploads the rebuilt game and companion as a workflow artifact. Only a new version tag starts the publisher, which has permission to create a Release. It checks the tag against the companion version, requires both passing main runs at that commit and compares both downloaded files with the tracked distribution before publishing. If the artifact expires, repeat the extended run and retry the failed publisher after checking the new checksum.

Keep the ROM cassette tests, independent 128K Tape Loader check and local browser checks in the release process. Verify the live game after publication.

### Public checkout

The [freeware terms](../LICENSE) allow source study and private modification. Clone with tags for historical comparisons. Keep the game sources, original art and provenance, build tools, tests, guides and workflows together. The tracked `dist/` files and `tools/symbols.json` let players run the game and let CI check a fresh build against the published files. GitHub also provides automatic source archives, which omit Git history.

Keep player data tapes, emulator snapshots, ROMs, local toolchains, dependencies, temporary builds, credentials and Site configuration out of Git. Check the staged files before pushing. Ignore rules do not protect already tracked files. The only game tape in the checkout is `dist/8BitBluff.tap`.

Use the ignored `private/` folder at the repository root for local notes. Keep passwords and API tokens in a password manager. Browser network captures can contain cookies, so review them before sharing. Only the files in `dist/` belong on the public website.

### Local build

To play the included build, run `npm start` with Node.js 22 or later and open [localhost](http://127.0.0.1:8080). The local and public sites keep separate player records.

Use Node.js 22 or later and `npm ci`. On Windows, use WSL or another POSIX shell for the native build. Rebuilding the native binary also requires Pasmo 0.5.3, SDCC 4.5.0 and makebin on PATH.

```sh
npm ci
npm run tape
npm run build
npm test
```

Serve `dist/` as static files. Keep the whole directory together. For the Spectrum download, distribute `8BitBluff.tap` with [the companion file](../dist/licenses.txt). It includes credits, the freeware terms, both MIT notices and the SDCC library sources with their licences and build instructions. The web build uses the same tape as a physical Spectrum. For a new release, update the download filename and all version queries in `dist/index.html`, the TAP query in `src/browser.js` and the version in `credits.txt` together before rebuilding. The test harness uses symbols produced by the tape build and a reference scorer excluded from the web bundle. Tests cover both fonts at all eight horizontal offsets, both orientations of 10, all 7,462 hand values, seven-card comparisons, exact river totals, hidden information, live draw messages in screen RAM, keyboard play, keypad group transitions, payout frames for wins, folds, all-ins and splits, 10,368 frames of music including track changes, mute, resume and effects priority, saved records, bank flips and writes to the displayed ULA page.

`package-test.mjs` requires the native build first. It checks the distribution against the linked objects in `build/game.map`, the installed emulator licences and the checksum of the SDCC 4.5.0 sources. It checks the privacy notice in the footer and verifies that damaged copies of the distribution fail the checks in memory. For a toolchain change, compare the rebuilt objects with the linked Z80 library before replacing `tools/sdcc-4.5.0.txt` or updating its checksum. The sources come from the SDCC distribution with LF line endings.

`title-test.mjs` checks the loading strip between blocks, the moving highlight, each chip glint, exact restoration, repetition and immediate keyboard response. The comparison suite checks the ready picture, a saved profile, 480 frames of title music and animation, payouts and competition results against v36. It compares the shared artwork outside the changed key captions and checks all four cabinet pages with every award locked and every award earned.

`sound-test.mjs` checks the AY output against the visible card, chip and celebration frames. It covers variations, match and trophy fanfares, exclusions, return visits, muted effects and uninterrupted melody and bass.

`tracks-test.mjs` checks all six loops, the new lead pitches against the written scores, the free-play rotation, previews, cancellation, saved choices, all eight events and League play. It also checks the memory limit on the shared artwork copies.

The theme suite in `themes-test.mjs` loads the tape in the emulator and checks the colour cells on both dividers, card faces, the saved byte, cancellation, a live hand and event play.

`navigation-test.mjs` checks the three-press return to Title on the tape and through the browser keypad. The numbered cases follow [issue #2](https://github.com/vince-hardwick/8bitbluff/issues/2). Each checks the destination and the saved record after every input. New prompts need a return route on each available input device.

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
- `npm run test:compare` uses v16, v24 and v26 through v34 and v36–v37 from local Git history. It compares v36 and v37 with the current game over 12 controlled payouts, seven competition results and 48 computer decisions. It checks hidden cards on folds, pictures, timings, chip balances and the equivalent fields in both records. Only the tests read four-player records. Earlier releases provide additional checks for the original playlist over 10,368 frames, the title artwork, menus, achievements, celebrations and trophies. The suite also compares 500 repeatable deals for each hand length. Standalone routines use the same starting raster phase with interrupts off. Input timings include interrupts and display swaps.

After building the tape, run `npm run test:compare -- --openings` with the v20 tag available. This compares the opening decision routine for one fixed seed per class at each level against the full counts, with no betting history. These are mean absolute errors in percentage points before deliberate judgement errors, and mean emulated times without interrupts. The thinking pose still lasts at least 22 frames (about 440 ms).

| Level | v20 error | v21 error | v20 time | v21 time |
| --- | ---: | ---: | ---: | ---: |
| Rookie | 7.149 | 0.249 | 143.4 ms | 6.7 ms |
| Regular | 3.967 | 0.249 | 380.3 ms | 6.5 ms |
| Expert | 2.667 | 0.249 | 892.0 ms | 7.4 ms |

The Expert suite checks the 169 rounded equities across all 2,652 ordered deals. For an independent check of all 2,873 range entries, download [Daniel Felipe Montenegro's matchup matrix](https://github.com/dafmontenegro/holdem-preflop-equity/blob/8c4b5b86fce565acdb8f89bdc4540ca6d88bf2c5/web/headsup-matrix.json) and run `node expert-test.mjs path/to/headsup-matrix.json`. It weights the published matchups by the number of legal card combinations and the native likelihoods. The maximum observed difference was 0.500 percentage points rounded to three decimals.

Earlier release verification also used JSSpeccy 3.2.0 with its Spectrum 128K ROMs, both fast loads and playback of standard tape pulses with ROM load traps disabled. No emulator ROMs are included in this project. Physical hardware remains untested.

## Starting hands and opponent strategy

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
| 7 | Shadow ULA picture, hand evaluator, Help tabs, packed pictures and music, title animation at FC00h |

### Hand scoring

Each suit has a 13-bit mask with one bit per rank. A bit present in two masks identifies a pair. Further intersections identify trips and quads. Shifting and intersecting successive ranks finds straights, with a separate check for an ace playing low. The evaluator reads all five, six or seven cards once. Simulations compare the resulting category, principal ranks and kickers directly.

Records still use the original [Cactus Kev hand values](https://suffe.cool/poker/evaluator.html) from 1 to 7,462. The evaluator counts how many combinations precede the chosen ranks. For example, if two different ranks have zero-based positions `i < j`, there are `j × (j − 1) / 2` pairs with a lower top rank, and another `i` with the same top rank. Small precomputed binomial coefficients generalise this to more cards. Removing the ranks already used by a pair or trips leaves the legal kickers in the right order. The flush and high-card calculations skip straights. This frees the 45,712 bytes previously reserved for five-card score tables.

The code at DD00h in bank 7 shares the card index at BB00h in fixed RAM with the draw display. The evaluator uses 16 bytes at BBD0h for suit and rank masks. Bank 7 also supplies byte population counts at DB00h, scoring constants at DC00h and the two highest-bit lookups at DFE0h. At showdown, the game puts the best five cards in comparison order and highlights the decisive rank. In a tie it scores the board separately to check whether both players play the board.

### Pictures, Help and event wins

The tape loads a standard 6,912-byte SCREEN$ before the machine code. The loader updates the footer after the main program and each of eight bank blocks. The complete strip stays visible while the game unpacks the ready title with its controls. Returning to the title skips the loader.

The packed table and ready title sit together in bank 7 from E500h and occupy 550 and 4,251 bytes respectively. At build time `tools/pictures.js` chooses literal runs or copies of previously decoded bytes. On the Z80, each group uses up to 64 consecutive LDI instructions to write directly into the hidden picture. No separate unpacking buffer is needed.

The tape builder checks all ten example hands with the independent reference scorer. Help uses 256 bytes at E000h followed by two 512-byte tabs at E100h and E300h in bank 7. The game copies the selected tab to 5B80h before restoring the font bank. The odds counters and sample pool survive the switch. The all-in display can also reuse 88 bytes of this buffer for 44 possible river cards and their outcomes.

Event settings temporarily replace free-play rules. The eight event win counts each stop at 65,535.

### Table colours

The Spectrum stores eight by eight pixels of ink and paper colours in one attribute byte. The renderer reuses the original table bitmap, then changes just the attributes of the cloth, rails, empty spaces and trim before showing a frame. That saves four extra pictures and keeps the card faces intact. The preview uses fixed cards so browsing themes never touches the deck. The game starts on Classic.

### Match history

The native game records a hand once, immediately after settlement. Reopening a result cannot award chips or count a win again. Every chip belongs to one of the two players at this point. Storing just your balance in a two-byte slot lets the game recover the other stack by subtraction. The 4,096-byte buffer reuses the oldest slot when full. Only the start and the settled results go into the graph. No cards or live bets are needed.

On opening the graph, fixed code copies the fonts and text routine from bank 6 to bank 0 through the hidden screen. This keeps the existing lettering without adding another copy to the tape. Moving within a page redraws only the changed columns and balances before flipping the screen. It took six frames (about 120 ms) to move one hand in the browser emulator on both a short and a full page.

### Next-card analysis

`native/outs.c` tries each unseen card with the evaluator in bank 7. It has no need to read the CPU cards, the shuffled deck or the future board. To check whether a stronger hand exists, it tests which ranks and suits an opponent could supply with at most two legal cards. For a straight flush, for instance, any missing card held by the player rules out that run for the opponent. This gives an exact answer for the resulting board without scoring up to 1,035 opposing pairs for every improvement on the Spectrum.

The lists use the idle Help buffer. The live simulation keeps its own cards, counters and sample pool. The player can browse without changing the wager or saved profile.

### Timing and bank switching

The Spectrum's 50 Hz interrupt counts down the decision in game frames. The seconds, partial second and running flag occupy 5B1Ch–5B1Eh. The clock works through long calculations and across the normal frame counter's rollover. If the browser suspends emulation in a background tab, game time stops too. The saved limit uses one byte. Zero and unknown values select Off.

The odds calculation checks the keyboard and clock between samples. After the initial estimate, a timed batch can run for up to 144 samples. A change of second ends the batch early so the clock and odds can share a screen update. Between updates the game can redraw just the four clock cells.

The linker places the code from `native/views.c` and `native/outs.c` together in the VIEWS section. The build checks that the combined code fits below DB00h. On the first visit to one of these screens, fixed code copies the fonts and text renderer from bank 6. Later visits reuse that copy. Fixed code also fetches portraits from bank 6 and Help text from bank 7 before returning to bank 4.

### League storage

The loader places League and achievement scoring above the shared drawing resources in bank 4. Loading this code separately keeps a second copy of the drawing resources off the tape. Between matches, `native/league.c` uses the idle Help buffer for the draw and standings. For each round it rests one seat and pairs players at equal distances on either side. Rotating the resting seat gives each pair one fixture. The CPU seats rotate at the start of a season.

The season uses ten bytes. One byte each stores the number of completed rounds, the skill and the seat rotation. Five bytes hold 36 results, one bit per fixture identifying which player won. Two bytes count titles up to 65,535. The game holds your record in the same temporary buffer while it scores the last hand and the other fixtures. It writes your record and the completed round within one frame, so the browser can save them together. It rebuilds the standings from the results.

### Achievement storage

`native/achievements.c` shares the PROGRESS section in bank 4 with League. The checklist uses four bytes, one per page. Each bit represents one row, starting with the lowest bit. The game sets bits at payout. Comparing the bits before and after payout identifies new awards. The highlights last for the current result. The saved game retains eligibility for Expert wins, beating a rival and making a comeback.

`native/collection.c` draws both views from the same saved bits and requirements. The cabinet adds no save fields. At build time, `tools/cabinet.mjs` draws each 32 by 32 pixel award in 16 tiles. Each tile stores its own colour and an index into 199 shared eight-byte patterns. The game expands one award at a time. Eight awards share one locked silhouette. Two tape blocks carry the artwork and display code. Bank 3 shares memory access with the Spectrum display, so the build prepares the header and footer strips in advance to save time drawing letters. On the first visit, the game copies the fonts and text renderer into the space between the two blocks via the hidden screen. It copies directly from bank 6 after a hand or from bank 4 in Records.

### Trophy animation

`tools/trophy.mjs` draws the 96 by 96 pixel cup and six poses for each ribbon when building the tape. The Z80 draws the cup once. For each of 16 pictures, `native/trophy.c` updates the glint, both ribbons and 20 pieces of confetti. The confetti follows fixed paths and uses no random numbers from the game.

The presentation shares the cabinet’s fonts and screen switching in bank 3. The last picture stays visible while the game draws the result. At 50 frames per second the ceremony was visible for 101 frames on event wins and 105 on League titles, including this final redraw.

### RAM budget

The tape builder measures free space in bytes. It excludes the stack, display buffers, interrupt vectors and holes inside lookup tables.

| Region | Spare bytes |
| --- | ---: |
| Bank 0 | 470 |
| Bank 3 | 3,774 |
| Bank 4 | 1,303 |
| Fixed program | 158 |
| Opponents, match code and effects | 939 |
| Events | 326 |
| Setup and showdown | 193 |
| Space beside banked tables and pictures | 837 |
| Smaller gaps and reserved format padding | 602 |
| **Total spare** | **8,602** |

The first eight rows account for 8,000 spare bytes. The Z80 maps one bank into the upper 16 KiB at a time. Bank 0 has 158 bytes free below the drawing resources and 312 bytes above. The loader moves the resume code above those resources before the first deal. It travels in the same block as the graph code so the tape needs no extra block or padding.

The gold header is available in fixed RAM for menus and in the table template for play. The shared drawing area still ends at E263h, keeping the resume code in place. The last 36 bytes of that area stay reserved.

Until the hands are revealed each seat can use only its own two cards and the public board. The physical deck count is 48 minus the board size. The unseen set includes the two unknown hole cards. There are no burns. On the flop and turn the live estimate refines in batches until the player acts or 16,384 deals are sampled. On the river, a shuffled ring of 45 cards with offsets 1 through 22 covers all 990 unordered pairs once, without favouring low ranks in the early samples. With both hands exposed on the turn the 44 possible rivers are enumerated exactly. Other earlier all-in estimates use sampling. Percentages are rounded, and a draw completing need not win.

## Single-player save format

The browser stores the 179 bytes beginning at 5E00h under `8bitbluff.player.v2`. The game owns the record. All two-byte values store the low byte first.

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

A portable data TAP is 207 bytes. The first block is a standard CODE header named `BLUFF DATA` with a declared length of 182 bytes and address 8000h. The second block contains format version 2, the two-byte length 179 and the record above. Each TAP block has a two-byte length, a flag, its payload and a checksum. The loader always reads into temporary storage and never executes the file or uses its address as a destination.

The Z80 prepares both payloads in the idle simulation buffer at 5B80h. The browser supplies the TAP framing and checks both blocks before passing them to the game. On the Spectrum the ROM supplies the checksums and cassette signals. The transfer code bypasses the ROM’s return to BASIC on a break so the player can stop a transfer safely. Both routes check the header, version, size, markers, settings and record fields before showing the preview. Lifetime statistics use 16-bit counters. The loader checks the totals using the same arithmetic, including a hand count that rolls over at 65,536. Browser saves wait for payout calculations to finish. Only a confirmed load copies the staged record into the live 179 bytes.

The computer’s balance is the combined starting stacks less the player’s balance. The saved game excludes hole cards, the deck, pending bets and graph samples. The loader checks the match totals, blind schedule and dealer before accepting a saved game. It checks competition rules against the event or League fixture. During a payout the browser waits until both the career record and the saved game are ready.

## Display and host

`native/title.asm` runs a 400-frame loop while the title waits for a key. The shine changes only the colours of the top three rows. Its gold edges surround a white centre on cyan lettering and a cyan centre on white lettering. Each glint uses four sizes of star and restores the original chip cell. After roughly three seconds the title rests for five seconds. Returning starts the sequence again. Keyboard scans and music continue every frame.

Text uses pixel coordinates anywhere in the 256 by 192 bitmap. `tools/tiles.js` defines two original fonts, drawn separately at seven and five pixels high. Each character has eight bytes, starting with the distance to the next letter. A narrow I leaves room for a wider W, while equal-width digits keep the counters aligned. Ten has a separate two-digit design for its card tile and a rotated version for the opposite corner.

The Z80 routine in `native/type.asm` measures a line by adding those distances. It shifts each scanline of a letter across one or two screen bytes and combines the bits with OR so adjacent letters can share a byte. As OR can only set pixels, the game clears a changing strip before drawing new text. The routine follows the Spectrum's interleaved screen addresses when a letter crosses a scanline group. The two 512-byte fonts start at DB00h and DD00h in bank 6.

The build reads Rex, Ace, Ruby and Duke from `art/portraits.scr` and Pearl, Spike, Tess and Ivy from `art/opponents.scr`. The three columns show neutral, pleased and disappointed faces. The eight neutral 32×32 portraits occupy D680h–DAFFh in bank 6. Only the four central cells change with the result, so each reaction needs 36 bytes. All 16 patches fit into the 576 bytes at E444h previously occupied by four neutral portraits. The round dealer marker occupies the last four cells at FFDCh.

The five additional poses in `native/effects.c` replace individual rows inside each face while preserving the colour attributes. Spike's eyes extend one scanline lower, so the game mirrors an extra row of cells for him. Idle movements use the frame clock. With odds enabled, the game can continue sampling while the eyes move. The poses never consume random numbers.

The build generates the intermediate turning surfaces with `tools/turn.mjs`. A turn starts with a patterned back, narrows to an edge, then widens to show the face. The face uses the same rank tiles, pips and suit colours as a fully open card. For movement on a stable table, a small Z80 routine at the jump entry 6067h mirrors just the changed rectangle at vertical blank. This saves a full-screen copy at each step. The opening deal also reuses the table that has just been drawn for the action prompt.

After scoring, `selectFive` matches each of the five ordered ranks to an unused card. Searching community cards first resolves interchangeable ranks consistently. A flush or straight flush restricts the search to the qualifying suit. The two seven-bit selections are used only for display. The existing evaluator determines the winner and payout.

`native/celebrate.c` uses the same selection and ordered ranks to change only the border colours of the relevant cards. This keeps a duplicate rank in the wrong suit out of a straight flush. The royal flush saves eight cells of the table rail on the stack, then restores their pixels and colours before payout. Bank 0 has room for the animation and already supports displaying a frame and switching back to its own code. Only the short check and call need fixed memory.

Each chip tower uses five pairs of graphic tiles from E268h. In `native/chips.c`, five steps of binary division compute a stack's share of the starting total on a 32-step scale. Doubling a remainder smaller than 19,998 fits in 16 bits, so no wide multiply is needed.

One attribute byte controls all 64 pixels in each 8 by 8 cell. All artwork is encoded into legal Spectrum cells before it enters the tape. A moving sprite saves the eight scanlines and the attribute of every cell it covers. Restoring those cells removes the sprite without leaving recoloured neighbours. During a split, each chip sprite uses its own 18-byte patch in the buffer normally used by a flying card. The Z80 prepares both positions before each screen swap so both shares travel in the same frame. During edits, the ULA shows bank 7. At a frame interrupt the complete bank 5 picture becomes visible while it is copied to 7. A later interrupt selects 7 again. An interrupted copy can never show through.

The browser has a dedicated Z80 and RAM/port model, with a fast loader for the supplied blocks, a 256 by 192 picture inside a 320 by 240 raster, keyboard matrix, frame interrupts, approximate contention and AY tone channels. The canvas clips the hardware border and scales the complete 256 by 192 active picture to the largest centred 4:3 rectangle that fits the tab. Pixelated rendering preserves the sharp edges of the original artwork. This is a purpose-built emulator with no embedded ROM. It models the hardware used by this program. The browser does not calculate odds, choose actions or draw any extra game elements. The browser rolls off the sharp upper harmonics of an ideal square wave with a 1.3 kHz low-pass filter.

The byte at 5B13h identifies the current keyboard group. Bit 6 adds the Outs button to an eligible table prompt. The web keypad mirrors that group and feeds taps through the same keyboard matrix as physical keys. Letter and number taps wait for the preceding key to be consumed by the interrupt handler. The game only writes the group byte, except to re-use its own setting during live odds. It never requires a response from a browser.

The title uses the same 6,912-byte ULA format as gameplay. Its illustration uses solid inks on black, with a two-colour exception for the heart. The build takes the top 40 rows from `art/branding.scr` and uses the next eight for the table and menu headers. It retains the illustration from `art/load.png` and corrects mixed-colour cells at contact points between objects. The packed background in bank 7 supplies the table rail and dividers. The status bands, labels and action keys are drawn in Z80 code.

## Sound effects and music

The Spectrum plays the pitch and volume pairs in `native/sound.c` at 50 frames per second. The effects stay in fixed memory so the interrupt can read them while the game switches banks. A single Z80 instruction sets the address of the next effect, keeping the interrupt from reading half of a new address.

The interrupt routine in `native/tune.asm` reads one melody byte and one accompaniment byte per eighth note. Channel A plays the syncopated tune. The melody uses six bits for pitch, leaving two bits to add a grace note from above or below, or to strike the note again halfway through the step. This gives the tune sixteenth-note accents without doubling the score size.

Channel B alternates bass notes with the bottom note of a two-note chord. Channel C adds the top note unless a sound effect needs it. That keeps the melody and rhythm audible during play and celebrations. The six tunes share three volume curves. Each tune has a 256-step score. When the eight-bit step counter wraps, the player waits for the final note to finish before loading the next tune.

The first score lives in `native/rags.asm`. In bank 2, `native/playlist.asm` holds the other two rags and the playback tables at B300h through B7FBh. Each of the six tunes has 32 bars.

The tape builder finds matching eight-step bars in `native/songs.asm` and stores each once. The three new tunes take 848 bytes in bank 7, including their bar lists. When the selection changes, fixed code expands the required tune into one 512-byte slot at B100h. The interrupt can then play every note while the game switches banks. Keyboard scans and sound effects continue during the copy.
