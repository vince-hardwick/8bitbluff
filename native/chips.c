// Runs in the graphics bank, with the ULA reading the other screen.
#include "poker.h"

// Divide 32*value by the original chip supply. Extracting one binary
// digit per step keeps even a 19,998-chip match inside 16-bit arithmetic.
// Round to the closest chip, keeping a visible marker for any live value.
u8 units(u16 value){
 if(!value)return 0;
 u16 total=rules.st[0]+rules.st[1];
 if(value>=total)return 32;
 u8 count=0;
 for(u8 i=0;i<5;i++){
  count<<=1;
  value+=value;
  if(value>=total){count++;value-=total;}
 }
 if(value+value>=total)count++;
 return count?count:1;
}

// Start a second tower once three chips have landed. Thereafter they
// grow alternately. A rack has 32 steps on the same scale at all seats.
static void column(u8 x,u8 y,u8 n,u8 colour){
 for(u8 i=0;n;i++){
  u8 tile=235+2*min(n,5);
  at(x,y-i);
  ink=(i&1)&&n>4?(colour==GOLD?RED:WHITE):colour;
  paint(tile);paint(tile+1);
  if(n<=4)break;
  n-=4;
 }
}
void pile(u16 value,u8 bottom,u8 colour){
 u8 n=units(value);
 if(!n)return;
 u8 first=n<=3?n:min(16,(n+3)/2);
 column(n<=3?28:27,bottom,first,colour);
 column(29,bottom,n-first,colour);
}
