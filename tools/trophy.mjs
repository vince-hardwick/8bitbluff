// Build opaque Spectrum tiles in the order used by the native sprite routine.
function sprite(name,w,h,pixel,colour){
 const data=[]
 for(let row=0;row<h;row++)for(let col=0;col<w;col++){
  data.push(colour(col,row))
  for(let y=0;y<8;y++){
   let bits=0
   for(let x=0;x<8;x++)bits=bits*2+Number(pixel(8*col+x,8*row+y))
   data.push(bits)
  }
 }
 console.log('static const u8 '+name+'[]={'+data.join(',')+'};')
}

// Mirror the goldsmith's profile around the centre line. Each row
// describes the distance from the centre to the edge of the bowl.
const bowl=[30,32,32,32,30,0,29,29,28,28,28,28,28,28,28,28,
 28,28,28,28,28,28,28,28,28,28,27,27,27,27,27,26,
 26,26,25,25,24,24,23,22,21,20,19,18,16,14,12,9,
 0,9,10,9,0,6,5,4,4,4,4,4,4,4,4,4,
 4,4,5,6,8,11,15,19,0,21,22,22,0,24,24,24,
 24,24,24,24,24,24,24,24,24,24,24,0,27,28,28,28]
const spade=[1,2,3,4,5,6,7,8,9,10,11,11,11,11,10,9,7,2,3,4,5,6]
function cup(x,y){
 const d=Math.abs(x-47.5)+0.5,w=bowl[y]
 // A stepped loop on each side joins the rim to the bowl.
 if(y>=8&&y<42){
  const edge=y<12?44+y-8:y<22?48:48-Math.floor((y-21)**2/16)
  if(d<=edge&&(y<13?d>=29:d>edge-5))return true
 }
 if(d>w)return false
 if(y>=77&&y<=90){
  if(d>=22||y<79||y>=89)return true
  return d<=15&&y>=81&&y<=86&&(d<11||d===13)
 }
 if(y>=14&&y<36&&d<=spade[y-14])return (y===29||y===30)&&d>2&&d<y-25
 if(y>=7&&y<46){
  if(y<10&&d<w-3)return false
  if(d===w-2||d===w-3)return false
  if(x<48&&d===w-7&&y<36)return false
  if(x>=48&&d>w-9&&d<w-3&&(x+y)%2===0)return false
 }
 return !(y>=54&&y<=67&&d===w-2)
}
sprite('cup',12,12,cup,(x,y)=>y===10?69:70)

// Pair a fixed knot with a travelling wave. A fork cut into the end
// makes the ribbon's movement visible against the black background.
for(let side=0;side<2;side++)for(let phase=0;phase<6;phase++){
 function ribbon(x,y){
  if(side)x=15-x
  if(y<9){
   const d=Math.abs(x-9)
   return (d<=4&&Math.abs(4-y)<=4-d/2&&d+y!==4)||(y<4&&x>=12)
  }
  const wave=Math.sin((y-8)*0.15-phase*Math.PI/3)
  const centre=8+Math.round(wave*Math.min(4,(y-8)/5))
  const offset=x-centre
  return Math.abs(offset)<=3&&offset!==-2&&y<51+Math.abs(offset)
 }
 sprite('ribbon'+side+phase,2,7,ribbon,(_,y)=>y===0?70:side?67:69)
}
for(let side=0;side<2;side++){
 const frames=Array.from({length:6},(_,i)=>'ribbon'+side+i)
 console.log('static const u8 *const side'+side+'[]={'+frames.join(',')+'};')
}
