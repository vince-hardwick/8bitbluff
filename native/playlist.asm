; Two eighth-note lengths in 50 Hz frames, followed by two pointers.
playlist:
        db 14,13
        dw scoreA,cutLevels
songBytes equ $-playlist
        db 12,12
        dw jumpA,jumpLevels
        db 15,15
        dw velvetA,velvetLevels
        db 16,10
        dw playingScore,cutLevels
        db 17,17
        dw playingScore,velvetLevels
        db 11,11
        dw playingScore,jumpLevels
playlistEnd:
; Opening, repeat point and exclusive end in six-byte playlist entries.
; Free play opens with River Swing, then loops through all four.
loops:  db 0,0,18, 0,0,6, 6,6,12, 12,12,18
        db 18,18,24, 24,24,30, 30,30,36, 18,0,24

; Integer AY tone periods. C2 to D5, with the first entry unused.
periods: dw 0
        dw 1695,1599,1510,1425,1345,1270,1198,1131,1068,1008,951,898
        dw 847,800,755,712,673,635,599,566,534,504,476,449
        dw 424,400,377,356,336,317,300,283,267,252,238,224
        dw 212,200,189
periodEnd:
; Each pair is sounded simultaneously on B and C.
dyads:
        db E3,G3          ; chC
        db G3,C4          ; chCi
        db E3,Bb3          ; chC7
        db G3,B3          ; chG
        db B3,D4          ; chGi
        db F3,B3          ; chG7
        db F3,A3          ; chF
        db A3,C4          ; chFi
        db A3,Eb4          ; chF7
        db Fs3,A3          ; chD
        db Fs3,C4          ; chD7
        db F3,A3          ; chDm
        db F3,C4          ; chDm7
        db A3,Cs4          ; chA
        db G3,Cs4          ; chA7
        db E3,A3          ; chAm
        db Ab3,D4          ; chE7
        db G3,B3          ; chEm
        db A3,Eb4          ; chB7
        db F3,Bb3          ; chBb
        db Bb3,D4          ; chBbi
        db Ab3,C4          ; chFm
        db G3,Bb3          ; chEd
        db G3,Bb3          ; chGm
dyadEnd:

; A new envelope value every two frames. Shorter chords leave air
; between the bass beats. The final rag has a gentler, longer tail.
leftLevels:   db 6,7,6,5,4,2,0,0, 5,6,5,3,2,0,0,0
cutLevels:    db 6,7,6,6,5,4,4,3,3,2,2,1,1,0,0,0
jumpLevels:   db 7,6,6,5,4,4,3,2,1,1,0,0,0,0,0,0
velvetLevels: db 5,6,6,6,5,5,4,4,3,3,3,2,2,1,1,0

; Double or Nothing in G. A quick two-step with offbeat octave jumps.
jumpA:
; Jump up an octave from the short pickup.
        db G3,D4,0,B3,0,G4,D4,B3
        db G3,0,twice+G4,0,Fs4,E4,D4,0
        db Cs4,E4,0,A3,0,G4,E4,Cs4
        db D4,0,A3,0,0,D4,E4,Fs4
        db G4,B3,0,D4,0,B4,G4,D4
        db 0,upTo+E4,C4,G3,0,E4,Fs4,G4
        db A4,0,Fs4,D4,0,C4,B3,A3
        db G3,0,B3,D4,G4,0,0,D4
; The same rhythmic question gets a descending answer.
        db G3,D4,0,B3,0,G4,D4,B3
        db G3,0,B4,0,A4,G4,Fs4,D4
        db E4,C4,0,G3,0,twice+E4,Fs4,G4
        db 0,A4,G4,Fs4,0,D4,E4,Fs4
        db G4,D4,0,B3,0,G3,A3,B3
        db C4,E4,0,G4,E4,0,C4,A3
        db D4,0,Fs4,A4,0,C5,B4,A4
        db G4,0,B3,G3,0,0,Fs3,G3
