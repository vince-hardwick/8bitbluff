; Proportional type for the 128K ULA. The code and two original fonts
; live together in RAM 6. No ROM calls or host-side drawing at runtime.
        org 0e150h
        jp print
        jp glyph
        jp measure

pen     equ 05b40h             ; pixel x, y
ink     equ 05b0bh             ; bit 7 selects the small typeface
font:   ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,(ink)
        and 128
        rlca
        rlca
        add a,0dah            ; starts at DB00h for code 32
        add a,h
        ld h,a
        ret

; SDCC: the pointer is passed in HL and an 8-bit result returns in A.
measure:
        ex de,hl
        ld c,0
widthLoop:
        ld a,(de)
        or a
        jr z,widthDone
        call font
        ld a,(hl)
        add a,c
        ld c,a
        inc de
        jr widthLoop
widthDone:
        ld a,c
        ret

print:  ld a,(hl)
        or a
        ret z
        inc hl
        push hl
        call glyph
        pop hl
        jr print

glyph:  call font
        ld b,(hl)             ; advance, including one pixel of tracking
        inc hl
        push hl
        ld hl,(pen)
        ld a,l
        add a,b
        ld (pen),a
        ld a,l
        and 7
        ld c,a
        add a,b
        cp 10                 ; offset + (advance-1) > 8
        ld b,0
        jr c,narrow
        inc b
narrow: ld a,c
        xor 7
        add a,a
        add a,a
        ld (skip+1),a         ; jump past shifts we don't need

; Attribute address = 5800h + 32*(y / 8) + x / 8.
        ld a,l
        rrca
        rrca
        rrca
        and 31
        ld l,a
        ld a,h
        rlca
        rlca
        and 0e0h
        or l
        ld l,a
        ld a,h
        and 7
        ld c,a
        ld a,h
        rlca
        rlca
        and 3
        add a,058h
        ld h,a
        push hl
        ld a,(ink)
        ld d,7
        bit 7,a
        jr z,tall
        ld d,5
tall:   and 127
        ld e,a
        call colour
        ld a,c
        add a,d
        cp 9
        jr c,single
        ld a,l
        add a,32
        ld l,a
        jr nc,lower
        inc h
lower:  call colour
single: pop hl
        ld a,h
        sub 058h
        rlca
        rlca
        rlca
        or c
        or 040h
        ld h,a
        ld b,d
        pop de

; Shift each bitmap row across up to two bytes. OR preserves neighbours
; sharing the same byte. Dynamic bands are erased before being replaced.
scan:   ld a,(de)
        inc de
        ld c,0
skip:   jr shifts
shifts: rept 7
        srl a
        rr c
        endm
        or (hl)
        ld (hl),a
        ld a,c
        or a
        jr z,nextLine
        inc l
        or (hl)
        ld (hl),a
        dec l
nextLine:
        inc h
        ld a,h
        and 7
        jr nz,more
        ld a,l
        add a,32
        ld l,a
        jr c,more
        ld a,h
        sub 8
        ld h,a
more:   djnz scan
        ret
colour: ld (hl),e
        bit 0,b
        ret z
        inc l
        ld (hl),e
        dec l
        ret
typeEnd:
