import {createTimer, formatTime, mountTimer} from '../js/cronometro.mjs';

function runChecks(createTimer, formatTime, mountTimer) {
  let count=0;
  function eq(actual,expected) { if(actual!==expected) throw new Error(`Expected ${expected}, got ${actual}`); count++; }
  let t=1000;
  const timer=createTimer(()=>t);
  eq(timer.state,'idle'); eq(timer.elapsed(),0);
  eq(timer.press('space'),true); eq(timer.state,'armed');
  t=2500; eq(timer.press('space'),false); eq(timer.elapsed(),0);
  eq(timer.release('wrong'),false); eq(timer.release('space'),true); eq(timer.state,'running');
  t=14845; eq(formatTime(timer.elapsed()),'12.34');
  eq(timer.press('space'),true); eq(timer.state,'stopped'); eq(timer.elapsed(),12345);
  t=20000; eq(timer.press('space'),false); eq(timer.elapsed(),12345);
  eq(timer.release('space'),true); eq(timer.state,'stopped');
  eq(timer.press('space'),true); eq(timer.cancel(),true); eq(timer.state,'stopped'); eq(timer.elapsed(),12345);
  eq(timer.release('space'),false); eq(timer.press('space'),true);
  eq(timer.release('space'),true); eq(timer.elapsed(),0);
  t=81239; eq(formatTime(timer.elapsed()),'1:01.23');
  eq(formatTime(59999),'59.99'); eq(formatTime(60000),'1:00.00'); eq(formatTime(3600123),'60:00.12');
  eq(formatTime(-1),'0.00');
  // Minimal DOM and animation clock to exercise the actual event listeners.
  function target() {
    const listeners=new Map();
    return {
      dataset:{}, textContent:'', closest(){return null;}, setPointerCapture(){},
      addEventListener(name,handler){if(!listeners.has(name)) listeners.set(name,[]); listeners.get(name).push(handler);},
      emit(name,props={}) {
        const event={target:this,prevented:false,preventDefault(){this.prevented=true;},...props};
        for(const handler of listeners.get(name)||[]) handler(event);
        return event;
      }
    };
  }
  const doc=target(),win=target(),surface=target(),value=target(),hint=target();
  const frames=new Map(); let serial=0, dialog=null;
  doc.querySelector=selector=>({'#timer-surface':surface,'#timer-value':value,'#timer-hint':hint,'dialog[open]':dialog}[selector]??null);
  win.requestAnimationFrame=callback=>{frames.set(++serial,callback);return serial;};
  win.cancelAnimationFrame=id=>frames.delete(id);
  const tick=()=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());};
  const space=(name,props={})=>doc.emit(name,{code:'Space',key:' ',...props});
  const ui=mountTimer(doc,win,()=>t);
  eq(value.textContent,'0.00'); eq(space('keydown').prevented,true);
  eq(ui.state,'armed'); t+=100; space('keydown',{repeat:true}); eq(ui.state,'armed');
  space('keyup'); eq(ui.state,'running'); eq(frames.size,1);
  t+=1532; tick(); eq(value.textContent,'1.53');
  t+=13; space('keydown'); eq(ui.state,'stopped'); eq(value.textContent,'1.54'); eq(frames.size,0);
  space('keydown',{repeat:true}); space('keyup'); eq(ui.state,'stopped');
  space('keydown'); win.emit('blur'); space('keyup'); eq(ui.state,'stopped'); eq(value.textContent,'1.54');
  dialog={}; eq(space('keydown').prevented,false); dialog=null;
  const input=target(); input.closest=()=>input; eq(space('keydown',{target:input}).prevented,false);
  surface.emit('pointerdown',{isPrimary:true,button:0,pointerId:3}); eq(ui.state,'armed');
  surface.emit('pointercancel',{pointerId:3}); eq(ui.state,'stopped');
  surface.emit('pointerdown',{isPrimary:true,button:0,pointerId:3}); surface.emit('pointerup',{pointerId:3});
  eq(ui.state,'running'); t+=2345;
  surface.emit('pointerdown',{isPrimary:true,button:0,pointerId:3}); eq(ui.state,'stopped');
  surface.emit('pointerup',{pointerId:3}); surface.emit('click',{detail:1}); eq(value.textContent,'2.34');
  surface.emit('click',{detail:0}); eq(ui.state,'running');
  t+=100; surface.emit('click',{detail:0}); eq(ui.state,'stopped'); eq(value.textContent,'0.10');
  return count;
}

console.log('Verificadas '+runChecks(createTimer, formatTime, mountTimer)+' comprobaciones del cronómetro.');
