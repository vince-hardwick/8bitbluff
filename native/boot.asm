; Spectrum 128 / +2, 48K BASIC ROM selected, paging enabled.
; Auto-start calls the ROM's normal LD-BYTES for each extra data block.
        org 06000h
        di
        ld sp,0bff0h
        ld a,17h
        ld de,16384
        call tape
        ld a,13h
; The 2,444 product records are followed by the three Help tabs at FA00h.
        ld de,16384
        call tape
        ld a,14h
        ld de,16384
        call tape
        ld a,16h
        ld de,16384
        call tape
        ld a,11h
brainBytes equ EXPERT_SIZE
        ld de,brainBytes
        call tape
        jr setup
loaderEnd equ $

        org 06040h
        jp eval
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

tape:   ld bc,07ffdh
        ld (05b5ch),a
        out (c),a
        ld ix,0c000h
        ld a,255
        scf
        call 0556h
        di
        ret c
error:  ld a,2
        out (0feh),a
        jr error


; Fixed scratch, outside the ULA and never used by the ROM after boot.
ticks   equ 05b00h
key     equ 05b02h
down    equ 05b03h
music   equ 05b04h
sound   equ 05b05h
seed    equ 05b06h
noise   equ 05b0ah
ink     equ 05b0bh
dest    equ 05b0ch
src     equ 05b0eh
cols    equ 05b10h
rows    equ 05b11h
tile    equ 05b12h
work    equ 05b20h
hands   equ 05b80h

setup:  xor a
        out (0feh),a
        ld a,010h
        call clearpage
        ld hl,0c000h
        ld de,1287
; Sparse mask tables from bank 7, kept below the simulation table.
expand: ld a,017h
        call mapram
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push de
        push bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ex (sp),hl
        ld a,010h
        call mapram
        ld (hl),e
        inc hl
        ld (hl),d
        dec hl
; Five ranks set exactly five bits. Their 13-bit complements set eight
; and can never be addressed by a non-flush (even with repeated ranks).
; Both Kev tables now share bank 0, leaving all of bank 1 for Expert.
        ld a,h
        xor 03fh
        ld h,a
        ld a,l
        xor 0feh
        ld l,a
        ld (hl),c
        inc hl
        ld (hl),b
        pop hl
        pop de
        dec de
        ld a,d
        or e
        jr nz,expand

; Build the highest-set-bit table in place once the sparse input has
; been consumed. This frees 512 bytes of the graphics bank for the UI.
        ld a,017h
        call mapram
        ld hl,0db00h
        ld c,0
selector:
        ld a,c
        dec a
        and c
        jr nz,samebit
        ld e,c
samebit:ld (hl),e
        inc hl
        ld (hl),0
        inc hl
        inc c
        jr nz,selector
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
        ld a,016h
        call mapram
        ld de,073fh
        call ay
        ld de,0800h
        call ay
        ld de,0900h
        call ay
        ld de,0a00h
        call ay
        ld de,0738h
        call ay
        ei
        jp 06800h
clearpage:
        call mapram
        ld hl,0c000h
        ld de,0c001h
        ld bc,16383
        ld (hl),0
        ldir
        ret
mapram: push bc
        ld bc,07ffdh
        out (c),a
        pop bc
        ret
waitframe:
        halt
        ret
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
; The idle tail after the last prime product holds a compressed rail.
; Unpack into the hidden screen, keeping bank 7 visible throughout.
back:   ld a,01ch
        call mapram
        ld hl,0f948h
        ld de,04000h
        ld b,0
packet: ld a,(hl)
        inc hl
        or a
        jr z,unhide
        jp m,repeatByte
        ld c,a
        ldir
        jr packet
repeatByte:
        and 127
        ld b,a
        ld a,(hl)
        inc hl
repeatLoop:
        ld (de),a
        inc de
        djnz repeatLoop
        jr packet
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
audio:  ld a,(noise)
        or a
        jr z,noeffect
        ld hl,chordActive
        ld (hl),0
        dec a
        ld (noise),a
        ld e,a
        ld d,10
        call ay
        ld a,(sound)
        sub e
        ld e,a
        ld d,4
        call ay
        ld de,0500h
        call ay
        include "native/tune.asm"

bankkev: or 018h
        jp mapram
eval:   push ix
   ld ix,05b81h
        ld hl,0ffffh
        ld (05b20h),hl
next5:  ld hl,0
        ld a,15
        ld b,5
masks:  ld c,a
        ld a,(ix+0)
        or l
        ld l,a
        ld a,(ix+1)
        or h
        ld h,a
        ld a,(ix+2)
        and c
        ld de,4
        add ix,de
        djnz masks
        or a
        jr z,lookup
        ld a,l
        cpl
        ld l,a
        ld a,h
        xor 01fh
        ld h,a
        xor a
lookup: call bankkev
        add hl,hl
        set 6,h
        set 7,h
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,e
        or d
        jr nz,compare
; Repeated ranks. Multiply all five primes using two 16-bit
; register files, with carry flowing between the low and high words.
        ld de,-20
        add ix,de
        ld hl,1
        exx
        ld hl,0
        exx
        ld a,5
prime:  push af
        ld a,(ix+3)
        ld de,4
        add ix,de
        ld b,h
        ld c,l
        ld hl,0
        exx
        ld b,h
        ld c,l
        ld hl,0
        exx
        ld d,8
shift:  add hl,hl
        exx
        adc hl,hl
        exx
        add a,a
        jr nc,skip
        add hl,bc
        exx
        adc hl,bc
        exx
skip:   dec d
        jr nz,shift
        pop af
        dec a
        jr nz,prime
        ld (05b22h),hl
        exx
        ld (05b24h),hl
        exx
        ld a,3
        call bankkev
        call search
        jr z,compare
        ld a,4
        call bankkev
        call search
compare:
        ld hl,(05b20h)
        or a
        sbc hl,de
        jr c,keep
        ld (05b20h),de
keep:   ld hl,hands
        dec (hl)
        jp nz,next5
        ld hl,(05b20h)
        ex de,hl
        pop ix
        ret

; Lower bound binary search in a page of 2444 six-byte records.
; A match returns Z and score in DE. Miss returns NZ.
search: ld bc,0
        ld de,2444
bisect: ld h,b
        ld l,c
        or a
        sbc hl,de
        jr c,split
        ld a,1
        or a
        ret
split:  ld h,b
        ld l,c
        add hl,de
        srl h
        rr l
        push hl
        push de
        add hl,hl
        ld d,h
        ld e,l
        add hl,hl
        add hl,de
        ld de,0c003h
        add hl,de
        ld a,(05b25h)
        cp (hl)
        jr nz,differ
        dec hl
        ld a,(05b24h)
        cp (hl)
        jr nz,differ
        dec hl
        ld a,(05b23h)
        cp (hl)
        jr nz,differ
        dec hl
        ld a,(05b22h)
        cp (hl)
        jr nz,differ
        pop de
        pop de
        ld de,4
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        xor a
        ret
differ: pop de
        jr c,lower
        pop bc
        inc bc
        jr bisect
lower:  pop de
        jr bisect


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
        org 0b300h
extraMusic:
        include "native/playlist.asm"
musicEnd:
