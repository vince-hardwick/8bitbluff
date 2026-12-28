; Original three-voice AY rags. Fixed RAM lets the interrupt play on
; while a hand is evaluated or the shadow screen is paged in.
noteclock   equ 05b14h
position    equ 05b15h
envA        equ 05b16h
envB        equ 05b17h
chordActive equ 05b18h
targetNote  equ 05b19h
nextSong    equ 05b1ah
graceTicks  equ 05b1bh
durations   equ 05b30h
scorePtr    equ durations+2
curvePtr    equ durations+4
loopStart   equ 05b38h
loopEnd     equ 05b39h
selection   equ 05b3ah

noeffect:
        ld a,(music)
        or a
        jr nz,tune
        ld a,(noteclock)
        or a
        ret z
; Retain the next step on mute. Cancel any queued grace note and
; silence channel C only when it belongs to the accompaniment.
quiet:
        xor a
        ld (noteclock),a
        ld (graceTicks),a
        ld hl,00f20h
        ld (envA),hl
        ld de,0800h
        call ay
        ld de,0900h
        call ay
        ld a,(chordActive)
        or a
        ret z
        xor a
        ld (chordActive),a
        ld de,0a00h
        jp ay

tune:   ld hl,noteclock
        ld a,(hl)
        or a
        jr z,trigger
        dec (hl)
        jr z,trigger
        ld hl,graceTicks
        ld a,(hl)
        or a
        jp z,envelopes
        dec (hl)
        jp nz,envelopes
        ld a,(targetNote)
        call strike
        jp envelopes

trigger:
        ld a,(position)
        or a
        call z,loadSong
        ld c,a
        inc a
        ld (position),a
        ld b,0
        ld a,(durations)
        bit 0,c
        jr z,beat
        ld a,(durations+1)
beat:   ld (noteclock),a
        ld hl,(scorePtr)
        add hl,bc
        ld a,(hl)
        inc h                   ; accompaniment follows exactly 256 bytes later
        push hl
        call melody
        pop hl
        ld a,(hl)
        or a
        jr z,envelopes
        jp p,bassNote

; A high bit in the left hand selects a chord. Use both B and C for
; a real two-note stab. If an effect owns C the lower note still plays.
        add a,a
        ld c,a
        ld b,0
        ld hl,dyads
        add hl,bc
        ld a,(hl)
        push af
        inc hl
        ld a,(effect+1)
        or a
        jr nz,lowerOnly
        inc a
        ld (chordActive),a
        ld a,(hl)
        ld d,4
        call pitch
lowerOnly:
        ld a,16
        ld (envB),a
        pop af
        jr leftHand
bassNote:
        ld hl,envB
        ld (hl),0
        ld hl,chordActive
        ld (hl),0
leftHand:
        ld d,2
        call pitch

; Piano-like attacks, then a quick fall. A single envelope drives
; both notes of a chord, with the top note one AY level softer.
envelopes:
        ld hl,envA
        ld a,(hl)
        cp 32
        jr nc,leftShape
        inc (hl)
        srl a
        ld c,a
        ld b,0
        ld hl,(curvePtr)
        add hl,bc
        ld e,(hl)
        ld d,8
        call ay
leftShape:
        ld hl,envB
        ld a,(hl)
        and 15
        cp 15
        ret z
        ld a,(hl)
        inc (hl)
        srl a
        ld c,a
        ld b,0
        ld hl,leftLevels
        add hl,bc
        ld e,(hl)
        ld d,9
        call ay
        ld a,(chordActive)
        or a
        ret z
        ld a,e
        or a
        jr z,upperLevel
        dec e
upperLevel:
        ld d,10
        jp ay

; The low six bits name a chromatic pitch. A two-frame approach from
; below or above, or a second attack halfway through the step, fits in
; the two spare bits. Zero leaves the previous lead note to decay.
melody: or a
        ret z
        ld c,a
        and 63
        bit 6,c
        jr nz,approach
        bit 7,c
        jr z,strike
        ld (targetNote),a
        ld a,(noteclock)
        srl a
        ld (graceTicks),a
        ld a,(targetNote)
        jr strike
approach:
        ld (targetNote),a
        ld hl,graceTicks
        ld (hl),2
        dec a
        bit 7,c
        jr z,strike
        inc a
        inc a
strike: ld hl,envA
        ld (hl),0
        ld d,0
pitch:  add a,a
        ld c,a
        ld b,0
        ld hl,periods
        add hl,bc
        ld e,(hl)
        call ay
        inc hl
        inc d
        ld e,(hl)
        jp ay

loadSong:
        ld a,(nextSong)
        ld c,a
        ld b,0
        ld hl,playlist
        add hl,bc
        ld de,durations
        ld bc,songBytes
        ldir
        add a,songBytes
        ld hl,loopEnd
        cp (hl)
        jr c,haveSong
        ld a,(loopStart)
haveSong:
        ld (nextSong),a
        xor a
        ret

        include "native/rags.asm"
