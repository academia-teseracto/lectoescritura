'use strict';
const data=window.LECCIONES, $=id=>document.getElementById(id);
const views=['landing','lesson','game','finish'];
const key='teseracto-primaria-lectoescritura-v1';
let progress={last:1,seen:{},wrong:{},rounds:{}};
try{const p=JSON.parse(localStorage.getItem(key));if(p&&p.seen&&p.wrong&&p.rounds)progress=p;}catch(e){}
function save(){try{localStorage.setItem(key,JSON.stringify(progress));}catch(e){}}
function show(id){views.forEach(v=>$(v).hidden=v!==id);window.scrollTo({top:0,behavior:'auto'});}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function shuffle(arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let selected=null,queue=[],index=0,correct=0,misses=[],locked=false,mode='mix';
function cancelVoice(){if('speechSynthesis' in window)window.speechSynthesis.cancel();}
function speak(t,status){
  if(!('speechSynthesis' in window)){if(status)status.textContent='No hay voz disponible. Pide ayuda a una persona adulta.';return;}
  cancelVoice();
  const u=new SpeechSynthesisUtterance(t);u.lang='es-ES';u.rate=.8;
  const voices=speechSynthesis.getVoices();const v=voices.find(x=>x.lang.toLowerCase()==='es-es')||voices.find(x=>x.lang.toLowerCase().startsWith('es'));
  if(v)u.voice=v;
  u.onerror=()=>{if(status)status.textContent='No se ha podido reproducir. Una persona adulta puede leer la palabra.';};
  u.onstart=()=>{if(status)status.textContent='Escucha y elige.';};
  u.onend=()=>{if(status)status.textContent='Puedes repetir el sonido.';};
  if(status)status.textContent='Preparando el sonido…';
  speechSynthesis.speak(u);
}
function landing(){
 cancelVoice();$('lessons').replaceChildren();data.forEach(l=>{
 const b=document.createElement('button');const n=progress.rounds[l.id]||0;b.className='lesson'+(n?' done':'');b.innerHTML='<span class="num">'+l.id+'</span><span><strong>'+escape(l.title)+'</strong><small>'+escape(n?'Has practicado · '+l.subtitle:l.subtitle)+'</small></span><span class="arrow" aria-hidden="true">›</span>';b.addEventListener('click',()=>intro(l.id));$('lessons').append(b);
 });$('continue').textContent=progress.rounds[progress.last]?'Continuar aventura →':'Empezar aventura →';show('landing');
}
function intro(id){
 selected=data.find(l=>l.id===id)||data[0];progress.last=selected.id;save();cancelVoice();
 $('lesson').innerHTML='<div class="panel"><div class="kicker"><span class="tag">Clase '+selected.id+' de 10</span><button class="secondary" id="backStart">← Clases</button></div><h2>'+escape(selected.title)+'</h2><p>'+escape(selected.subtitle)+'</p><div class="intro-model"><strong>Miramos un ejemplo de lengua</strong><div class="model-large">'+escape(selected.model)+'</div><p class="read-aloud">Lee estas palabras con alguien que te escuche.</p><div class="word-list">'+selected.read.map(w=>'<span class="word-chip">'+escape(w)+'</span>').join('')+'</div>'+(selected.story?'<div class="model-large">'+escape(selected.story)+'</div>':'')+'</div><div class="intro-model"><strong>Miramos un ejemplo de números</strong><div class="model-large">'+escape(selected.mathmodel)+'</div></div><p class="note">Una ronda es cortita. Si necesitas ayuda, puedes pedirla.</p><div class="action-row"><button class="primary" id="mixed">Jugar · 6 retos</button><button class="secondary" id="onlyWords">Solo palabras</button><button class="secondary" id="onlyNumbers">Solo números</button></div></div>';
 $('backStart').onclick=landing;$('mixed').onclick=()=>start('mix');$('onlyWords').onclick=()=>start('lengua');$('onlyNumbers').onclick=()=>start('numeros');show('lesson');
}
function choose(bank,n){
 const wrong=shuffle(bank.filter(q=>progress.wrong[q.id]));
 const unseen=shuffle(bank.filter(q=>!progress.wrong[q.id]&&!progress.seen[q.id]));
 const rest=shuffle(bank.filter(q=>!progress.wrong[q.id]&&progress.seen[q.id]));
 return [...wrong,...unseen,...rest].slice(0,n);
}
function start(m,review){
 mode=m;index=0;correct=0;misses=[];locked=false;cancelVoice();
 const qs=selected.questions;
 if(review&&review.length)queue=shuffle(review.slice());
 else if(mode==='mix'){
   const a=choose(qs.filter(q=>q.group==='lengua'),3),b=choose(qs.filter(q=>q.group==='numeros'),3);
   queue=[];for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i])queue.push(a[i]);if(b[i])queue.push(b[i]);}
 }else{queue=choose(qs.filter(q=>q.group===mode),mode==='lengua'?4:6);}
 draw();
}
function draw(){
 if(index>=queue.length){end();return;}
 locked=false;cancelVoice();const q=queue[index],ns=q.group==='numeros';
 $('game').innerHTML='<article class="panel"><div class="kicker"><span class="tag '+(ns?'math':'')+'">'+(ns?'Números':'Palabras')+'</span><strong>Reto '+(index+1)+' de '+queue.length+'</strong></div><div class="progress" role="progressbar" aria-valuenow="'+index+'" aria-valuemax="'+queue.length+'" aria-valuemin="0"><span style="width:'+100*index/queue.length+'%"></span></div><h2 class="prompt">'+escape(q.prompt)+'</h2>'+(q.dots?'<div class="dots" aria-label="'+q.dots+' puntos">'+Array.from({length:q.dots},()=>'<span class="dot" aria-hidden="true"></span>').join('')+'</div>':'')+ (q.audio?'<div class="audio-box"><div class="audio-actions"><button class="audio-btn" id="listen">🔊 Escuchar</button><button class="adult-reveal" id="reveal">Ver palabra para el adulto</button></div><div class="revealed" id="audioText" hidden></div><div class="audio-note" id="audioStatus" aria-live="polite">Pulsa para escuchar.</div></div>': '')+'<div class="answers" id="options"></div><div id="feedback" aria-live="polite" hidden></div><div class="action-row"><button id="next" class="primary" hidden>Siguiente reto →</button><button id="goLesson" class="secondary">Volver a la clase</button></div></article>';
 let opts=shuffle(q.options);opts.forEach(opt=>{const b=document.createElement('button');b.className='answer';b.textContent=opt;b.dataset.value=opt;b.onclick=()=>respond(q,opt);$('options').append(b);});
 if(q.audio){$('listen').onclick=()=>speak(q.audio,$('audioStatus'));$('reveal').onclick=()=>{const v=$('audioText');v.hidden=!v.hidden;v.textContent='Para el adulto: '+q.audio;$('reveal').textContent=v.hidden?'Ver palabra para el adulto':'Ocultar palabra';};}
 $('goLesson').onclick=()=>intro(selected.id);$('next').onclick=()=>{index++;draw();};show('game');
}
function respond(q,opt){
 if(locked)return;locked=true;cancelVoice();const ok=opt===q.answer;
 progress.seen[q.id]=(progress.seen[q.id]||0)+1;
 if(ok){correct++;delete progress.wrong[q.id];}
 else{progress.wrong[q.id]=(progress.wrong[q.id]||0)+1;misses.push(q);}
 save();
 [...$('options').children].forEach(b=>{b.disabled=true;if(b.dataset.value===q.answer)b.classList.add('good');else if(b.dataset.value===opt)b.classList.add('try');});
 const f=$('feedback');f.hidden=false;f.className='feedback'+(ok?' ok':'');f.innerHTML='<strong>'+(ok?'¡Muy bien!':'¡Vamos a aprenderlo! La respuesta es: '+escape(q.answer))+'</strong><p>'+escape(q.explain)+'</p>';
 $('next').hidden=false;$('next').textContent=index===queue.length-1?'Terminar ronda':'Siguiente reto →';$('next').focus({preventScroll:true});
}
function end(){
 cancelVoice();progress.rounds[selected.id]=(progress.rounds[selected.id]||0)+1;save();
 $('finish').innerHTML='<div class="panel"><div class="finish-icon" aria-hidden="true">★</div><h2>¡Has completado tu ronda!</h2><p>Has practicado '+queue.length+' retos. '+(misses.length?'Ahora puedes probar otra vez los que necesitaban un poco de ayuda.':'¡Qué bien has practicado! Puedes hacer palabras o números nuevos.')+'</p><div class="action-row">'+(misses.length?'<button class="primary" id="review">Volver a intentarlo · '+misses.length+'</button>':'')+'<button class="'+(misses.length?'secondary':'primary')+'" id="again">Otra ronda</button><button class="secondary" id="nextLesson">Elegir otra clase</button></div><p class="note" style="margin-top:20px">Leer en voz alta, escribir y jugar con objetos también cuenta. ¡Un paso cada vez!</p></div>';
 if(misses.length)$('review').onclick=()=>{const replay=misses.slice();start(mode,replay);};
 $('again').onclick=()=>start(mode);$('nextLesson').onclick=landing;show('finish');
}
$('home').onclick=landing;$('continue').onclick=()=>intro(progress.last||1);$('reset').onclick=()=>{if(confirm('¿Borrar solo el avance de este navegador?')){progress={last:1,seen:{},wrong:{},rounds:{}};save();landing();}};
landing();
