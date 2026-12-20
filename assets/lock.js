/* Locked test codes: talk to the Google Sheet script, and open the encrypted test files (tests/locked/tN.dat). */
(function(){
'use strict';
function url(){return (window.TN_CONFIG||{}).sheetUrl||''}
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
/* POST to the script; tries again a few times if the internet or Google is slow */
function call(body,tries){
  tries=tries||3;
  if(!url())return Promise.reject(new Error('nourl'));
  return fetch(url(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)})
    .then(function(r){return r.json()})
    .catch(function(err){if(tries<=1)throw err;return wait(800+Math.random()*2200).then(function(){return call(body,tries-1)})});
}
function b64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
/* fetch and decrypt one locked test: resolves to {title, parts} */
function open(n,key){
  if(!(window.crypto&&crypto.subtle))return Promise.reject(new Error('This browser is too old to open the test.'));
  return fetch('tests/locked/t'+n+'.dat').then(function(r){if(!r.ok)throw new Error('missing');return r.text()}).then(function(txt){
    var all=b64(txt.trim()),iv=all.slice(0,12),data=all.slice(12);
    return crypto.subtle.importKey('raw',b64(key),'AES-GCM',false,['decrypt']).then(function(k){
      return crypto.subtle.decrypt({name:'AES-GCM',iv:iv},k,data)});
  }).then(function(buf){return JSON.parse(new TextDecoder().decode(buf))});
}
window.PETLOCK={call:call,open:open};
})();
