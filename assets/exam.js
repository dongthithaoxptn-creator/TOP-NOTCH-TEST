/* Top Notch – TEST mode (exam.html?code=N).
   Listening first (each student plays the recordings on their own device, once each by default: the recordings already repeat every conversation), then Language & Reading, then Writing. The minutes for each phase
   come with the test code. The test is locked: the student types the code + PIN on the home page, the Google Sheet
   script checks them and gives the key to open the encrypted test (tests/locked/tN.dat). The script also marks the
   test, so no answers are here.
   While the test runs, the page counts how often the student leaves it (other tabs or apps, closing or reloading,
   a second tab), warns the student and sends the counts to the teacher's sheet. */
(function(){
'use strict';
var CFG=window.TN_CONFIG||{};
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function escH(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
var qs={};location.search.replace(/^\?/,'').split('&').forEach(function(kv){var p=kv.split('=');if(p[0])qs[decodeURIComponent(p[0])]=decodeURIComponent(p[1]||'')});
var CODE=parseInt(qs.code,10),SES=null;
try{SES=JSON.parse(localStorage.getItem('tnt_exs'+CODE)||'null')}catch(e){}
var app=$('#app');
if(!SES||!SES.token){location.replace('index.html#test');return}
var MAXP=Math.max(1,+(CFG.maxPlays||1)),PLAYTXT=MAXP===1?'once':MAXP+' times';
var L_MIN=SES.lmin||25,R_MIN=SES.rmin||60,W_MIN=SES.wmin||20,MS={listen:L_MIN*60000,read:R_MIN*60000,write:W_MIN*60000};
function gl(k){try{return (localStorage.getItem('tnt_'+k)||'').replace(/\s+/g,' ').trim()}catch(e){return ''}}
if(!gl('name')||!gl('class')){location.replace('index.html?next='+encodeURIComponent('exam.html?code='+CODE));return}

/* open the test */
PETLOCK.open(SES.test,SES.key).then(function(t){init(t)})
  .catch(function(){app.innerHTML='<div class="loading">Sorry, this test could not be opened. <a href="index.html#test">Back</a></div>'});

function init(TT){
var KEY='tnt_ex_'+SES.token+'_';
function store(k,v){try{if(v===null)localStorage.removeItem(KEY+k);else localStorage.setItem(KEY+k,v)}catch(e){}}
function load(k){try{return localStorage.getItem(KEY+k)}catch(e){return null}}
var NAME=gl('name'),CLASS=gl('class'),TNAME=SES.name||TT.title,TITLE=TNAME+' – code '+CODE;
/* ---------- progress tests: mix the units ----------
   Every test (progress tests and finals) is shown without unit names, with the exercises in a random
   order that is fixed for this student (seeded by their test session, so a reload keeps it). Exercises stay whole,
   listening exercises stay with their recording, and the questions are renumbered 1, 2, 3... on screen.
   Answers keep their real ids (L37, R52...), so marking, the sheet and the teacher's answer page are unchanged. */
var MIXED=false;
(function(){
  MIXED=true;
  var seed=0,str=String(SES.token)+'|'+CODE;for(var i=0;i<str.length;i++)seed=(seed*31+str.charCodeAt(i))>>>0;
  function rnd(){seed=(seed+0x6D2B79F5)>>>0;var t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a}
  function nums(part){var o=[];Array.prototype.forEach.call(part.querySelectorAll('[name]'),function(e){var m=/^[LR](\d+)$/.exec(e.name);if(m&&o.indexOf(+m[1])<0)o.push(+m[1])});return o.sort(function(a,b){return a-b})}
  function renum(part,map){
    function mapNums(t){return t.replace(/\d+/g,function(d){return map[d]?String(map[d]):d})}
    Array.prototype.forEach.call(part.querySelectorAll('.qn'),function(e){e.textContent=mapNums(e.textContent)});
    Array.prototype.forEach.call(part.querySelectorAll('.gn'),function(e){e.textContent=mapNums(e.textContent)});
    Array.prototype.forEach.call(part.querySelectorAll('.pn'),function(e){if(/^\d+$/.test(e.textContent))e.textContent=mapNums(e.textContent)});
    Array.prototype.forEach.call(part.querySelectorAll('[aria-label^="Question "]'),function(e){e.setAttribute('aria-label',mapNums(e.getAttribute('aria-label')))});
    var hp=part.querySelector('.ph p');if(hp)hp.innerHTML=hp.innerHTML.replace(/^Questions? (\d+)(\u2013(\d+))?/,function(all){return mapNums(all)});
  }
  var no=0,pn=0;
  function mixPhase(sec,isListen){
    var box=document.createElement('div');box.innerHTML=TT.sections[sec];
    var parts=Array.prototype.slice.call(box.querySelectorAll('section.part'));
    /* units -> groups: a listening group is one recording (one unit), so its parts stay together and in order */
    var groups=[];
    parts.forEach(function(p){var m=/^u(\d+)/.exec(p.id),u=m?m[1]:(isListen?'all':p.id);
      if(isListen){var g=groups.filter(function(x){return x.u===u})[0];if(!g){g={u:u,parts:[]};groups.push(g)}g.parts.push(p)}
      else groups.push({u:u,parts:[p]})});
    shuffle(groups);
    var out=document.createElement('div');
    groups.forEach(function(g,gi){
      var first=no+1;
      g.parts.forEach(function(p){
        var map={};nums(p).forEach(function(n){map[n]=++no});renum(p,map);
        var h=p.querySelector('h2');
        if(sec==='write')h.textContent='Writing '+(gi+1);else h.textContent='Part '+(++pn);
        out.appendChild(p);
      });
      if(isListen){
        var ai=-1;(TT.audio||[]).forEach(function(a,k){var m=/Unit (\d+)/.exec(a[1]);if(m&&m[1]===g.u)ai=k});
        g.parts[0].setAttribute('data-rec',ai<0?gi:ai);
        g.parts[0].setAttribute('data-reclabel','Recording '+(gi+1)+' \u00b7 questions '+first+'\u2013'+no);
      }
    });
    TT.sections[sec]=out.innerHTML;
  }
  mixPhase('listen',true);mixPhase('lang',false);mixPhase('write',false);
})();
function navOf(sec,cls,end,endTxt){var t=document.createElement('div');t.innerHTML=TT.sections[sec];
  return Array.prototype.map.call(t.querySelectorAll('section.part'),function(p){var h=p.querySelector('h2').textContent.replace(/^Unit (\d+) · Part (\d+)$/,'U$1 P$2').replace(/^Writing (\d) · Unit \d$/,'Writing $1').replace(/^Part (\d+)$/,'P$1');
    return '<a'+(cls?' class="'+cls+'"':'')+' href="#'+p.id+'">'+escH(h)+'</a>'}).join('')+'<a href="#'+end+'">'+endTxt+'</a>'}

/* ---------- page ---------- */
app.innerHTML='<div id="bar"><div class="bar-in"><div class="brand"><a class="home-link" href="index.html">&larr; Home</a><b>'+escH(TNAME)+' &middot; code '+CODE+' &middot; <span id="phName">Test</span></b><small>Student: '+escH(NAME)+' ('+escH(CLASS)+')</small></div>'
 +'<div id="clock" role="timer" aria-live="off">'+L_MIN+':00</div></div>'
 +'<div id="prog"><i></i></div><nav id="navL">'+navOf('listen','l','lDone','Finished')+'</nav><nav id="navR">'+navOf('lang','','rDone','Finished')+'</nav><nav id="navW">'+navOf('write','w','wDone','Submit')+'</nav>'
 +'<div id="banner"></div><div id="watch">&#9888;&#65039; <b>Không rời khỏi trang này khi làm bài</b>: không mở tab hay ứng dụng khác, không đóng hoặc tải lại trang, không mở bài thi ở 2 tab. Mọi lần vi phạm đều được ghi lại và gửi cho giáo viên. <span id="wCnt"></span></div></div><main>'
 +'<div class="intro" id="intro"><div class="brandline"><img src="img/logo.png" alt="">BỘ MÔN TIẾNG ANH</div><h1>'+escH(TNAME)+' <span class="mode">Test code '+CODE+'</span></h1>'
 +'<div class="student">&#128100; <span>Student: <b>'+escH(NAME)+'</b> &middot; Class: <b>'+escH(CLASS)+'</b></span><a href="index.html?change=1">Not you? Change</a></div>'
 +'<div class="exparts three"><div class="expart l"><b>1. Listening</b><span>'+L_MIN+' minutes</span></div><div class="expart"><b>2. Language &amp; Reading</b><span>Vocabulary, grammar, reading &middot; '+R_MIN+' minutes</span></div><div class="expart w"><b>3. Writing</b><span>'+W_MIN+' minutes</span></div></div>'
 +'<ul><li><b>Listening comes first.</b> You play the recordings yourself, so <b>put on your headphones</b> before you start. Each recording plays <b>'+PLAYTXT+'</b> only'+(MAXP===1?' (every conversation in it is said twice)':'')+'. Once it starts, it plays to the end: you cannot pause, stop or skip it, and you cannot start another recording at the same time. Read the questions first, then press play.</li>'
 +'<li>The '+L_MIN+'-minute countdown starts when you press <b>Start the test</b>.</li>'
 +'<li>When you finish the Listening, press <b>I&rsquo;ve finished my Listening</b>. When the time is over, the next part starts by itself. You cannot go back.</li>'
 +'<li>Language &amp; Reading has '+R_MIN+' minutes, then Writing has '+W_MIN+' minutes. You can move on early.</li>'
 +'<li>At the end your test and your writing are sent to your teacher, and you see your score. Your teacher marks your Writing and Speaking.</li>'
 +'<li class="vi">&#9888;&#65039; <b>Lưu ý:</b> Trong khi làm bài, em <b>không được</b> mở tab khác, chuyển sang ứng dụng khác (ví dụ: AI, từ điển, mạng xã hội), đóng hoặc tải lại trang, hay mở bài thi ở 2 tab. Máy tính sẽ <b>đếm số lần và thời gian</b> em rời khỏi trang, cảnh báo em và <b>báo cho giáo viên</b>.</li></ul>'
 +'<div class="ready"><button id="bStartTest">&#9654; Start the test</button><p>Wait until your teacher tells you to start.</p></div></div>'
 +'<div id="lWrap">'+TT.sections.listen
 +'<div class="finish" id="lDone"><button id="bLDone">&#10004; I&rsquo;ve finished my Listening &rarr;</button><p class="hint">Then Language &amp; Reading starts ('+R_MIN+' minutes). You cannot come back to the Listening.</p></div></div>'
 +'<div id="rWrap">'+TT.sections.lang
 +'<div class="finish" id="rDone"><button id="bRDone">&#10004; I&rsquo;ve finished Language &amp; Reading &rarr;</button><p class="hint">Then the Writing starts ('+W_MIN+' minutes). You cannot come back.</p></div></div>'
 +'<div id="wWrap">'+TT.sections.write
 +'<div class="finish" id="wDone"><button id="bSubmit">&#128228; Submit my test</button></div></div>'
 +'<div id="result"></div></main>'
 +'<div id="wModal" role="alertdialog" aria-modal="true"><div class="wbox"><h2 id="wTitle"></h2><div id="wBody"></div><button id="wOk">Tôi hiểu, quay lại làm bài</button></div></div>';
document.title=TITLE;
if(window.TN_ZOOM)TN_ZOOM($('main'));

/* ---------- answers ---------- */
var ids=[];
$$('#app main [name]').forEach(function(e){if(ids.indexOf(e.name)<0&&/^(L\d+b?|R\d+b?|W\w+)$/.test(e.name))ids.push(e.name)});
function getVal(id){var els=$$('[name="'+id+'"]');if(!els.length)return '';
  if(els[0].type==='radio'){var c=els.filter(function(e){return e.checked})[0];return c?c.value:''}
  if(els[0].tagName==='TEXTAREA')return els[0].value.trim();
  return els[0].value.replace(/\s+/g,' ').trim()}
function setVal(id,v){$$('[name="'+id+'"]').forEach(function(e){if(e.type==='radio')e.checked=(e.value===v);else e.value=v})}
function countWords(t){t=t.trim();return t?t.split(/\s+/).length:0}
function updWC(ta){var box=ta.parentNode.querySelector('.wc');if(!box)return;var w=countWords(ta.value);box.querySelector('.cnt').textContent=w;box.className='wc'+(w>=+ta.dataset.min?' ok':'')}
ids.forEach(function(id){var v=load('a_'+id);if(v!==null)setVal(id,v)});
$$('textarea').forEach(updWC);
var PHASE=load('phase')||'ready',tick=null;
function phaseOf(name){return name[0]==='L'?'listen':name[0]==='R'?'read':'write'}
function onChange(e){var t=e.target;if(!t.name)return;
  if(ids.indexOf(t.name)<0||phaseOf(t.name)!==PHASE)return;
  store('a_'+t.name,getVal(t.name));if(t.tagName==='TEXTAREA')updWC(t)}
document.addEventListener('input',onChange);document.addEventListener('change',onChange);

/* ---------- listening players: each recording plays at most MAXP times, no pause, no skipping ---------- */
function mmss(t){t=Math.max(0,Math.floor(t||0));return Math.floor(t/60)+':'+('0'+(t%60)).slice(-2)}
(function(){
  var lw=$('#lWrap'),parts=$$('section.part.listen',lw);
  (TT.audio||[]).forEach(function(a,i){
    var m=/Unit (\d+)/.exec(a[1]),at=null,lab=a[1];
    if(MIXED){at=$('section.part[data-rec="'+i+'"]',lw);if(!at)return;lab=at.getAttribute('data-reclabel');m=null}
    if(m)parts.some(function(p){if(new RegExp('^u'+m[1]+'l').test(p.id)){at=p;return true}});
    if(!at&&!MIXED)at=parts[i]||parts[0];if(!at)return;
    var head=at.previousElementSibling;if(head&&head.classList.contains('unithead'))at=head;
    var box=document.createElement('div');box.className='apbox';box.setAttribute('data-n',i);
    box.innerHTML='<div class="aph">&#127911; '+escH(lab)+'</div><div class="ap"><button type="button" class="apb" aria-label="Play">&#9654;</button>'
      +'<div class="apt"><div class="apbar"><i></i></div><div class="apm"><span class="apc">0:00 / --:--</span><span class="apl"></span></div></div></div>'
      +'<audio preload="metadata" src="audio/'+a[0]+'.m4a"></audio>';
    at.parentNode.insertBefore(box,at.nextSibling&&at.classList.contains('unithead')?at.nextSibling:at);
  });
  $$('.lnote',lw).forEach(function(n){n.innerHTML='<span class="ico">&#127911;</span><div><b>'+(MIXED?'Use the recording player above':'Use the player at the top of this unit')+'</b>'
    +'<span>'+(MAXP===1?'The recording plays once, and each conversation is said twice in it. Read the questions, then press play. It cannot be paused or skipped.'
      :'You can play the recording '+MAXP+' times. It cannot be paused or skipped.')+'</span></div>'});
})();
var players=$$('.apbox').map(function(box){
  var n=box.getAttribute('data-n'),au=$('audio',box),btn=$('.apb',box),pbar=$('.apbar i',box),cur=$('.apc',box),left=$('.apl',box);
  var k='plays_'+n,used=+load(k)||0,playing=false,lastT=0;
  function ui(){
    var rem=Math.max(0,MAXP-used);
    var other=players.some(function(o){return o.box!==box&&o.isPlaying()});
    btn.disabled=playing||other||rem<=0||PHASE!=='listen';
    btn.innerHTML=playing?'&#9835;':(rem<=0?'&#10003;':'&#9654;');
    box.classList.toggle('used',rem<=0&&!playing);
    left.innerHTML=playing?'Playing now &ndash; it plays to the end'+(MAXP>1?' (play '+used+' of '+MAXP+')':'')
      :rem<=0?'You have played this recording'+(MAXP>1?' '+MAXP+' times':'')
      :other?'Wait: another recording is playing':MAXP===1?'Press play when you are ready (<b>once only</b>)':'Plays left: <b>'+rem+'</b>';
  }
  function tickUI(){var d=au.duration||0;pbar.style.width=d?(au.currentTime/d*100)+'%':'0';cur.textContent=mmss(au.currentTime)+' / '+(d?mmss(d):'--:--')}
  btn.addEventListener('click',function(){
    if(playing||used>=MAXP||PHASE!=='listen')return;
    if(players.some(function(o){return o.box!==box&&o.isPlaying()}))return;
    used++;store(k,String(used));au.currentTime=0;lastT=0;playing=true;players.forEach(function(o){o.ui()});
    var pr=au.play();if(pr&&pr.catch)pr.catch(function(){playing=false;used--;store(k,String(used));ui();
      say('&#9888;&#65039; The recording could not start. Check your sound and press play again.')});
  });
  au.addEventListener('timeupdate',function(){if(!au.seeking)lastT=au.currentTime;tickUI()});
  au.addEventListener('loadedmetadata',tickUI);
  au.addEventListener('seeking',function(){if(playing&&Math.abs(au.currentTime-lastT)>1.5)au.currentTime=lastT});
  au.addEventListener('pause',function(){if(playing&&!au.ended&&PHASE==='listen'){var p=au.play();if(p&&p.catch)p.catch(function(){})}});
  au.addEventListener('ended',function(){playing=false;tickUI();players.forEach(function(o){o.ui()})});
  /* a phone may pause the sound when the student switches app: carry on when they come back */
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&playing&&au.paused&&!au.ended&&PHASE==='listen'){var p=au.play();if(p&&p.catch)p.catch(function(){})}});
  tickUI();
  return {box:box,ui:ui,isPlaying:function(){return playing},stop:function(){if(playing){playing=false;au.pause();ui()}}};
});
players.forEach(function(p){p.ui()});
function audioPhase(){players.forEach(function(p){if(PHASE!=='listen')p.stop()});players.forEach(function(p){p.ui()})}

/* ---------- phases & timer ---------- */
var clock=$('#clock'),prog=$('#prog'),bar=$('#prog i'),banner=$('#banner');
var NEXT={listen:'read',read:'write',write:'done'},PNAME={ready:'Test',listen:'Listening',read:'Language & Reading',write:'Writing',done:'Result'};
function fmt(ms){var s=Math.ceil(Math.max(0,ms)/1000),m=Math.floor(s/60);s=s%60;return (m<10?'0':'')+m+':'+(s<10?'0':'')+s}
function lock(sel,on){$$(sel+' input,'+sel+' textarea,'+sel+' select').forEach(function(e){e.disabled=on})}
function say(msg){banner.innerHTML=msg;banner.style.display=msg?'block':'none'}
function show(){
  var ph=PHASE;
  $('#intro').style.display=ph==='ready'?'':'none';
  $('#lWrap').style.display=ph==='listen'?'':'none';
  $('#rWrap').style.display=ph==='read'?'':'none';
  $('#wWrap').style.display=ph==='write'?'':'none';
  $('#navL').style.display=ph==='listen'?'':'none';
  $('#navR').style.display=ph==='read'?'':'none';
  $('#navW').style.display=ph==='write'?'':'none';
  $('#phName').textContent=PNAME[ph];
  lock('#lWrap',ph!=='listen');lock('#rWrap',ph!=='read');lock('#wWrap',ph!=='write');
  if(ph==='ready'){clock.textContent=L_MIN+':00';bar.style.width='100%'}
  if(typeof watchShow==='function')watchShow();
  audioPhase();
}
function paint(rem,total){
  clock.textContent=fmt(rem);bar.style.width=Math.max(0,rem/total*100)+'%';
  var cls=rem<=0?'done':rem<=Math.min(5*60000,total*.1)?'danger':rem<=Math.min(10*60000,total*.2)?'warn':'';
  clock.className=cls;prog.className=(cls==='done'?'danger':cls);
  document.title='['+fmt(rem)+'] '+TITLE;
}
function loop(){
  if(!MS[PHASE])return;
  var now=Date.now(),end=+load(PHASE+'End');paint(end-now,MS[PHASE]);
  if(now>=end)advance(true);
}
function run(){clearInterval(tick);tick=setInterval(loop,250);loop()}
function setPhase(p){PHASE=p;store('phase',p);show();window.scrollTo({top:0,behavior:'instant'})}
function startTest(){
  if(!load('attempt'))store('attempt',String(Date.now()));
  var now=Date.now();store('listenStart',String(now));store('listenEnd',String(now+MS.listen));
  try{localStorage.setItem('tnt_st_exam'+CODE,'progress')}catch(e){}
  setPhase('listen');say('');run();
}
var MSG={listen:'Have you finished the Listening?\n\nYou cannot go back to the Listening after this.',read:'Have you finished Language & Reading?\n\nYou cannot go back after this.',write:'Submit your test now?\n\nYou cannot change your answers after this.'};
var AUTO={read:'&#9200; Listening time is over. <b>Language &amp; Reading has started</b> &ndash; you have '+R_MIN+' minutes.',write:'&#9200; Language &amp; Reading time is over. <b>The Writing has started</b> &ndash; you have '+W_MIN+' minutes.',done:'&#9200; Time is up. Your test has been submitted.'};
function advance(auto){
  var from=PHASE;if(!MS[from])return;
  if(!auto&&!ask(MSG[from]))return;
  var now=Date.now(),end=+load(from+'End'),st=+load(from+'Start');
  var stop=auto?end:now;
  store(from+'Used',String(Math.min(MS[from],stop-st)));
  var to=NEXT[from];
  if(to==='done'){clearInterval(tick);setPhase('done');paint(0,1);clock.className='';clock.textContent='Done';document.title=TITLE;say(auto?AUTO.done:'');results();return}
  store(to+'Start',String(stop));store(to+'End',String(stop+MS[to]));
  setPhase(to);say(auto?AUTO[to]:'');if(auto)setTimeout(function(){say('')},12000);run();
}
$('#bStartTest').onclick=startTest;
$('#bLDone').onclick=function(){advance(false)};
$('#bRDone').onclick=function(){advance(false)};
$('#bSubmit').onclick=function(){advance(false)};

/* ---------- watching for leaving the test (other tabs, other apps, closing, a second tab) ---------- */
var DLG=false;function ask(m){DLG=true;try{return confirm(m)}finally{setTimeout(function(){DLG=false},300)}}
var MYID=Math.random().toString(36).slice(2),DUP=false;
function num(k){return +load(k)||0}
function active(){return !!MS[PHASE]}
function phLabel(){return PNAME[PHASE]}
function hm(ms){var s=Math.round(ms/1000),m=Math.floor(s/60);s=s%60;return m+':'+(s<10?'0':'')+s}
function clockAt(){return fmt(+load(PHASE+'End')-Date.now())+' left'}
function logIt(t){var l=load('wLog')||'';l=(l?l+'; ':'')+t;if(l.length>1500)l=l.slice(-1500);store('wLog',l)}
function wCount(){var b=$('#wCnt');if(!b)return;var n=num('wLeaves'),c=num('wCloses'),d=num('wDup');
  b.innerHTML=(n||c||d)?'<span class="wc">Đã rời trang: <b>'+n+'</b> lần ('+hm(num('wAway'))+')'+(c?' &middot; Đóng/tải lại: <b>'+c+'</b>':'')+(d?' &middot; Mở 2 tab: <b>'+d+'</b>':'')+'</span>':''}
function warn(title,body,block){
  $('#wTitle').innerHTML=title;$('#wBody').innerHTML=body;$('#wOk').style.display=block?'none':'';
  $('#wModal').style.display='flex';wCount()}
$('#wOk').onclick=function(){$('#wModal').style.display='none'};
function tail(){return '<p>Việc này <b>đã được ghi lại và gửi cho giáo viên</b>. Không sử dụng AI, từ điển hay bất kỳ tài liệu nào khi làm bài.</p>'
  +'<p class="wsum">Đã rời trang: <b>'+num('wLeaves')+' lần</b> (tổng cộng '+hm(num('wAway'))+') &middot; Đóng/tải lại trang: <b>'+num('wCloses')+' lần</b> &middot; Mở bài thi ở 2 tab: <b>'+num('wDup')+' lần</b></p>'}
function away(){if(DUP||DLG||!active()||load('lvAt'))return;store('lvAt',String(Date.now()))}
function back(){if(DUP||document.hidden)return;var t=+load('lvAt');if(!t)return;store('lvAt',null);
  if(!active())return;var d=Date.now()-t;if(d<1000)return;
  store('wLeaves',String(num('wLeaves')+1));store('wAway',String(num('wAway')+d));logIt(phLabel()+' '+clockAt()+': left '+hm(d));
  warn('&#9888;&#65039; Cảnh báo: Em vừa rời khỏi trang bài thi!','<p>Em vừa rời khỏi bài thi trong <b>'+hm(d)+'</b> (mở tab khác, chuyển sang ứng dụng khác hoặc thu nhỏ trình duyệt).</p>'+tail())}
document.addEventListener('visibilitychange',function(){if(document.hidden)away();else back()});
window.addEventListener('blur',away);window.addEventListener('focus',back);
/* only one tab may have the test open */
var other=null;try{other=JSON.parse(load('tab')||'null')}catch(e){}
if((PHASE==='ready'||active())&&other&&other.id!==MYID&&Date.now()-other.t<3000){
  DUP=true;
  if(active()){store('wDup',String(num('wDup')+1));logIt(phLabel()+' '+clockAt()+': opened the test in a second tab')}
  store('dupPing',String(Date.now()));
  setTimeout(function(){lock('#lWrap',true);lock('#rWrap',true);lock('#wWrap',true);$('#bStartTest').disabled=true;
    warn('&#9940; Bài thi đang được mở ở một tab khác!','<p>Không được mở bài thi ở 2 tab. <b>Hãy đóng tab này</b> và quay lại tab đang làm bài.</p>'+(active()?tail():''),true)},0);
}else{
  var beat=function(){store('tab',JSON.stringify({id:MYID,t:Date.now()}));if(active()&&!load('lvAt'))store('hb',String(Date.now()))};
  beat();setInterval(beat,1000);
  window.addEventListener('storage',function(e){if(e.key===KEY+'dupPing'&&e.newValue&&active())
    warn('&#9888;&#65039; Cảnh báo: Em vừa mở bài thi ở một tab khác!','<p>Không được mở bài thi ở 2 tab. Hãy đóng tab mới và làm bài ở tab này.</p>'+tail())});
  window.addEventListener('pagehide',function(){var o=null;try{o=JSON.parse(load('tab')||'null')}catch(e){}if(o&&o.id===MYID)store('tab',null);if(active())away()});
  /* the test page was closed or reloaded during the test */
  if(active()){var t0=+load('lvAt')||+load('hb'),gone=t0?Date.now()-t0:0;store('lvAt',null);
    store('wCloses',String(num('wCloses')+1));store('wAway',String(num('wAway')+gone));logIt(phLabel()+' '+clockAt()+': closed/reloaded the page, away '+hm(gone));
    setTimeout(function(){warn('&#9888;&#65039; Cảnh báo: Em vừa đóng hoặc tải lại trang bài thi!','<p>Em đã rời khỏi bài thi trong <b>'+hm(gone)+'</b>. Thời gian làm bài vẫn tiếp tục chạy khi trang bị đóng.</p>'+tail())},0)}
}
(function(){var st=document.createElement('style');st.textContent=
 '#watch{display:none;background:#fff4e5;color:#7a3e00;border-top:1px solid #f0c27a;font-size:13.5px;line-height:1.4;padding:6px 14px;text-align:center}'
 +'#watch .wc{display:inline-block;background:#c0392b;color:#fff;border-radius:10px;padding:1px 8px;margin-left:4px}'
 +'#wModal{display:none;position:fixed;inset:0;background:rgba(20,20,40,.7);z-index:9999;align-items:center;justify-content:center;padding:16px}'
 +'#wModal .wbox{background:#fff;border-radius:16px;max-width:520px;padding:22px 24px;border-top:8px solid #c0392b;box-shadow:0 10px 40px rgba(0,0,0,.4)}'
 +'#wModal h2{color:#c0392b;margin:0 0 10px;font-size:21px}#wModal p{margin:8px 0;font-size:16px;line-height:1.5}'
 +'#wModal .wsum{background:#fdecea;border-radius:8px;padding:8px 10px;font-size:14.5px}'
 +'#wModal button{margin-top:12px;background:#c0392b;color:#fff;border:0;border-radius:10px;padding:11px 18px;font-size:16px;font-weight:700;cursor:pointer;width:100%}'
 +'.intro li.vi{background:#fff4e5;border-radius:8px;padding:6px 8px;list-style:none;margin-left:-18px}'
 +'@media print{#watch,#wModal{display:none!important}}';document.head.appendChild(st)})();
function watchShow(){$('#watch').style.display=active()?'block':'none';wCount()}
window.addEventListener('beforeunload',function(e){if(MS[PHASE]){e.preventDefault();e.returnValue=''}});
show();watchShow();
if(MS[PHASE])run();
else if(PHASE==='done'){clock.textContent='Done';results()}

/* ---------- result (no pass / fail): the Google Sheet script marks the test and sends back the score ---------- */
function writing(){var out=[];
  $$('#wWrap section.part').forEach(function(p){var parts=$$('[name]',p).map(function(e,i){var v=getVal(e.name);return (e.tagName==='TEXTAREA'?'':(i+1)+') ')+(v||'(not answered)')});
    out.push(p.querySelector('h2').textContent.replace(/^Writing \d · /,'')+': '+parts.join(e_nl(p)))});
  return out.join('\n\n')}
function e_nl(p){return $('textarea',p)?'\n':'  '}
function results(){
  var qIds=ids.filter(function(id){return /^[LR]/.test(id)});
  var when=new Date(+load('attempt')||Date.now()).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  var lUsed=fmt(+load('listenUsed')||0),rUsed=fmt(+load('readUsed')||0),wUsed=fmt(+load('writeUsed')||0);
  var W=writing();
  var h='<h2>Your test result</h2><div id="scoreBox"></div>'
   +'<div class="rhead"><div><span>Name</span><br><b>'+escH(NAME)+' ('+escH(CLASS)+')</b></div><div><span>Test</span><br><b>'+escH(TNAME)+' &middot; code '+CODE+'</b></div>'
   +'<div><span>Date</span><br><b>'+when+'</b></div></div>'
   +((num('wLeaves')||num('wCloses')||num('wDup'))?'<p class="send err">&#9888;&#65039; Em đã rời khỏi trang bài thi <b>'+num('wLeaves')+' lần</b> (tổng cộng '+hm(num('wAway'))+'), đóng/tải lại trang <b>'+num('wCloses')+' lần</b>, mở bài thi ở 2 tab <b>'+num('wDup')+' lần</b>. Giáo viên sẽ nhìn thấy thông tin này.</p>':'')
   +'<div id="sendBox"></div>'
   +'<div class="rbtns"><button id="bPrint">Print / Save as PDF</button></div>';
  h+='<h3>Your writing</h3><p>'+escH(W).replace(/\n/g,'<br>')+'</p>';
  h+='<p class="hint">Your writing and speaking are marked by your teacher. They are not included in this score.</p>';
  var r=$('#result');r.innerHTML=h;r.style.display='block';
  $('#bPrint').onclick=function(){window.print()};
  var box=$('#sendBox'),sb=$('#scoreBox');
  function showScore(j){
    sb.innerHTML='<div class="bandbox score"><div class="pct">'+j.percent+'%</div><div><div class="bname">'+j.score+' out of '+j.max+' correct</div>'
      +'<div class="bsub">Listening '+j.lS+' / '+j.lMax+' &middot; Language &amp; Reading '+j.rS+' / '+j.rMax+'. Your teacher will mark your Writing and Speaking.</div></div></div>';
    box.innerHTML='<div class="send ok">&#10003; Your test has been sent to your teacher.</div>';
    try{localStorage.setItem('tnt_st_exam'+CODE,'done:'+j.percent+'%')}catch(e){}
  }
  var saved=null;try{saved=JSON.parse(load('res')||'null')}catch(e){}
  if(saved&&saved.ok){showScore(saved);return}
  var data={type:'submit',token:SES.token,timestamp:new Date(+load('attempt')||Date.now()).toISOString(),name:NAME,className:CLASS,
    lUsed:lUsed,rUsed:rUsed,wUsed:wUsed,leaves:num('wLeaves'),away:hm(num('wAway')),closes:num('wCloses'),dupTabs:num('wDup'),wLog:load('wLog')||'',writing:W,answers:{}};
  qIds.forEach(function(id){data.answers[id]=getVal(id)});
  function send(){
    box.innerHTML='<div class="send wait">&#8987; Sending your test to your teacher&hellip; Please do not close this page.</div>';
    PETLOCK.call(data,4).then(function(j){
      if(!j||!j.ok){var e=new Error(j&&j.msg||'not saved');e.msg=j&&j.msg;throw e}
      store('res',JSON.stringify(j));showScore(j);
    }).catch(function(err){
      box.innerHTML=err&&err.msg==='session'
        ?'<div class="send err">&#9888; Your test could not be sent because it was started too long ago. Please show this page to your teacher.</div>'
        :'<div class="send err">&#9888; Could not send your test (check your internet). Your answers are saved on this device. <button id="bResend">Try again</button></div>';
      var b=$('#bResend');if(b)b.onclick=send});
  }
  send();
}
}
})();
