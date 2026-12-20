/* Teacher: the whole test for one test code (preview.html?code=N), with the answers.
   The page asks the Google Sheet script (with the teacher password saved by teacher.html) for the key of the
   encrypted test and for the answers. Nothing is timed, saved or sent. */
(function(){
'use strict';
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function escH(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
var m=/[?&]code=(\d+)/.exec(location.search),CODE=m?+m[1]:0,app=$('#app');
function msg(h){app.innerHTML='<main><div class="intro">'+h+'</div></main>'}
var pw='';try{pw=localStorage.getItem('tnt_tpw')||''}catch(e){}
if(!CODE){msg('<h1>Test not found</h1><p><a href="teacher.html">&larr; Teacher page</a></p>');return}
if(!pw){msg('<h1>Please log in first</h1><p><a href="teacher.html?code='+CODE+'">&larr; Teacher page</a></p>');return}
PETLOCK.call({type:'teacher',action:'whole',code:CODE,pw:pw}).then(function(r){
  if(!r||!r.ok){msg(r&&r.msg==='code'?'<h1>Test code not found</h1><p><a href="teacher.html">&larr; Teacher page</a></p>':'<h1>Please log in again</h1><p><a href="teacher.html?code='+CODE+'">&larr; Teacher page</a></p>');return}
  return PETLOCK.open(r.test,r.key).then(function(t){init(t,r)});
}).catch(function(){msg('Could not connect to the Google Sheet. <a href="teacher.html?code='+CODE+'">Back</a>')});

function init(T,R){
var E=R.exam,SHOW=R.show,ANS=R.answers;
document.title=E.name+' – whole test (teacher)';
app.innerHTML='<main class="pv" id="pv">'
 +'<div class="pv-top"><p><a href="teacher.html?code='+CODE+'">&larr; Teacher page</a></p>'
 +'<h1>'+escH(E.name)+' &middot; code '+CODE+' &middot; whole test</h1>'
 +'<p>This is what your students see, with the correct answers filled in (green). Under a box: other answers that are also accepted. Nothing here is timed or sent to the sheet.</p>'
 +'<label class="tg"><input type="checkbox" id="showAns" checked> Show the answers</label> &nbsp; <a href="#" id="bPrint">&#128424; Print / Save as PDF</a></div>'
 +'<h2 class="pvh l">&#127911; Listening &middot; '+E.lmin+' minutes</h2>'+T.sections.listen
 +'<h2 class="pvh">&#128214; Language &amp; Reading &middot; '+E.rmin+' minutes</h2>'+T.sections.lang
 +'<h2 class="pvh w">&#9997;&#65039; Writing &middot; '+E.wmin+' minutes</h2>'+T.sections.write
 +'</main>';
if(window.TN_ZOOM)TN_ZOOM($('#pv'));
$$('#pv input, #pv select, #pv textarea').forEach(function(e){if(e.id!=='showAns')e.disabled=true});
var inGroup={};(R.groups||[]).forEach(function(g){g.forEach(function(id){inGroup[id]=g})});
/* other accepted answers under each box */
Object.keys(ANS).forEach(function(id){
  if(/b$/.test(id))return;
  var e=$('[name="'+id+'"]');if(!e||e.type==='radio'||e.tagName==='SELECT')return;
  var alts=ANS[id].split('|').map(function(x){return x.replace(/^=/,'')}),note='';
  if(inGroup[id]){if(id===inGroup[id][0])note='Any order.'+(ANS[id].indexOf('=')>=0?' Capital letters needed.':'')}
  else if(alts.length>1)note='Also accepted: '+alts.slice(1).join(' / ');
  if(ANS[id+'b']!==undefined){var b=ANS[id+'b'].split('|');note+=(note?' \u00b7 ':'')+'Both boxes must be right.'+(b.length>1?' Second box also: '+b.slice(1).join(' / '):'')}
  if(!note)return;
  var s=document.createElement('span');s.className='akey';s.textContent=note;
  var host=ANS[id+'b']!==undefined?($('[name="'+id+'b"]')||e):e;
  host.parentNode.insertBefore(s,host.nextSibling)});
function apply(on){
  $('#pv').classList.toggle('noans',!on);
  Object.keys(SHOW).forEach(function(id){var k=SHOW[id];
    $$('[name="'+id+'"]').forEach(function(e){
      if(e.type==='radio'){var ok=on&&e.value===k;e.checked=ok;var lb=e.closest('label');if(lb)lb.classList.toggle('ok-opt',ok)}
      else{e.value=on?k:'';e.classList.toggle('ok-in',on)}
    })});
}
apply(true);
$('#showAns').onchange=function(){apply(this.checked)};
$('#bPrint').onclick=function(e){e.preventDefault();window.print()};
}
})();
