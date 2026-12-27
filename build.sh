#!/bin/sh
set -eu
mkdir -p build
node tools/preflop.mjs
node tools/check-preflop.mjs
node tools/ranges.mjs
node tools/turn.mjs >build/turn.h
pasmo native/rank.asm build/rank.bin build/rank.sym
pasmo native/type.asm build/type.bin build/type.sym
compile() {
 sdcc -mz80 --disable-warning 110 --opt-code-size --codeseg "$1" -c "native/$2.c" -o "build/$2.rel"
}
# Keep main first, since the bootstrap jumps to its first instruction.
compile CODE main & main_pid=$!
compile BRAIN expert & ai_pid=$!
compile BRAIN match
compile BRAIN effects
compile MENU setup
compile MENU showdown
compile MENU chips
compile LOBBY events
compile LOBBY reveal
wait "$main_pid"
wait "$ai_pid"
# Bit 16 distinguishes the second overlay in the host link image.
# The Z80 uses the low 16 bits and pages in bank 1 or 6 explicitly.
sdcc -mz80 --no-std-crt0 --code-loc 0x6800 --data-loc 0xb800 \
 -Wl-b_MENU=0xe780 -Wl-b_LOBBY=0xc000 -Wl-b_BRAIN=0x1c000 \
 build/main.rel build/setup.rel build/showdown.rel build/chips.rel \
 build/events.rel build/reveal.rel build/expert.rel build/match.rel build/effects.rel -o build/game.ihx
grep -E '^(_BRAIN|_CODE|_MENU|_LOBBY|_DATA|_INITIALIZED|_HOME)|_entry | _lib ' build/game.map | head -20
makebin -s 131072 -p build/game.ihx build/game.bin
node tools/tape.mjs