; Stop-time in E minor. The gaps belong to the melody.
        db B3,0,0,E4,0,B3,G3,B3
        db 0,Eb4,Fs4,0,A4,0,Fs4,B3
        db G4,0,0,B3,0,E4,G4,B4
        db A4,0,G4,Fs4,E4,0,B3,G3
        db C4,0,0,E4,0,C4,A3,C4
        db 0,Cs4,E4,0,G4,0,E4,Cs4
        db D4,A3,0,D4,0,Fs4,A4,C5
        db B4,A4,0,Fs4,0,D4,0,0
; Turn the opening upside down for the final strain.
        db B4,G4,0,D4,0,B3,D4,G4
        db B3,0,twice+G4,0,A4,G4,E4,D4
        db C4,E4,0,G4,0,E4,C4,G3
        db A3,0,C4,Eb4,0,Fs4,A4,0
        db G4,B3,0,E4,0,G4,B4,E4
        db 0,upTo+A4,E4,Cs4,D4,0,Fs4,A4
        db G4,D4,0,B3,0,A3,C4,Fs4
        db G4,0,D4,G3,0,0,G3,B3

jumpB:

        db G2,chG,D3,chGi,G2,chG,D3,chGi
        db B2,chG,D3,chGi,G2,chG,B2,0
        db A2,chA,E3,chA7,A2,chA,E3,chA7
        db D3,chD,A2,chD7,D3,0,A2,chD
        db G2,chG,D3,chGi,B2,chG,D3,chGi
        db C3,chC,G2,chCi,C3,chC,E3,0
        db D3,chD,A2,chD,D3,chD7,A2,chD7
        db G2,chG,B2,chG,D3,0,D2,0

        db G2,chG,D3,chG,G2,chGi,D3,chG
        db B2,chG,D3,chG,G2,chGi,B2,chG
        db C3,chC,G2,chCi,C3,chC,E3,chCi
        db D3,chD,A2,chD7,D3,chD,A2,0
        db G2,chG,D3,chGi,G2,chG,B2,0
        db A2,chAm,E3,chAm,A2,chA7,E3,chA
        db D3,chD7,A2,chD,D3,chD7,A2,chD7
        db G2,chG,D3,chGi,G2,0,Fs2,G2

        db E2,chEm,0,0,B2,chEm,0,0
        db B2,chB7,0,0,Fs2,chB7,0,0
        db E2,chEm,0,0,B2,chEm,E3,0
        db A2,chAm,E3,chAm,B2,chEm,E2,0
        db A2,chAm,0,0,E3,chAm,0,0
        db A2,chA7,0,0,E3,chA7,A2,0
        db D3,chD,A2,chD,D3,chD7,A2,0
        db G2,chG,D3,chD,A2,chD,D3,chD7

        db G2,chG,D3,chGi,B2,chG,D3,chG
        db G2,chG,D3,chG,G2,chG7,D3,chG7
        db C3,chC,G2,chCi,C3,chC,E3,chCi
        db A2,chB7,Fs2,chB7,B2,chB7,D3,Eb3
        db E2,chEm,B2,chEm,E3,chEm,B2,0
        db A2,chA7,E3,chA,D3,chD7,A2,chD
        db G2,chG,B2,chGi,D3,chD7,D2,chD7
        db G2,chG,D3,chG,G2,0,G2,chG7

; Velvet Table in F. A relaxed rag with a D minor middle strain.
velvetA:
; The tune anticipates beat one of every second bar.
        db A3,0,C4,0,D4,C4,0,A3
        db 0,G3,Bb3,0,0,D4,0,C4
        db 0,A3,C4,0,upTo+F4,0,E4,C4
        db D4,0,0,A3,0,G3,A3,0
        db Bb3,0,D4,0,F4,D4,0,Bb3
        db 0,A3,C4,0,0,F4,0,D4
        db 0,G3,Bb3,0,C4,Bb3,G3,E3
        db F3,0,0,0,A3,C4,0,E4
