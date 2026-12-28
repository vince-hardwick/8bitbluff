#!/bin/sh
set -eu
mkdir -p build
node tools/preflop.mjs
node tools/check-preflop.mjs
node tools/ranges.mjs
node tools/turn.mjs >build/turn.h
node tools/header.mjs >build/brand.h
node tools/cabinet.mjs
node tools/trophy.mjs >build/trophy.h
pasmo native/rank.asm build/rank.bin build/rank.sym
pasmo native/type.asm build/type.bin build/type.sym
compile() {
 sdcc -mz80 --disable-warning 110 --opt-code-size --codeseg "$1" -c "native/$2.c" -o "build/$2.rel"
}
# Keep main first, since the bootstrap jumps to its first instruction.
compile CODE main & main_pid=$!
compile CODE sound
compile BRAIN expert & ai_pid=$!
compile BRAIN match
compile BRAIN effects
compile MENU setup
compile MENU showdown
compile MENU chips
compile LOBBY events
compile LOBBY reveal
compile CONTINUE resume
compile STATS stats
compile STATS celebrate
compile VIEWS outs
compile VIEWS views
compile VIEWS validate
compile PROGRESS data
compile PROGRESS league
compile PROGRESS achievements
compile COLLECTION collection
compile COLLECTION trophy
compile COLLECTION tracks
wait "$main_pid"
wait "$ai_pid"
# The host link image separates the overlays above bit 15.
# In bank 0 the 169 x 19 byte opening table comes first.
sdcc -mz80 --no-std-crt0 --code-loc 0x6800 --data-loc 0xb800 \
 -Wl-b_MENU=0xe780 -Wl-b_LOBBY=0xc000 -Wl-b_BRAIN=0x1c000 -Wl-b_STATS=0x2cc8b -Wl-b_CONTINUE=0x2e264 \
 -Wl-b_VIEWS=0x3c000 -Wl-b_PROGRESS=0x3e400 -Wl-b_COLLECTION=0x4e400 \
 build/main.rel build/sound.rel build/setup.rel build/showdown.rel build/chips.rel \
 build/events.rel build/reveal.rel build/expert.rel build/match.rel build/effects.rel build/stats.rel build/celebrate.rel build/resume.rel \
 build/outs.rel build/views.rel build/validate.rel build/data.rel build/league.rel build/achievements.rel build/collection.rel build/trophy.rel build/tracks.rel -o build/game.ihx
grep -E '^(_BRAIN|_STATS|_VIEWS|_PROGRESS|_COLLECTION|_CODE|_MENU|_LOBBY|_DATA|_INITIALIZED|_HOME)|_entry | _lib ' build/game.map | head -20
makebin -s 327680 -p build/game.ihx build/game.bin
node tools/tape.mjs
