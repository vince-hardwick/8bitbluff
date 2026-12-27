; Chromatic note IDs. Zero lets a note fade, channels B and C share
; the chord numbers. The upper two bits in a lead note add articulation.
upTo equ 64
twice equ 128
downTo equ 192
C2 equ 1
Cs2 equ 2
D2 equ 3
Eb2 equ 4
E2 equ 5
F2 equ 6
Fs2 equ 7
G2 equ 8
Ab2 equ 9
A2 equ 10
Bb2 equ 11
B2 equ 12
C3 equ 13
Cs3 equ 14
D3 equ 15
Eb3 equ 16
E3 equ 17
F3 equ 18
Fs3 equ 19
G3 equ 20
Ab3 equ 21
A3 equ 22
Bb3 equ 23
B3 equ 24
C4 equ 25
Cs4 equ 26
D4 equ 27
Eb4 equ 28
E4 equ 29
F4 equ 30
Fs4 equ 31
G4 equ 32
Ab4 equ 33
A4 equ 34
Bb4 equ 35
B4 equ 36
C5 equ 37
Cs5 equ 38
D5 equ 39
chC equ 128+0
chCi equ 128+1
chC7 equ 128+2
chG equ 128+3
chGi equ 128+4
chG7 equ 128+5
chF equ 128+6
chFi equ 128+7
chF7 equ 128+8
chD equ 128+9
chD7 equ 128+10
chDm equ 128+11
chDm7 equ 128+12
chA equ 128+13
chA7 equ 128+14
chAm equ 128+15
chE7 equ 128+16
chEm equ 128+17
chB7 equ 128+18
chBb equ 128+19
chBbi equ 128+20
chFm equ 128+21
chEd equ 128+22
chGm equ 128+23

; The Cut Card Rag in C. A clipped three-note call with a late answer.
scoreA:
; The call hangs over beat three. The stride keeps time underneath.
        db E4,0,G4,A4,0,G4,E4,0
        db 0,C4,E4,0,upTo+G4,E4,C4,B3
        db A3,0,Cs4,E4,0,twice+A4,G4,E4
        db F4,0,D4,A3,0,C4,D4,0
        db Fs4,0,A4,C5,0,A4,Fs4,D4
        db 0,G4,B3,0,D4,F4,E4,D4
        db E4,C4,0,G3,A3,0,E4,D4
        db C4,0,0,0,G3,B3,D4,F4
; A varied return takes a detour through the dominant of F.
        db E4,0,G4,A4,0,G4,twice+E4,C4
        db 0,C4,E4,0,G4,Bb4,A4,G4
        db A4,0,F4,C4,0,A3,C4,D4
        db 0,Eb4,F4,0,Ab4,F4,Eb4,C4
        db E4,0,G4,C5,0,B4,A4,G4
        db Fs4,D4,0,A3,B3,0,F4,D4
        db C4,0,E4,G4,0,E4,D4,B3
        db C4,0,0,0,C3,E3,G3,Bb3
; Trio. Keep the answering figure in a lower register.
        db A3,C4,0,F4,0,C4,A3,F3
        db 0,G3,Bb3,D4,0,C4,Bb3,G3
        db A3,C4,0,F4,0,A4,G4,F4
        db E4,0,upTo+G4,0,E4,C4,0,Bb3
        db A3,C4,0,F4,0,C4,A3,C4
        db D4,0,F4,Ab4,0,F4,D4,B3
        db C4,0,E4,A4,G4,0,E4,C4
        db B3,0,D4,0,G4,0,F4,0
; Last strain. A stop before the final climb.
        db E4,0,G4,A4,0,G4,E4,C4
        db 0,B3,E4,0,Ab4,B4,0,G4
        db A4,0,E4,C4,0,twice+E4,D4,C4
        db B3,D4,0,F4,D4,0,B3,G3
        db E4,0,G4,C5,0,A4,G4,E4
        db F4,0,A4,D4,0,B3,D4,F4
        db E4,G4,0,C5,0,0,B4,D4
        db C4,0,G3,C4,0,0,D4,Fs4

scoreB:

        db C3,chC,G2,chC,C3,chC,G2,chCi
        db E2,chCi,G2,chC,C3,chC,B2,0
        db A2,chA7,E3,chA,A2,chA7,Cs3,chA
        db D3,chDm,A2,chDm,D3,chDm7,A2,chDm
        db D3,chD7,A2,chD,D3,chD7,F2,Fs2
        db G2,chG,D3,chG,G2,chG7,D3,chG7
        db C3,chC,G2,chCi,A2,chAm,E2,chAm
        db D3,chD7,A2,chD7,G2,0,B2,0

        db C3,chC,G2,chC,E3,chCi,G2,chC
        db C3,chC7,E3,chC7,G2,chC7,C3,chC7
        db F2,chF,C3,chFi,F2,chF,A2,chFi
        db Ab2,chFm,C3,chFm,F2,chFm,Ab2,0
        db G2,chC,C3,chCi,A2,chA7,E3,chA
        db D3,chD,A2,chD7,G2,chG7,D3,chG7
        db C3,chC,E3,chCi,G2,chG7,B2,chG7
        db C3,chC,G2,chC,C2,0,C3,chC7

        db F2,chFi,C3,chF,F2,chFi,A2,chF
        db G2,chGm,D3,chGm,C3,chC7,G2,chC7
        db F2,chF,C3,chFi,A2,chF,F2,chFi
        db C3,chC7,G2,chC7,C3,chC7,E3,0
        db F2,chFi,C3,chF,A2,chFi,F2,chF
        db B2,chEd,F3,chFm,B2,chEd,D3,0
        db C3,chCi,G2,chC,A2,chAm,E3,chAm
        db G2,chG,D3,chG,G2,0,G2,chG7

        db C3,chC,G2,chCi,C3,chC,E3,chCi
        db E2,chE7,B2,chE7,E3,chE7,Ab2,0
        db A2,chAm,E3,chAm,A2,chAm,G2,0
        db G2,chG7,D3,chG7,B2,chG7,G2,0
        db C3,chC,E3,chCi,A2,chA7,E3,chA7
        db D3,chDm,A2,chDm7,G2,chG7,D3,chG7
        db C3,chC,E3,chCi,0,0,G2,chG7
        db C3,chC,G2,chCi,C2,0,D3,chD7