; The treble voice takes over the late answer.
        db F4,0,A4,0,G4,F4,0,C4
        db 0,Bb3,D4,0,0,G4,0,E4
        db 0,F4,A4,0,C5,0,A4,F4
        db G4,0,0,E4,0,C4,Bb3,G3
        db A3,0,C4,0,Eb4,C4,0,A3
        db 0,Bb3,D4,0,0,F4,0,Bb3
        db A3,C4,0,F4,0,E4,C4,G3
        db F3,0,0,0,E3,G3,Bb3,Cs4
; A quieter walking bass.
        db D4,A3,0,F3,A3,0,D4,E4
        db F4,0,E4,D4,0,0,C4,A3
        db G3,D4,0,Bb3,D4,0,G4,F4
        db E4,0,Cs4,A3,0,0,A3,Cs4
        db D4,A3,0,F3,A3,0,D4,F4
        db E4,0,C4,G3,0,A3,C4,0
        db Bb3,twice+D4,0,G4,F4,0,D4,Bb3
        db C4,0,E4,0,Bb3,G3,0,E3
; The last phrase opens out and turns back to C.
        db A3,0,C4,0,D4,C4,0,A3
        db 0,G3,Bb3,0,0,D4,0,F4
        db 0,upTo+E4,G4,0,A4,G4,0,E4
        db F4,0,0,C4,0,A3,C4,Eb4
        db D4,0,F4,Bb4,0,A4,F4,D4
        db C4,0,A3,0,0,downTo+E4,D4,C4
        db A3,C4,0,F4,A4,0,G4,E4
        db F4,0,0,0,G3,0,B3,D4

velvetB:

        db F2,chF,C3,chFi,A2,chF,C3,chFi
        db G2,chGm,D3,chGm,C3,chC7,G2,0
        db F2,chF,C3,chFi,A2,chF,C3,chFi
        db D3,chDm,A2,chDm,F2,chF,D3,0
        db Bb2,chBb,F2,chBbi,Bb2,chBb,D3,chBbi
        db A2,chF,C3,chFi,F2,chF,A2,0
        db G2,chGm,D3,chGm,C3,chC7,G2,chC7
        db F2,chF,C3,chFi,F2,0,C3,chC7

        db F2,chFi,C3,chF,A2,chFi,C3,chF
        db G2,chGm,D3,chGm,C3,chC7,G2,chC7
        db F2,chF,C3,chFi,F2,chF,A2,0
        db C3,chC7,G2,chC7,C3,chC7,E3,0
        db F2,chF7,C3,chF7,F2,chF7,A2,chF7
        db Bb2,chBb,F2,chBbi,D3,chBb,F2,0
        db A2,chF,C3,chFi,C3,chC7,G2,chC7
        db F2,chF,C3,chF,A2,0,A2,chA7

        db D3,0,C3,0,Bb2,chBb,A2,chDm
        db D3,chDm,C3,0,Bb2,chBb,A2,chDm
        db G2,chGm,A2,0,Bb2,chGm,D3,chGm
        db A2,chA7,E3,chA7,A2,0,E3,0
        db D3,0,C3,0,Bb2,chBb,A2,chDm
        db C3,chC,G2,chC,A2,chAm,E3,0
        db G2,chGm,D3,chGm,Bb2,chGm,G2,0
        db C3,chC7,G2,chC7,C3,0,G2,chC7

        db F2,chF,C3,chFi,A2,chF,C3,chFi
        db G2,chGm,D3,chGm,Bb2,chBb,D3,chGm
        db C3,chC7,G2,chC7,C3,chC7,E3,0
        db F2,chF,C3,chFi,F2,chF7,A2,chF7
        db Bb2,chBb,F2,chBbi,D3,chBb,F2,0
        db F2,chF,A2,chFi,C3,chC7,E3,0
        db F2,chF,C3,chFi,C3,chC7,G2,chC7
        db F2,chF,C3,0,G2,chG7,D3,chG7
