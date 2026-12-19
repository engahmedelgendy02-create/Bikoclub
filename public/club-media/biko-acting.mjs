const clamp=v=>Math.max(0,Math.min(1,v));
const s=v=>{v=clamp(v);return v*v*(3-2*v)};
const bell=(t,a,b,c,d)=>s((t-a)/b)*s((d-t)/c);
export const newMoves=new Set(['nod','shake','listen','point','hop','stretch','step','shiver','groove']);
export function acting(g,reduced=false){
 if(!g||!newMoves.has(g.name))return null;
 const t=g.elapsed,r=reduced?.26:1,b=bell(t,0,.32,.48,2.65)*r,q=Math.sin(t*7),down=bell(t,.12,.3,.23,.69)*r,up=bell(t,.60,.19,.24,1.03)*r,land=bell(t,.91,.15,.23,1.29)*r;
 if(b<=0)return null;
 const H=(x=0,y=0,z=0)=>[x*b,y*b,z*b], L=(x=0,y=0,z=0)=>[x*b,y*b,-.35+z*b], R=(x=0,y=0,z=0)=>[x*b,y*b,.35+z*b];
 const motions={
  nod:()=>({Head:H(.23*Math.sin(t*8),0,.04),Body:H(.045),Cape:H(.035*q)}),
  shake:()=>({Head:H(-.015,.27*Math.sin(t*9.1),.055*q),Body:H(0,-.05*q)}),
  listen:()=>({Head:H(.04,.22,-.26),Body:H(.055,.06),Wing_R:R(.12,.11,-.21)}),
  point:()=>({Head:H(.09,.27,-.08),Body:H(.03,.085),Wing_L:L(-.13,.25,.92),WingTip_L:H(.05,0,.11)}),
  hop:()=>({Head:[.13*down-.09*up+.17*land,0,0],Body:[.18*down-.06*up+.12*land,0,0],Wing_L:[-.14*up,.17*up,-.35+.60*up],Wing_R:[-.14*up,-.17*up,.35-.60*up],Thigh_L:[.18*up,0,0],Thigh_R:[.18*up,0,0],Cape:[-.3*up+.15*land,0,0],offset:[0,.30*up-.065*down-.07*land,0]}),
  stretch:()=>({Head:H(-.16,0,0),Body:H(-.085),Wing_L:L(.04,.20,.76),Wing_R:R(.04,-.20,-.76),Cape:H(-.12)}),
  step:()=>({Head:H(-.02,.09*q,.065*q),Body:H(.045,0,-.14*q),Thigh_L:H(.46*Math.max(0,q),0,0),Thigh_R:H(.46*Math.max(0,-q),0,0),Foot_L:H(-.21*q),Foot_R:H(.21*q),offset:[.14*q*b,.037*Math.abs(q)*b,0]}),
  shiver:()=>({Head:H(.08,.08*Math.sin(t*19),.10*Math.sin(t*22)),Body:H(.10,0,.052*Math.sin(t*19)),Wing_L:L(.24,.16,-.23),Wing_R:R(.24,-.16,.23),Cape:H(.075*Math.sin(t*18))}),
  groove:()=>({Head:H(-.05*Math.cos(t*8),.15*q,.14*q),Body:H(.06,0,-.15*q),Wing_L:L(.12,.20,.48+.24*q),Wing_R:R(.12,-.20,-.48+.24*q),Thigh_L:H(.22*Math.max(q,0)),Thigh_R:H(.22*Math.max(-q,0)),CapeTip:H(.12*q),offset:[.105*q*b,.071*Math.abs(q)*b,0]})
 };
 return motions[g.name]();
}
