export const WALLS=[1,3,6,8,11,16,18];
export const CRYSTALS=[0,2,24];
export const SEQUENCE=[2,0,1,2];
export const GLYPHS=['☀','☾','✦'];
export function startMaze(){return {position:20,crystals:[],won:false};}
export function moveMaze(state,direction){
 if(state.won)return state;const delta={up:-5,down:5,left:-1,right:1}[direction];if(delta===undefined)return state;
 const p=state.position,n=p+delta;
 if(n<0||n>=25||direction==='left'&&p%5===0||direction==='right'&&p%5===4||WALLS.includes(n))return state;
 const crystals=CRYSTALS.includes(n)&&!state.crystals.includes(n)?[...state.crystals,n]:state.crystals;
 return {position:n,crystals,won:n===4&&crystals.length===CRYSTALS.length};
}
export function inputSequence(progress,index){if(progress>=SEQUENCE.length||index!==SEQUENCE[progress])return {progress:0,wrong:true,won:false};const p=progress+1;return {progress:p,wrong:false,won:p===SEQUENCE.length};}
export function toggleLights(mask,index){if(index<0||index>8)return mask;let res=mask;for(let i=0;i<9;i++)if(i===index||Math.abs(Math.floor(i/3)-Math.floor(index/3))+Math.abs(i%3-index%3)===1)res^=1<<i;return res;}
export const LIGHT_START=[0,4,8].reduce(toggleLights,511);
