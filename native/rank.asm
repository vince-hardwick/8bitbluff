; Above the shadow screen in bank 7. Only fixed RAM pages this bank.
; DB00 counts set bits in one byte. DFE0 isolates the highest bit.
; DC00 holds the small signed combination and category tables.
        org 0dd00h
        jp evaluateSeven
        jp scoreCards

; BB00 has a four-byte slot per card. The first three bytes are the
; address low byte of a suit mask and the two bytes of its rank bit.
suit0   equ 0bbd0h
suit1   equ suit0+2
suit2   equ suit0+4
suit3   equ suit0+6
allBits equ suit0+8
pairs   equ suit0+10
trips   equ suit0+12
quads   equ suit0+14
counts  equ 0dbh
choices equ 0dc00h
bases   equ choices+122

; SDCC passes (value address, card address) in HL, DE. Each Value is
; ordered by category, then by its defining ranks and finally kickers.
evaluateSeven:
        push hl
        ex de,hl
        ld b,7
        call classify
        pop bc
        ld (bc),a
        inc bc
        ld a,l
        ld (bc),a
        inc bc
        ld a,h
        ld (bc),a
        inc bc
        ld a,e
        ld (bc),a
        inc bc
        ld a,d
        ld (bc),a
        ret

; Detect a flush before ranking duplicates. Five cards in one suit leave
; too few other cards to form a full house or four of a kind.
checkSuit macro ptr
        ld bc,(ptr)
        ld l,c
        ld a,(hl)
        ld l,b
        add a,(hl)
        cp 5
        jp nc,isFlush
        endm

; Merge two suit pairs, one byte at a time. Each half yields a mask of
; ranks present and a mask of ranks present twice. A triple needs a
; double in one half and a single or double in the other.
merge macro off
        ld a,(suit0+off)
        ld b,a
        ld a,(suit1+off)
        ld c,a
        and b
        ld d,a
        ld a,b
        or c
        ld e,a
        ld a,(suit2+off)
        ld b,a
        ld a,(suit3+off)
        ld c,a
        and b
        ld h,a
        ld a,b
        or c
        ld l,a
        or e
        ld (allBits+off),a
        ld a,l
        and e
        or d
        or h
        ld (pairs+off),a
        ld a,l
        and d
        ld b,a
        ld a,e
        and h
        or b
        ld (trips+off),a
        ld a,d
        and h
        ld (quads+off),a
        endm

classify:
        ld de,0
        ld (suit0),de
        ld (suit1),de
        ld (suit2),de
        ld (suit3),de
        ld d,0bbh
collect:
        ld a,(hl)
        inc hl
        add a,a
        add a,a
        ld e,a
        push hl
        ld a,(de)
        ld l,a
        ld h,d
        inc e
        ld a,(de)
        or (hl)
        ld (hl),a
        inc l
        inc e
        ld a,(de)
        or (hl)
        ld (hl),a
        pop hl
        djnz collect

        ld h,counts
        checkSuit suit0
        checkSuit suit1
        checkSuit suit2
        checkSuit suit3
        merge 0
        merge 1
        ld hl,(quads)
        ld a,h
        or l
        jr nz,isQuad
        ld hl,(trips)
        ld a,h
        or l
        jr z,checkStraight
        call topBit
        ld de,(pairs)
        ld a,d
        xor h
        ld d,a
        ld a,e
        xor l
        ld e,a
        or d
        jr nz,isFull
checkStraight:
        ld hl,(allBits)
        call straight
        ld a,4
        ret nz
        ld hl,(trips)
        ld a,h
        or l
        jr nz,isTrip
        ld hl,(pairs)
        ld a,h
        or l
        jr z,isHigh
        call population
        cp 1
        jr nz,twoPair
        ld bc,0103h
        jr addKickers
isTrip: ld bc,0302h
        jr addKickers
twoPair:
        ld c,2
        call trim
        ld bc,0201h
        jr addKickers
isQuad: ld bc,0701h
addKickers:
        ld de,(allBits)
        ld a,d
        xor h
        ld d,a
        ld a,e
        xor l
        ld e,a
isFullOrKicker:
        push hl
        ex de,hl
        ld a,c
        cp 1
        jr nz,many
        call topBit
        jr finish
many:   call trim
finish: ex de,hl
        pop hl
        ld a,b
        ret
isFull: ld bc,0601h
        jr isFullOrKicker
isHigh: ld hl,(allBits)
        ld b,0
        jr five
isFlush:
        ld h,b
        ld l,c
        push hl
        call straight
        pop bc
        ld a,8
        ret nz
        ld h,b
        ld l,c
        ld b,5
five:   ld c,5
        call trim
        ld de,0
        ld a,b
        ret

