/* Pure time-based snowman game. No browser, timers, rendering or audio. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.HotWinterEngine=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
class Game {
  constructor(random=Math.random){this.random=random;this.reset();}
  reset(){this.time=0;this.score=0;this.melts=0;this.saved=0;this.bonuses=0;this.penalties=0;this.running=false;this.ended=false;this.reason=null;this.snowmen=[];this.nextId=1;this.nextSpawn=.35;this.lastSlot=-1;}
  get remaining(){return Math.max(0,90-this.time);}
  // The clock advances only during play. Six gentle ten-second steps are capped
  // so the last part of the round still leaves a useful touch reaction window.
  get difficultyLevel(){return Math.min(6,Math.floor((this.time+1e-7)/10));}
  get lifetimeScale(){return 1-this.difficultyLevel*.025;}
  get spawnInterval(){return 1-this.difficultyLevel*.025;}
  start(){if(!this.ended)this.running=true;}
  pause(){this.running=false;}
  spawn(){
    const busy=new Set(this.snowmen.map(s=>s.slot));let slots=Array.from({length:12},(_,i)=>i).filter(i=>!busy.has(i));
    if(!slots.length)return null;if(slots.length>1)slots=slots.filter(i=>i!==this.lastSlot);
    const slot=slots[Math.min(slots.length-1,Math.floor(this.random()*slots.length))];this.lastSlot=slot;
    const roll=this.random(),type=roll<.1?'bonus':roll<.25?'coal':'normal';
    // Existing snowmen keep their original deadline when a new level begins.
    const man={id:this.nextId++,slot,type,age:0,ttl:(type==='bonus'?3:2)*this.lifetimeScale,status:'active',effectAge:0};this.snowmen.push(man);return man;
  }
  hit(id){
    if(!this.running||this.ended)return null;const man=this.snowmen.find(s=>s.id===id&&s.status==='active');if(!man)return null;
    const points=man.type==='coal'?-10:man.type==='bonus'?30:10;this.score=Math.max(0,this.score+points);
    if(man.type==='coal'){man.status='penalty';this.penalties++;}else{man.status='frozen';this.saved++;if(man.type==='bonus')this.bonuses++;}
    man.effectAge=0;return{type:'hit',id:man.id,slot:man.slot,kind:man.type,points};
  }
  end(reason){if(this.ended)return;this.ended=true;this.running=false;this.reason=reason;}
  step(dt){
    const events=[];if(!this.running||this.ended||!Number.isFinite(dt)||dt<=0)return events;
    let left=Math.min(dt,this.remaining);
    while(left>1e-8&&!this.ended){
      const h=Math.min(left,1/120);left-=h;this.time+=h;this.nextSpawn-=h;
      if(this.time>=90-1e-7){this.time=90;this.end('time');events.push({type:'end',reason:'time'});break;}
      for(const man of this.snowmen){
        if(man.status==='active'){
          man.age+=h;
          if(man.age>=man.ttl-1e-8){
            man.status='melting';man.effectAge=0;
            // The player is told to avoid coal snowmen: ignoring them is safe.
            if(man.type!=='coal'){this.melts++;events.push({type:'melt',id:man.id,slot:man.slot});}
            if(this.melts>=5){this.end('melts');events.push({type:'end',reason:'melts'});break;}
          }
        }else man.effectAge+=h;
      }
      this.snowmen=this.snowmen.filter(s=>s.status==='active'||s.effectAge<.65);
      if(!this.ended&&this.nextSpawn<=1e-8){const man=this.spawn();if(man)events.push({type:'spawn',id:man.id});this.nextSpawn+=this.spawnInterval;}
    }
    return events;
  }
}
return{Game};
});
