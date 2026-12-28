; Spectrum 128 / +2, 48K BASIC ROM selected, paging enabled.
; Auto-start calls the ROM's normal LD-BYTES for each extra data block.
        org 06000h
        di
        ld sp,0bff0h
; The visible loading screen is still in bank 5. Load just the space
; above the shadow screen.
        ld a,17h
        ld ix,0db00h
        ld de,DATA_SIZE
        call tapeAt
        ld a,16h
        ld de,16384
        call tape
        ld a,11h
brainBytes equ EXPERT_SIZE
        ld de,brainBytes
        call tape
        ld a,10h
        ld de,BANK0_SIZE
        call tape
; Slide the upper program past the space for the shared typefaces.
        ld hl,0c000h+BANK0_SIZE-1
        ld de,0e264h+RESUME_SIZE-1
        ld bc,RESUME_SIZE
        lddr
        ld a,14h
        ld de,VIEWS_SIZE
        jp loadViews
loaderEnd equ $

        org 06040h
        jp title
        jp random
        jp present
        jp unhide
        jp paint
        jp waitframe
        jp mapram
        jp cls
        jp sprite
        jp touch
        jp back
        jp fillrow
        jp savepatch
        jp mirror
        jp statsPage
        jp statsFlip
        jp viewsPage
        jp viewsFlip
        jp collectionPage
        jp collectionFlip
        jp selectSong

tape:   ld ix,0c000h
tapeAt: ld bc,07ffdh
        call loadedBlock
        ld (05b5ch),a
        out (c),a
        ld a,255
        scf
        call 0556h
        di
        ret c
error:  ld a,2
        out (0feh),a
        jr error
; Reaching the next read proves the previous block succeeded.
; The first completed block is CODE, which contains this pointer.
loadedBlock:
        ld hl,05ae7h
        ld (hl),70
        inc hl
        ld (hl),70
        inc hl
        ld (loadedBlock+1),hl
        ret


; Fixed scratch, outside the ULA and never used by the ROM after boot.
ticks   equ 05b00h
key     equ 05b02h
down    equ 05b03h
music   equ 05b04h
effect  equ 05b36h             ; frame pointer after the six playlist bytes
seed    equ 05b06h
ink     equ 05b0bh
dest    equ 05b0ch
src     equ 05b0eh
cols    equ 05b10h
rows    equ 05b11h
tile    equ 05b12h
; 5B14..1B belong to the AY player. One decision uses game time,
; independently of the wrapping 16-bit frame counter.
seconds equ 05b1ch
subtick equ 05b1dh
timing  equ 05b1eh

loadViews:
        call tape
        ld a,14h
        ld ix,0e400h
        ld de,PROGRESS_SIZE
        call tapeAt
        ld a,13h
        ld de,PRIZES_SIZE
        call tape
        ld a,13h
        ld ix,0e400h
        ld de,COLLECTION_SIZE
        call tapeAt
        call loadedBlock
; Hold the completed strip on the shadow screen while unpacking
; the ready picture. The normal first swap will reveal the controls.
        ld a,017h
        call mapram
        ld hl,04000h
        ld de,0c000h
        ld bc,6912
        ldir
        call title
setup:  xor a
        out (0feh),a
        ld hl,05b00h
        ld de,05b01h
        ld bc,02ffh
        ld (hl),0
        ldir
        ld hl,0bc00h
        ld de,0bc01h
        ld bc,256
        ld (hl),0bdh
        ldir
        ld a,0c3h
        ld (0bdbdh),a
        ld hl,interrupt
        ld (0bdbeh),hl
        ld a,0bch
        ld i,a
        im 2
        ld a,01eh
        call mapram
        ld de,073fh
        call ay
        ld de,0800h
        call ay
        inc d
        call ay
        inc d
        call ay
        ld de,0738h
        call ay
        ei
        jp 06800h
mapram: push bc
        ld bc,07ffdh
        out (c),a
        pop bc
        ret
waitframe:
        halt
        ret
; Screen 7 stays visible while the hidden bitmap carries the typefaces,
; renderer and header from 6 to 0 or 4, or from 6 or 4 to 3.
statsPage:
        ld a,018h
        jr copyArt
viewsPage:
        ld a,01ch
        jr copyArt
collectionPage:
        ld a,01bh
; Keep the shared drawing area below the resume code. Only the table bank needs chip and card sprites.
sharedArt equ 0e264h-0db00h
copyArt:
        push af
        ld hl,0db00h
        ld de,04000h
        ld bc,sharedArt
        ldir
        pop af
        call mapram
        ld hl,04000h
        ld de,0db00h
        ld bc,sharedArt
        ldir
        ret
statsFlip:
        call present
        ld a,018h
        jr mapram
viewsFlip:
        call present
        ld a,01ch
        jr mapram
collectionFlip:
        call present
        ld a,01bh
        jr mapram