; Keep C highest ranks. Removing a low bit handles a third pair or
; extra flush cards without reordering the original hand.
trim:   call population
        sub c
        ret z
        push bc
        ld b,a
drop:   ld d,h
        ld e,l
        dec de
        ld a,h
        and d
        ld h,a
        ld a,l
        and e
        ld l,a
        djnz drop
        pop bc
        ret
population:
        push hl
        push bc
        ld b,h
        ld h,counts
        ld a,(hl)
        ld l,b
        add a,(hl)
        pop bc
        pop hl
        ret

; Two tiny nibble tables replace a 256-byte highest-bit table.
topBit: ld a,h
        or a
        jr z,lowBit
        call byteTop
        ld h,a
        ld l,0
        ret
lowBit: ld a,l
        call byteTop
        ld l,a
        ld h,0
        ret
byteTop:
        cp 16
        jr c,lowNibble
        rrca
        rrca
        rrca
        rrca
        or 0f0h
        jr getNibble
lowNibble:
        or 0e0h
getNibble:
        ld l,a
        ld h,0dfh
        ld a,(hl)
        ret

; Intersect four successive left shifts with the original. Surviving
; bits are high cards of five-rank runs. Check the ace-low wheel last.
straight:
        ld d,h
        ld e,l
        rept 4
        add hl,hl
        ld a,h
        and d
        ld h,a
        ld a,l
        and e
        ld l,a
        endm
        or h
        jr nz,run
        bit 4,d
        jr z,noRun
        ld a,e
        and 15
        cp 15
        jr nz,noRun
        ld a,1
        jr haveRun
noRun:  xor a
        ret
run:    call topBit
        dec hl
        call population
        sub 2
haveRun:
        ld l,a
        ld h,0
        ld de,0
        or a
        ret

; Actual play also needs a stable 1..7462 score for the record book.
; Input B is the count after the entry shim. DE returns the final rank.
scoreCards:
        ld b,a
        call classify
        or a
        jr z,highCard
        cp 4
        jr z,regularRun
        cp 5
        jr z,flushScore
        cp 8
        jr z,flushRun
        cp 2
        jr z,twoPairScore

; A single pair, trips, a full house or quads each have a principal
; rank. Delete its position from the kicker mask, then index the base
; score of that rank within its category.
        ld c,0
        cp 1
        jr z,baseReady
        ld c,26
        cp 3
        jr z,baseReady
        ld c,52
        cp 6
        jr z,baseReady
        ld c,78
baseReady:
        call squeeze
        call baseScore
        ex de,hl
        jr kickers

; Remove both pair positions before ranking the one remaining kicker.
; The two-pair base is 3325 - 11 * (C(high,2) + low).
twoPairScore:
        push hl
        call topBit
        pop bc
        ld a,b
        xor h
        ld b,a
        ld a,c
        xor l
        ld c,a
        push bc
        call squeeze
        ld c,104
        call baseScore
        pop hl
        push bc
        call squeeze
        pop bc
        ld l,a
        add a,a
        add a,l
        add a,a
        add a,a
        sub l
        ld l,a
        ld a,c
        sub l
        ld c,a
        jr nc,lowSubtracted
        dec b
lowSubtracted:
        ex de,hl
        jr kickers
regularRun:
        ld de,1610
        jr subtract
flushRun:
        ld de,11
subtract:
        ex de,hl
        or a
        sbc hl,de
        ex de,hl
        ret
highCard:
        ld bc,7462
        jr kickers
flushScore:
        ld bc,1599
; Colexicographic rank of the remaining bits. For each set bit at
; position i, add -C(i,k) where k counts the set bits up to that point.
; The fifth row also accounts for the ten straights missing from the
; high-card and flush lists. Only the fifth row can contain a high ace.
kickers:
        ld de,choices
nextRank:
        srl h
        rr l
        jr nc,skipRank
        ld a,(de)
        add a,c
        ld c,a
        inc e
        ld a,(de)
        adc a,b
        ld b,a
        ld a,e
        add a,23
        ld e,a
skipRank:
        inc e
        inc e
        ld a,h
        or l
        jr nz,nextRank
        ld d,b
        ld e,c
        ret
; HL has one bit. DE holds kickers excluding that bit. Shift all
; higher positions down one and return the removed rank index in A.
squeeze:
        dec hl
        ld a,e
        and l
        ld b,a
        ld a,d
        and h
        push af
        srl d
        rr e
        ld a,l
        cpl
        and e
        or b
        ld e,a
        ld a,h
        cpl
        and d
        ld d,a
        pop af
        or d
        ld d,a
        jp population
baseScore:
        add a,a
        add a,c
        add a,bases-choices
        ld l,a
        ld h,0dch
        ld c,(hl)
        inc l
        ld b,(hl)
        ret
