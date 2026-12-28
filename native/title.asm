; Called in bank 7 with the shadow screen visible. Each step takes
; two frames. Keep scanning the keyboard and playing AY on every halt.
        org 0fc00h
mapram  equ 06052h
key     equ 05b02h
        ld (phase),a
        or a
        jr z,still
        cp 73
        jr nc,still
        ld d,058h
        call draw
        halt
        ld a,(key)
        or a
        ret nz
        ld a,017h
        call mapram
        ld d,0d8h
        call draw
        halt
        ld a,01fh
        jp mapram
still:  halt
        ld a,(key)
        or a
        ret nz
        halt
        ret
phase:  db 0

; Restore the original three attribute rows before each sweep.
draw:   ld a,(phase)
        cp 40
        jr nc,glint
        push de
        ld e,0
        ld hl,inks
        ld bc,96
        ldir
        pop de
        ld a,(phase)
        dec a
        ld e,0
        call shine
        ld e,32
        dec a
        call shine
        ld e,64
        dec a
shine:  ld c,a
        ld b,70
        call tint
        dec a
; White on cyan and gold, cyan on the white BLUFF columns.
        ld b,71
        cp 16
        jr c,centre
        cp 29
        jr nc,centre
        ld b,69
centre: call tint
        dec a
        ld b,70
        call tint
        ld a,c
        ret
tint:   cp 32
        ret nc
        ld h,0
        ld l,a
        add hl,de
        ld (hl),b
        ret

; Eleven steps per stack. Each five-cell strip holds the original
; followed by four sizes of star. Each record starts with the low
; address byte, common to the attribute and all eight scanlines.
glint:  sub 40
        ld hl,stacks
        ld bc,50
next:   cp 11
        jr c,pose
        sub 11
        add hl,bc
        jr next
pose:   ld b,0
        ld c,a
        push hl
        ld hl,sizes
        add hl,bc
        ld c,(hl)
        pop hl
        add hl,bc
        ld e,(hl)
        inc hl
        inc d
        inc d
        ld a,(hl)
        ld (de),a
        ld a,d
        sub 10
        ld d,a
        ld b,8
row:    inc hl
        ld a,(hl)
        ld (de),a
        inc d
        djnz row
        ret
sizes:  db 10,20,30,40,40,30,20,10,0,0,0
inks:   incbin "build/title-inks.bin"
stacks: incbin "build/glints.bin"