; Use shadow page 7 as the stable front buffer during edits to page 5.
; At vblank expose 5, mirror it into 7, and switch back at vblank.
present:
        halt
        ld a,017h
        call mapram
        ld hl,04000h
        ld de,0c000h
        ld bc,6912
        ldir
        halt
unhide: ld a,01eh
        jp mapram
; For motion on an otherwise identical pair of screens, mirror only
; the touched cells. As in present, both changes of display are at
; vblank. Copy just the cards or face, including gaps in the rectangle.
mirror: halt
        ld a,017h
        call mapram
cellRow:
        call addr
        push hl
        ex de,hl
        call span
        ld (dest),hl
        pop hl
        ld a,8
scanCopy:
        push af
        push hl
        call span
        pop hl
        inc h
        pop af
        dec a
        jr nz,scanCopy
        ld a,(rows)
        dec a
        ld (rows),a
        jr z,mirrorDone
        ld hl,(dest)
        ld a,(cols)
        ld b,0
        ld c,a
        or a
        sbc hl,bc
        ld c,32
        add hl,bc
        ld (dest),hl
        jr cellRow
mirrorDone:
        halt
        jp unhide
span:   ld d,h
        set 7,d
        ld e,l
        ld bc,0
        ld a,(cols)
        ld c,a
        ldir
        ret
; Both pictures are packed above the shadow screen in bank 7.
; Unpack into the hidden screen, keeping bank 7 visible throughout.
title:  ld hl,TITLE_DATA
        jr unpack
back:   ld hl,0e500h
unpack: ld a,01fh
        call mapram
        ld de,04000h
; Bit 7 selects a match. The low six bits specify how many of the
; 64 LDI instructions to skip. Only the displacement is patched.
; The interrupt routine saves our registers and never calls unpack.
packet: ld a,(hl)
        inc hl
        cp 127
        jp z,unhide
        add a,a
        ld (copyRun+1),a
        jr c,match
        call copyRun
        jr packet
match:  ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push hl
        ld h,b
        ld l,c
        call copyRun
        pop hl
        jr packet
copyRun:
        jr $+2
        rept 64
        ldi
        endm
        ret
cls:    ld hl,04000h
        ld de,04001h
        ld bc,6911
        ld (hl),0
        ldir
        ret
; DE = attribute address, HL = bitmap at start of cell
addr:   ld hl,(dest)
        ld d,h
        ld e,l
        ld a,h
        sub 058h
        rlca
        rlca
        rlca
        or 040h
        ld h,a
        ret
; A holds character. Font in bank 6 at DB00h.
paint:  ld (tile),a
        call addr
        ld a,(ink)
        ld (de),a
        ld a,(tile)
        ld c,a
        ld b,0
        ex de,hl
        ld h,b
        ld l,c
        add hl,hl
        add hl,hl
        add hl,hl
        ld bc,0db00h
        add hl,bc
        call draw8
        ld hl,(dest)
        inc hl
        ld (dest),hl
        ret
draw8:  rept 8
        ld a,(hl)
        ld (de),a
        inc hl
        inc d
        endm
        ret
fillrow:
        ld b,32
rowlp:  push bc
        ld a,156
        call paint
        pop bc
        djnz rowlp
        ret
; Opaque cell sprite. Each tile owns 8 scanlines AND its attribute.
sprite: ld hl,(src)
sprrow: ld a,(cols)
        ld b,a
sprcol: push bc
        push hl
        call addr
        pop bc
        ld a,(bc)
        inc bc
        ld (de),a
        ex de,hl
        ld h,b
        ld l,c
        call draw8
        pop bc
        push hl
        ld hl,(dest)
        inc hl
        ld (dest),hl
        pop hl
        djnz sprcol
        ld a,(cols)
        ld c,a
        ld a,32
        sub c
        ld c,a
        ld de,(dest)
        ex de,hl
        add hl,bc
        ld (dest),hl
        ex de,hl
        ld a,(rows)
        dec a
        ld (rows),a
        jr nz,sprrow
        ret
; Mix keyboard timing into the pseudo-random state once per deal.
touch:  ld hl,(ticks)
        ld de,(seed)
        add hl,de
        ld a,r
        xor h
        ld h,a
        ld (seed),hl
        ld a,l
        or h
        ret nz
        ld hl,(seed+2)
        ld a,l
        or h
        ret nz
        inc hl
        ld (seed),hl
        ret
; Four-byte maximal-period xorshift, shifts (3,2,3).
; T(x)=x^(x<<3), w ^= w>>2 ^ T(x) ^ (T(x)>>3).
random: ld hl,(seed)
        ld a,l
        ld l,h
        ld h,a
        add a,a
        add a,a
        add a,a
        xor h
        ld h,a
        ld a,(seed+2)
        ld (seed+1),a
        ld a,l
        ld (seed),a
        ld a,(seed+3)
        ld (seed+2),a
        ld l,a
        srl a
        srl a
        xor l
        xor h
        ld l,a
        ld a,h
        srl a
        srl a
        srl a
        xor l
        ld (seed+3),a
        ret
; All music, effects and keyboard scanning are serviced at 50Hz.
interrupt:
        push af
        push bc
        push de
        push hl
        ld hl,(ticks)
        inc hl
        ld (ticks),hl
        ld a,(timing)
        or a
        jr z,poll
        ld hl,seconds
        ld a,(hl)
        or a
        jr z,expired
        inc hl
        dec (hl)
        jr nz,poll
        ld (hl),50
        dec hl
        dec (hl)
        jr nz,poll
; Keep an earlier key. On the deadline itself expiry takes priority
; over the new scan. Reassert it until the decision loop exits.
expired:
        ld hl,key
        ld a,(hl)
        or a
        jr nz,poll
        ld (hl),255
poll:
        call scan
        call audio
        pop hl
        pop de
        pop bc
        pop af
        ei
        reti
scan:   ld hl,keys
        ld bc,0fefeh
scanrow:in a,(c)
        cpl
        and 31
        jr nz,found
        ld de,5
        add hl,de
        rlc b
        jr c,scanrow
        xor a
        ld (down),a
        ret
found:  rra
        jr c,got
        inc hl
        jr found
got:    ld a,(hl)
        ld hl,down
        cp (hl)
        ret z
        ld (hl),a
        ld hl,key
        ld b,a
        ld a,(hl)
        or a
        ret nz
        ld (hl),b
        ret
keys:   db 0,"ZXCVASDFGQWERT1234509876POIUY",13,"LKJH ",0,"MNB"
ay:     ld bc,0fffdh
        out (c),d
        ld b,0bfh
        out (c),e
        ret
audio:  ld a,(effect+1)        ; every cue lives above the zero page
        or a
        jr z,noeffect
        ld hl,(effect)
        xor a
        ld (chordActive),a
        ld a,(hl)
        or a
        jr z,releaseC
        ld e,a
        ld d,4
        call ay
        ld de,0500h
        call ay
        inc hl
        ld e,(hl)
        inc hl
        jr levelC
releaseC:
        ld hl,0
        ld e,l
levelC: ld (effect),hl
        ld d,10
        call ay
        include "native/tune.asm"

scoreEnd:
; Save the exact underlying picture AND attribute for an opaque sprite.
; The buffer in 6 is in the same format as sprite, so restoration is a blit.
savepatch:
        ld hl,(src)             ; separate backing slots for a split pot
saveline:
        ld a,(cols)
        ld b,a
savecell:
        push bc
        push hl
        call addr
        ld a,(de)
        pop de
        ld (de),a
        inc de
        rept 8
        ld a,(hl)
        ld (de),a
        inc de
        inc h
        endm
        ld hl,(dest)
        inc hl
        ld (dest),hl
        ex de,hl
        pop bc
        djnz savecell
        ld a,(cols)
        ld c,a
        ld a,32
        sub c
        ld c,a
        ld de,(dest)
        ex de,hl
        add hl,bc
        ld (dest),hl
        ex de,hl
        ld a,(rows)
        dec a
        ld (rows),a
        jr nz,saveline
        ret

; Skip the SDCC executable in the middle of the CODE block. The tape
; builder checks both boundaries and only installs the two occupied spans.
bootEnd:
        org 0b080h
extraMusic:
; Called from fixed code with bank 7 visible. Stop only the score reader
; while changing the loop. Keyboard scans and effects keep running.
selectSong:
        ld hl,selection
        cp (hl)
        ret z
        ld (hl),a
        ld a,(music)
        push af
        xor a
        ld (music),a
        di
        call quiet
        ei
        xor a
        ld (position),a
        ld a,(selection)
        dec a
        ld c,a
        add a,a
        add a,c
        ld c,a
        ld b,0
        ld hl,loops
        add hl,bc
        ld a,(hl)
        ld (nextSong),a
        inc hl
        ld a,(hl)
        ld (loopStart),a
        inc hl
        ld a,(hl)
        ld (loopEnd),a
        ld a,(selection)
        sub 5
        jr c,readySong
        cp 3                   ; free play shares River Swing's list
        jr c,barList
        xor a
barList:
        rrca
        rrca
        ld c,a
        ld hl,TRACK_DATA
        add hl,bc
        ld de,playingScore
nextBar:
        ld a,(hl)
        inc hl
        push hl
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld bc,TRACK_DATA+192
        add hl,bc
        ld bc,8
        ldir
        pop hl
        ld a,d
        cp 0b3h
        jr nz,nextBar
readySong:
        pop af
        ld (music),a
        ret
selectEnd:
        org 0b100h
playingScore: ds 512
        include "native/playlist.asm"
musicEnd:
; Assembly input for the packer, beyond the last installed fixed byte.
        include "native/songs.asm"
scoresEnd:
