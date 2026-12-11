/* 通用步骤字幕：只提供 4 步进度提示，不再向场景添加任何装饰性元素 */
(function(global){
'use strict';
var T=function(s){return global.I18N?global.I18N.t(s):s;};
var P=global.Principles,E=global.Explain;
if(!P)return;
var stage=document.getElementById('stage'),tick=document.createElement('div');
tick.id='motionTicker';tick.innerHTML='<i>▶</i><b>01 / 04</b><span></span>';
if(stage)stage.appendChild(tick);
var tickB=tick.querySelector('b'),tickS=tick.querySelector('span'),activeKey=null,shownStep=-1;

function stepsFor(key){
var ex=E&&E[key];
if(!ex)return [T('正在演示'),T('观察变化'),T('理解原理'),T('完成演示')];
var lead=T(ex.lead),out=[lead.length>34?lead.slice(0,34)+'…':lead];
ex.secs.forEach(function(s){out.push(T(s[0])+' · '+T(s[1]).slice(0,22));});
return out;
}
function showStep(n){
if(n===shownStep)return;shownStep=n;
tickB.textContent=String(n+1).padStart(2,'0')+' / 04';
tickS.textContent=(activeKey&&stepsFor(activeKey)[n])||T('演示进行中');
}
function buildBoost(key){return {clock:0,key:key,camPos:new THREE.Vector3(7.9,6.5,13.7)};}
function updateBoost(b,dt){b.clock+=dt;showStep(Math.floor(b.clock/6)%4);}
Object.keys(P).forEach(function(k){
var m=P[k];if(!m||m.cinematic)return;
var ob=m.build,ou=m.update,oa=m.act;
m.build=function(scene,clickable){
var st=ob.call(m,scene,clickable);
if(st&&typeof st==='object'){st._boost=buildBoost(k);activeKey=k;shownStep=-1;showStep(0);}
return st;
};
m.update=function(st,dt,t){
if(st&&st._boost)updateBoost(st._boost,dt);
if(ou)ou.call(m,st,dt,t);
};
m.act=function(st){
var msg=oa?oa.call(m,st):null;
if(st&&st._boost){st._boost.clock=(Math.floor(st._boost.clock/6)+1)*6%24;showStep(Math.floor(st._boost.clock/6)%4);}
return msg;
};
m.cinematic=function(camera,st,dt){
if(!st||!st._boost)return;
var a=st._boost.clock*.055;
var target=new THREE.Vector3(Math.sin(a)*15.5,9,Math.cos(a)*15.5);
st._boost.camPos.lerp(target,Math.min(1,dt*1.2));
camera.position.copy(st._boost.camPos);camera.lookAt(0,0,0);
};
m.getCaption=function(st){
if(!st||!st._boost)return null;
var steps=stepsFor(k),i=Math.floor(st._boost.clock/6)%4;
var names=[T('导语'),T('机制要点 1'),T('机制要点 2'),T('机制要点 3')];
return {index:i+1,total:4,title:names[i],text:steps[i],progress:(st._boost.clock%6)/6,
steps:steps.map(function(s,n){return (n+1)+' '+names[n];}),badge:T('步骤旁白')};
};
});
})(window);
