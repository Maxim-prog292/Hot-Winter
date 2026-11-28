(() => {
  'use strict';
  const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
  const garden=$('snow-garden'),arena=$('arena'),pauseDialog=$('pause-dialog'),result=$('result-dialog');
  const slots=[],nodes=new Map();let game=null,phase='welcome',countdown=0,previous=0,best=0;
  try{best=Math.max(0,Number(localStorage.getItem('paperHotWinterBest'))||0);}catch(_){}
  $('best').textContent=best;
  function icon(symbol,viewBox){const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',viewBox);svg.setAttribute('aria-hidden','true');const use=document.createElementNS(ns,'use');use.setAttribute('href','#'+symbol);use.setAttribute('width','100%');use.setAttribute('height','100%');svg.append(use);return svg;}
  for(let i=0;i<12;i++){const slot=document.createElement('div');slot.className='snow-slot';const bank=icon('paper-snowbank','0 0 200 60');bank.classList.add('snow-bank');slot.append(bank);garden.append(slot);slots.push(slot);}
  function setPhase(value){phase=value;document.body.dataset.phase=value;}
  function clock(seconds){seconds=Math.ceil(seconds);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
  function announce(text){$('announcer').textContent=text;}
  function hud(){
    if($('score').textContent!==String(game.score))$('score').textContent=game.score;
    const text=game.melts+' / 5';if($('melts').textContent!==text)$('melts').innerHTML=game.melts+'<small> / 5</small>';
    $('timer').textContent=clock(game.remaining);document.querySelector('.timer-stat').classList.toggle('urgent',game.remaining<=10);
    $('time-progress').style.transform='scaleX('+game.remaining/90+')';
  }
  function createTarget(man){
    const button=document.createElement('button');button.className='snow-target '+man.type+' active';button.dataset.snowmanId=man.id;button.dataset.status='active';
    button.setAttribute('aria-label',man.type==='coal'?'Снеговик-злюка: не трогать':man.type==='bonus'?'Заморозить бонусного снеговика: 30 очков':'Заморозить снеговика: 10 очков');
    const figure=document.createElement('div');figure.className='snow-figure';figure.append(icon({normal:'paper-snowman',bonus:'paper-snowman-bonus',coal:'paper-snowman-coal'}[man.type],'0 0 130 190'));button.append(figure);
    const meter=document.createElement('span');meter.className='melt-meter';meter.setAttribute('aria-hidden','true');meter.append(document.createElement('i'));button.append(meter);
    slots[man.slot].append(button);nodes.set(man.id,button);return button;
  }
  function render(){
    const alive=new Set();
    for(const man of game.snowmen){
      alive.add(man.id);const node=nodes.get(man.id)||createTarget(man);
      if(node.dataset.status!==man.status){
        node.dataset.status=man.status;node.className='snow-target '+man.type+' '+man.status;node.disabled=man.status!=='active';
        if(man.status==='frozen')node.querySelector('use').setAttribute('href','#paper-snowman-frozen');
      }
      if(man.status==='melting'&&man.type==='normal'&&window.RMIVelvetModels?.N03){
        const frame=Math.min(8,1+Math.floor(man.effectAge/.6*8));
        if(node.dataset.meltFrame!==String(frame)){node.dataset.meltFrame=frame;node.classList.add('native-melt');node.querySelector('use').setAttribute('href','#paper-snowman-melt-'+frame);}
      }
      if(man.status==='active'){
        node.querySelector('.melt-meter i').style.transform='scaleX('+Math.max(0,1-man.age/man.ttl)+')';
        node.classList.toggle('urgent',man.ttl-man.age<.65&&man.type!=='coal');
      }
    }
    for(const [id,node]of nodes)if(!alive.has(id)){node.remove();nodes.delete(id);}
  }
  function press(button){
    if(phase!=='playing'||!button)return;
    const hit=game.hit(Number(button.dataset.snowmanId));if(!hit)return;
    $('play-hint').classList.add('faded');render();hud();
    const text=document.createElement('span');text.className='score-popup'+(hit.points<0?' bad':'');text.setAttribute('aria-hidden','true');text.textContent=hit.points>0?'+'+hit.points:'−10';nodes.get(hit.id).append(text);
    if(hit.kind==='bonus')announce('Бонусный снеговик заморожен. Плюс 30 очков.');
    if(hit.kind==='coal')announce('Снеговик-злюка. Минус 10 очков.');
  }
  garden.addEventListener('pointerdown',e=>{
    if(phase!=='playing'||(e.pointerType==='mouse'&&e.button!==0))return;
    const target=e.target.closest('.snow-target');if(!target||target.disabled)return;
    e.preventDefault();press(target);
  });
  // Native keyboard button activation has detail=0; pointer activation is handled once above.
  garden.addEventListener('click',e=>{if(e.detail===0)press(e.target.closest('.snow-target'));});
  function closeDialogs(){for(const d of[pauseDialog,result])if(d.open)d.close();}
  function start(){
    closeDialogs();for(const n of nodes.values())n.remove();nodes.clear();game=new HotWinterEngine.Game();
    $('welcome').hidden=true;arena.hidden=false;$('hud').hidden=false;$('pause-button').hidden=false;$('play-hint').classList.remove('faded');
    countdown=3;$('ready').textContent='3';$('ready').hidden=false;setPhase('countdown');hud();arena.focus({preventScroll:true});
  }
  function pause(){if(phase!=='playing'&&phase!=='countdown')return;game.pause();$('ready').hidden=true;setPhase('paused');pauseDialog.showModal();}
  function resume(){pauseDialog.close();if(countdown>0){setPhase('countdown');$('ready').hidden=false;}else{setPhase('playing');game.start();}previous=performance.now();arena.focus({preventScroll:true});}
  function finish(){
    setPhase('result');$('pause-button').hidden=true;best=Math.max(best,game.score);try{localStorage.setItem('paperHotWinterBest',String(best));}catch(_){}
    $('best').textContent=best;$('result-best').textContent=best;$('final-score').textContent=game.score;$('final-saved').textContent=game.saved;$('final-bonuses').textContent=game.bonuses;$('final-time').textContent=clock(game.time);
    $('result-title').textContent=game.reason==='time'?'Зима спасена!':'Снеговики растаяли';announce(game.reason==='time'?'Раунд завершён! Зима спасена.':'Пять снеговиков растаяли. Раунд завершён.');result.showModal();
  }
  function frame(now){
    const dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;
    if(phase==='countdown'){countdown-=dt;$('ready').textContent=Math.max(1,Math.ceil(countdown));if(countdown<=0){$('ready').hidden=true;setPhase('playing');game.start();announce('Начали! Замораживай светлых снеговиков, не трогай тёмных.');}}
    if(phase==='playing'){const events=game.step(dt);for(const e of events)if(e.type==='melt')announce('Растаяло снеговиков: '+game.melts+' из пяти.');render();hud();if(game.ended)finish();}
    requestAnimationFrame(frame);
  }
  $('start-button').addEventListener('click',start);$('again-button').addEventListener('click',start);$('restart-button').addEventListener('click',start);
  $('pause-button').addEventListener('click',pause);$('resume-button').addEventListener('click',resume);
  for(const d of[pauseDialog,result])d.addEventListener('cancel',e=>e.preventDefault());
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(phase==='playing'||phase==='countdown')){e.preventDefault();pause();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('blur',pause);
  let lastWidth=innerWidth,lastHeight=innerHeight;
  window.addEventListener('resize',()=>{if(Math.abs(innerWidth-lastWidth)>80||Math.abs(innerHeight-lastHeight)>120)pause();lastWidth=innerWidth;lastHeight=innerHeight;});
  requestAnimationFrame(frame);
})();
