// Exact white-cross pattern database (HTM). Only four labeled, oriented edges are tracked.
import {FACES,SOLVED,edgeSlots,turn,normalize,validate} from './cube.mjs';
function makeCrossEngine({FACES, SOLVED, edgeSlots, turn, normalize, validate}) {
  const moves = FACES.flatMap(f => [f, f+"'", f+'2']);
  const edgeColors = edgeSlots.slice(4,8).map(ids => SOLVED[ids[1]]);
  const pack = a => a.reduce((v,p,i)=>v|(p<<(5*i)),0);
  const goal = pack([8,10,12,14]);
  const labels = Array.from({length:54},(_,i)=>String.fromCharCode(65+i)).join('');
  const directed = edgeSlots.flatMap(ids=>[ids,[ids[1],ids[0]]]);
  const transitions = moves.map(m=>{
    const moved=turn(labels,m);
    const dest=Array.from(labels,c=>moved.indexOf(c));
    return Uint8Array.from(directed,([a,b])=>directed.findIndex(([x,y])=>x===dest[a]&&y===dest[b]));
  });
  function next(code,t) {
    return t[code&31]|(t[(code>>>5)&31]<<5)|(t[(code>>>10)&31]<<10)|(t[(code>>>15)&31]<<15);
  }
  let distances, distribution;
  function build() {
    if(distances) return;
    const d=new Int8Array(1<<20);d.fill(-1);
    const q=new Uint32Array(190080);let head=0,tail=1;q[0]=goal;d[goal]=0;
    const hist=[1];
    while(head<tail) {
      const c=q[head++], depth=d[c]+1;
      for(const t of transitions) {
        const n=next(c,t);
        if(d[n]!==-1) continue;
        d[n]=depth;q[tail++]=n;hist[depth]=(hist[depth]||0)+1;
      }
    }
    if(tail!==190080) throw new Error('Tabla de cruz incompleta: '+tail);
    distances=d;distribution=hist;
  }
  function encode(state) {
    if(state[4]!=='U'||state[31]!=='D') throw new Error('Coloca el amarillo arriba y el blanco abajo.');
    const s=normalize(state);
    const positions=edgeColors.map(color=>directed.findIndex(([w,c])=>s[w]==='D'&&s[c]===color));
    if(positions.some(p=>p<0)||new Set(positions.map(p=>p>>1)).size!==4) throw new Error('Revisa las cuatro aristas blancas.');
    return pack(positions);
  }
  function distance(state) {build();return distances[encode(state)];}
  function solve(state, check=true) {
    if(check) {const err=validate(state);if(err)throw new Error(err);}
    build();let c=encode(state);
    const result=[];
    while(c!==goal) {
      const i=transitions.findIndex(t=>distances[next(c,t)]===distances[c]-1);
      if(i<0)throw new Error('No se encontró una solución de cruz.');
      result.push(moves[i]);c=next(c,transitions[i]);
    }
    return result;
  }
  function scramble(base=SOLVED,min=2,max=8) {
    build();
    for(let tries=0;tries<1500;tries++){
      let s=base, prev='', alg=[];
      for(let k=0;k<25;k++){
        const opts=moves.filter(m=>m[0]!==prev),m=opts[Math.floor(Math.random()*opts.length)];
        s=turn(s,m);alg.push(m);prev=m[0];
      }
      const d=distance(s);
      if(d>=min&&d<=max)return {state:s,moves:alg,optimal:d};
    }
    throw new Error('No se encontró un caso de esa dificultad. Intenta de nuevo.');
  }
  function stats(){build();return distribution.slice();}
  return {moves,distance,solve,scramble,stats};
}
export const crossEngine=makeCrossEngine({FACES,SOLVED,edgeSlots,turn,normalize,validate});
