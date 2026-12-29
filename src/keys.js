// The Z80 selects a key group at each input prompt (5B13h). These
// buttons are a small keyboard, never an alternate poker controller.
const space=' ',enter='\r'
const deal=[space,'Deal','yellow'],back=[space,'Back'],cancel=[space,'Cancel']
const ok=[enter,'Confirm','mint'],setup=['S','Setup'],records=['L','Records'],help=['H','Help']
const modes=['G','Modes','yellow'],event=['S','Event'],title=['T','Title']
const graph=['G','Graph'],music=['M','Music'],options=[['B','Odds'],music,graph]
const achievements=['A','Achievements','yellow']
const trophies=['T','Trophies','mint']
const titleShortcut=['Z','Title']
const menu=[options,[setup,records,help,titleShortcut]]
const eventKeys=[options,[event,records,help,titleShortcut]]
const noOdds=[[music,graph],[event,records,help,titleShortcut]]
const keys=s=>[...s].map(c=>[c])
const play=(call,raise,options=menu)=>['Table keys',[
 [['F','Fold',call==='Check'?'off':'rose'],['C',call,'mint'],['R',raise||'Raise',raise?'yellow':'off']],
 ...options
]]
// These keys mirror the Spectrum menus. Numeric values and presets
// are selected, validated and saved entirely on the Z80.
const setupKeys=(action,restart=false)=>['Game setup',[
 [['2','Rename'],['3','You'],['4','CPU'],['D','Timer']],
 [['6','Blinds'],['7','Stacks'],['8','Interval'],['9','Suits'],['0','Table']],
 [['E','Show Odds'],['5','CPU skill'],['Q','Music'],['A','Tracks'],['W','Sound FX']],
 [[enter,action,'mint'],modes,title,...(restart?[['N','Restart']]:[])]
]]
const apply=[cancel,[enter,'Apply','mint']]
const presets=labels=>labels.map((label,i)=>[String(i+1),label])
const guide=['Help',[[['1','Hands'],['2','Ties'],['3','How to play']],[back]]]
const playerRecords=['Player records',[[achievements,trophies],[back,titleShortcut]]]
const leagueControls=[['F','Fixtures'],['N','New season'],[space,'Modes'],titleShortcut]
const panels={
 1:['Game keys',[[deal,modes,['D','Data']],[setup,records,help]]],
 56:['Game keys',[[[space,'Resume','yellow'],modes,['D','Data']],[setup,records,help]]],
 57:['Saved game',[[[enter,'Continue','mint'],['N','New match','rose'],[space,'Title']]]],
 2:play('Call','Raise'),
 3:['Bet size',[
  [['1','⅓ pot'],['2','½ pot'],['3','¾ pot']],
  [['M','Min'],['P','Pot'],['A','Max']],
  [['O','Less'],['I','More'],['N','Number']],
  [cancel,ok,titleShortcut]
 ]],
 4:['Enter amount',[keys('12345'),keys('67890'),[['D','Erase'],cancel,ok]]],
 5:setupKeys('Play'),
 6:['Player name',[keys('QWERTYU'),keys('IOPASDF'),keys('GHJKLZX'),keys('CVBNM'),[['0','Erase'],cancel,[enter,'Save','mint']]]],
 7:playerRecords,
 8:['Confirm?',[[['N','No'],['Y','Yes','yellow']]]],
 9:['Next deal',[[[space,'Continue','yellow']],...menu]],
 10:playerRecords,
 11:play('Check','Raise'),
 12:play('Call',null),
 13:play('Check','Bet'),
 14:setupKeys('Resume',true),
 15:setupKeys('New match'),
 16:['Blinds',[
  presets(['5 / 10','10 / 20','25 / 50','50 / 100']),
  [['A','Auto ×2'],['5','Small'],['6','Big']],[...apply,titleShortcut]
 ]],
 17:['Chip stacks',[
  presets(['500','1,000','2,000','5,000']),
  [['A','Both'],['5','Yours'],['6','CPU']],[...apply,titleShortcut]
 ]],
 18:['Suit colours',[
  presets(['Classic','4-colour','Mono','Red/blue']),
  [['R','Spades'],['T','Hearts'],['Y','Clubs'],['U','Diamonds']],apply
 ]],
 19:guide,
 20:guide,
 21:['Game modes',[
  [['1','Championship'],['2','Expert Cup']],
  [['3','Chip & chair'],['4','Sudden death'],['5','Comeback']],
  [['6','Flying blind'],['7','High roller'],['8','Clean sweep']],
  [['9','League','yellow'],[space,'Setup'],titleShortcut]
 ]],
 22:['Event details',[[back,[enter,'Start','mint']]]],
 23:['Event paused',[[[space,'Resume','mint'],title,['X','Quit','rose']]]],
 24:['Event result',[[[space,'Modes'],graph,[enter,'Play again','mint'],titleShortcut]]],
 25:['Round won',[[[enter,'Next round','mint'],title,['X','Quit','rose']]]],
 26:play('Call','Raise',noOdds),
 27:play('Call',null,noOdds),
 28:play('Check','Raise',noOdds),
 29:play('Check','Bet',noOdds),
 30:['Event finished',[[[space,'Result','yellow']],[records,graph,help,titleShortcut]]],
 31:['Next deal',[[[space,'Continue','yellow']],...eventKeys]],
 32:['Next deal',[[[space,'Continue','yellow']],...noOdds]],
 33:play('Call','Raise',eventKeys),
 34:play('Call',null,eventKeys),
 35:play('Check','Raise',eventKeys),
 36:play('Check','Bet',eventKeys),
 37:['Choose your opponent',[
  presets(['Rex','Ace','Ruby','Duke']),
  [['5','Pearl'],['6','Spike'],['7','Tess'],['8','Ivy']],
  [back]
 ]],
 38:['Table theme',[
  presets(['Classic','Midnight','Casino']),
  [['4','Royal'],['5','Monochrome']],apply
 ]],
 39:['Match stats',[
  [['1','Previous'],['2','Next']],
  [['3','Page back'],['4','Page ahead']],
  [['5','First'],['0','Latest'],back]
 ]],
 40:['Outs',[[back]]],
 41:['Outs',[[['1','Previous'],['2','Next']],[back]]],
 42:['League',[[[space,'Modes'],[enter,'Start','mint']]]],
 43:['Standings',[[[enter,'Play match','mint']],leagueControls]],
 44:['Fixtures',[[['1','Previous'],['2','Next'],[space,'Table'],titleShortcut]]],
 45:['League paused',[[[space,'Resume','mint'],title,['X','Leave match','rose']]]],
 46:['Final standings',[leagueControls]],
 47:['Your bye',[[[enter,'Simulate round','mint']],leagueControls]],
 48:['Match finished',[[[space,'Standings','yellow']],[records,graph,help,titleShortcut]]],
 49:['Achievements',[[['1','Previous'],['2','Next']],[trophies,back,titleShortcut]]],
 50:['Trophy cabinet',[
  [['1','Previous page'],['2','Next page']],
  [['3','Previous award'],['4','Next award']],[back,titleShortcut]
 ]],
 53:['Player data',[[['1','Export','mint'],['2','Import','yellow']],[[space,'Title']]]],
 55:['Replace player data?',[[['N','Cancel'],['Y','Replace','rose']]]],
 51:['Music tracks',[
  presets(['Auto','Original rags']),
  [['3','Cut Card Rag'],['4','Double or Nothing'],['5','Velvet Table']],
  [['6','River Swing'],['7','After Hours'],['8','Final Table']],
  [cancel,[enter,'Save','mint']]
 ]]
}
for(const mode of [9,30,31,32,48])panels[mode][1][0].push(achievements)
// Bit 6 comes from the Spectrum only when this decision allows Outs.
for(const mode of [2,11,12,13,33,34,35,36]){
 const [title,[actions,controls,menu]]=panels[mode]
 panels[mode|64]=[title,[actions,[...controls,['O','Outs','yellow']],menu]]
}
export function keypad(send){
 const pad=document.querySelector('#pad'),legend=pad.querySelector('h2'),board=pad.querySelector('#keys')
 let active=0
 function update(mode){
  if(!panels[mode]){
   // Buffer rapid typing while a name or number is being redrawn.
   if(active&&active!==4&&active!==6&&!pad.hasAttribute('aria-disabled'))pad.setAttribute('aria-disabled','true')
   return
  }
  if(pad.hasAttribute('aria-disabled'))pad.removeAttribute('aria-disabled')
  if(mode===active)return
  active=mode
  const [heading,rows]=panels[mode]
  legend.textContent=heading
  board.replaceChildren(...rows.map(row=>{
   const group=document.createElement('div')
   group.className='row'
   for(const [key,label='',tone=''] of row){
    const button=document.createElement('button')
    button.type='button'
    button.className=tone
    button.disabled=tone==='off'
    const cap=document.createElement('b')
    cap.textContent=key===space?'Space':key===enter?'Enter':key
    button.append(cap)
    if(label){
     const legend=document.createElement('span')
     legend.textContent=label
     button.append(legend)
    }
    button.addEventListener('click',()=>{
     if(!pad.hasAttribute('aria-disabled'))send(key,mode)
    })
    group.append(button)
   }
   return group
  }))
 }
 update(1)
 return update
}
