/* 电影级示范场景：共识收敛 · 星图运镜
   包含程序化贴图、粒子轨迹、分镜运镜、同步旁白。覆盖 principles.js 中的 consensus 模块。 */
(function(global){
'use strict';
var P=global.Principles;
if(!P)return;
var C={blue:0x4fd1ff,teal:0x2ee6c5,amber:0xffb84d,red:0xff5670,violet:0xa98bff};
var DUR=38,STEP=7.6;
var NODES=[
[-7.2,1.4,-2.4],[-4.6,4.1,1.2],[-1.2,2.6,3.6],[2.4,3.8,1.0],[5.8,1.6,-1.6],
[-5.4,-2.6,1.4],[-1.6,-1.2,4.2],[2.2,-2.6,2.2],[6.0,-2.2,-2.0],[0.2,0.2,-4.4]
];
var LINKS=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[2,6],[3,7],[1,9],[9,4],[9,6],[4,8]];
var PHASES=[
{label:'星图苏醒',title:'01 / 星图苏醒',text:'每个光球都是一个全节点，各自保存完整账本。没有中心服务器，也没有人掌控全局视角。'},
{label:'交易广播',title:'02 / 交易广播',text:'一笔交易被广播出去。Gossip 协议让消息像涟漪般扩散，收到消息的节点校验后继续转发。'},
{label:'选出出块者',title:'03 / 选出出块者',text:'PoW 下算力最强的节点率先找到合法区块；PoS 下则由质押权重决定。胜者获得 broadcast 的权利。'},
{label:'分叉出现',title:'04 / 分叉出现',text:'网络延迟让两个区块几乎同时出现，链在这里短暂分叉。不同节点暂时看到了不同版本的账本。'},
{label:'最长链胜出',title:'05 / 最长链胜出',text:'节点总是采纳累计难度更高的长链。短支被抛弃，全网重新收敛到同一份账本——这就是共识。'}
];
var VIEWS=[
{from:[0,9.5,25],to:[3.5,10.5,23],look:[0,0,0]},
{from:[11,6,17],to:[6,5,14],look:[0,0,0]},
{from:[8,4,10],to:[6,2.5,8],look:[2.4,3.8,1]},
{from:[-3,7.5,18],to:[4,6.5,16],look:[0,0.5,0]},
{from:[0,5,15],to:[0,10,25],look:[0,0,0]}
];

function rand(seed){return function(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function cv(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function glowTexture(){
var c=cv(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.75)');
g.addColorStop(.55,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');
x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);
}
function nebulaTexture(){
var c=cv(768,384),x=c.getContext('2d'),r=rand(20261209);
x.fillStyle='#030812';x.fillRect(0,0,768,384);
var cols=[[79,209,255],[46,230,197],[169,139,255],[255,184,77]];
for(var i=0;i<46;i++){
var cx=r()*768,cy=r()*384,rad=40+r()*190,col=cols[Math.floor(r()*cols.length)];
var g=x.createRadialGradient(cx,cy,0,cx,cy,rad);
g.addColorStop(0,'rgba('+col[0]+','+col[1]+','+col[2]+','+(0.05+r()*0.13).toFixed(3)+')');
g.addColorStop(1,'rgba('+col[0]+','+col[1]+','+col[2]+',0)');
x.fillStyle=g;x.fillRect(0,0,768,384);
}
for(var j=0;j<700;j++){x.fillStyle='rgba(210,240,255,'+(0.08+r()*0.55).toFixed(2)+')';x.fillRect(r()*768,r()*384,r()*1.6+.3,r()*1.6+.3);}
return new THREE.CanvasTexture(c);
}
function nodeTexture(){
var c=cv(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,64);
g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.24,'rgba(255,255,255,.55)');
g.addColorStop(.52,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');
x.fillStyle=g;x.fillRect(0,0,128,128);
x.strokeStyle='rgba(255,255,255,.72)';x.lineWidth=1.6;
x.beginPath();x.arc(64,64,35,0,Math.PI*2);x.stroke();
x.strokeStyle='rgba(255,255,255,.35)';
x.beginPath();x.arc(64,64,47,0,Math.PI*2);x.stroke();
for(var i=0;i<12;i++){var a=i/12*Math.PI*2;x.beginPath();x.moveTo(64+Math.cos(a)*49,64+Math.sin(a)*49);x.lineTo(64+Math.cos(a)*56,64+Math.sin(a)*56);x.stroke();}
x.fillStyle='rgba(255,255,255,.95)';x.fillRect(62,62,4,4);
return new THREE.CanvasTexture(c);
}
function gridTexture(){
var c=cv(512,512),x=c.getContext('2d');x.clearRect(0,0,512,512);
x.strokeStyle='rgba(79,209,255,.16)';x.lineWidth=1;
for(var i=0;i<=16;i++){var p=i*32;x.beginPath();x.moveTo(p,0);x.lineTo(p,512);x.stroke();x.beginPath();x.moveTo(0,p);x.lineTo(512,p);x.stroke();}
x.strokeStyle='rgba(255,184,77,.22)';x.lineWidth=2;x.strokeRect(96,96,320,320);
return new THREE.CanvasTexture(c);
}
function sprite(tex,color,size,x,y,z,op){
var m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));
m.position.set(x,y,z);m.scale.setScalar(size);return m;
}
function vec(a){return new THREE.Vector3(a[0],a[1],a[2]);}
function ease(u){return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;}

P.consensus={
title:'共识收敛',subtitle:'电影级星图：粒子广播、分叉对决、镜头运镜与同步旁白。',action:'下一幕 ▶',altLabel:'切换 PoW / PoS',
info:'<b>共识收敛</b> · 这是一个电影级示范关：镜头会自动推拉，底部旁白与画面同步。点击任意节点聚焦，点击高亮的出块节点切换 PoW / PoS，点「下一幕」手动跳镜。',
build:function(scene,clickable){
var glow=glowTexture(),neb=nebulaTexture(),nt=nodeTexture(),gt=gridTexture();
var sky=new THREE.Mesh(new THREE.SphereGeometry(70,32,20),new THREE.MeshBasicMaterial({map:neb,side:THREE.BackSide,transparent:true,opacity:.92,depthWrite:false}));scene.add(sky);
var grid=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshBasicMaterial({map:gt,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));
grid.rotation.x=-Math.PI/2;grid.position.y=-6.4;scene.add(grid);

var nodes=[],halos=[],rings=[];
NODES.forEach(function(p,i){
var h=sprite(glow,C.blue,2.6,p[0],p[1],p[2],.42);scene.add(h);halos.push(h);
var n=sprite(nt,i===3?C.amber:C.blue,1.35,p[0],p[1],p[2],.95);scene.add(n);nodes.push(n);
var rg=new THREE.Mesh(new THREE.TorusGeometry(.85,.012,6,48),new THREE.MeshBasicMaterial({color:i===3?C.amber:C.blue,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));
rg.position.set(p[0],p[1],p[2]);rg.rotation.x=Math.PI/2.6;scene.add(rg);rings.push(rg);
var hit=new THREE.Mesh(new THREE.SphereGeometry(.95,8,8),new THREE.MeshBasicMaterial({visible:false}));
hit.position.set(p[0],p[1],p[2]);hit.userData={node:i};scene.add(hit);clickable.push(hit);
});

var links=[],pts=[],r=rand(77);
LINKS.forEach(function(L){
var a=vec(NODES[L[0]]),b=vec(NODES[L[1]]),mid=a.clone().add(b).multiplyScalar(.5);mid.y+=.8+r()*1.1;
var curve=new THREE.QuadraticBezierCurve3(a,mid,b),arr=curve.getPoints(28);
var g=new THREE.BufferGeometry().setFromPoints(arr);
var line=new THREE.Line(g,new THREE.LineBasicMaterial({color:C.blue,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false}));
scene.add(line);links.push(line);pts.push(arr);
});

var packets=[];
LINKS.forEach(function(L,k){
var arr=pts[k];
for(var j=0;j<2;j++){
var s=sprite(glow,j?C.teal:C.blue,.62,arr[0].x,arr[0].y,arr[0].z,.9);scene.add(s);
packets.push({mesh:s,arr:arr,p:(k*.13+j*.5)%1,speed:.15+r()*.13,dir:(k+j)%2?1:-1});
}
});

var forkA=[],forkB=[],w=vec(NODES[3]);
var ends=[[6.8,5.8,-1.2],[9.6,4.4,-.4],[9.2,6.9,-2.6],[8.6,2.4,-1.8]];
function branch(targets,color,store){
for(var i=0;i<targets.length-1;i++){
var a=i===0?w:vec(targets[i]),b=vec(targets[i+1]),m=a.clone().add(b).multiplyScalar(.5);m.y+=.45;
var arr=new THREE.QuadraticBezierCurve3(a,m,b).getPoints(20);
for(var q=0;q<3;q++){
var g=new THREE.BufferGeometry().setFromPoints(arr.map(function(v){return v.clone().add(new THREE.Vector3(0,q*.035-.035,0));}));
var ln=new THREE.Line(g,new THREE.LineBasicMaterial({color:color,transparent:true,opacity:.28+q*.14,blending:THREE.AdditiveBlending,depthWrite:false}));
ln.geometry.setDrawRange(0,0);scene.add(ln);store.push(ln);
}
}
}
branch(ends,C.amber,forkA);
branch([ends[0],[8.2,5.2,.4]],C.violet,forkB);

var wave=new THREE.Mesh(new THREE.TorusGeometry(.9,.045,8,64),new THREE.MeshBasicMaterial({color:C.amber,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
wave.position.copy(w);wave.rotation.x=Math.PI/2;scene.add(wave);

var dp=[],dr=rand(991);
for(var d=0;d<260;d++)dp.push((dr()-.5)*46,(dr()-.5)*24,(dr()-.5)*34);
var dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));
var dust=new THREE.Points(dg,new THREE.PointsMaterial({color:C.blue,size:.07,transparent:true,opacity:.4,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(dust);

var st={clock:0,phase:0,mode:'pow',winner:3,nodes:nodes,halos:halos,rings:rings,links:links,packets:packets,
forkA:forkA,forkB:forkB,wave:wave,dust:dust,glow:glow,sky:sky,grid:grid,
focus:-1,focusUntil:0,camPos:vec(VIEWS[0].from),camLook:new THREE.Vector3(),jFlash:0};
return st;
},
update:function(st,dt,t){
st.clock+=dt;if(st.clock>=DUR)st.clock-=DUR;
st.phase=Math.min(4,Math.floor(st.clock/STEP));
if(st.jFlash>0)st.jFlash-=dt;
var u=ease((st.clock%STEP)/STEP),w=vec(NODES[st.winner]);
st.nodes.forEach(function(n,i){
var base=i===st.winner?1.75:1.25,pulse=1+Math.sin(t*2.2+i*1.3)*.09;
n.scale.setScalar(base*pulse);
n.material.color.setHex(i===st.winner?(st.mode==='pow'?C.amber:C.violet):(i===st.focus?C.teal:C.blue));
n.material.opacity=i===st.winner?.98:(i===st.focus?.95:.72);
st.halos[i].scale.setScalar((i===st.winner?3.6:2.5)*(1+Math.sin(t*1.6+i)*.08));
st.halos[i].material.color.setHex(i===st.winner?(st.mode==='pow'?C.amber:C.violet):C.blue);
st.rings[i].rotation.z+=dt*(i===st.winner?.55:.12);
st.rings[i].material.color.setHex(i===st.winner?(st.mode==='pow'?C.amber:C.violet):C.blue);
});
st.packets.forEach(function(o,k){
o.p+=dt*o.speed*(o.dir>0?1:-1);if(o.p>1)o.p=0;if(o.p<0)o.p=1;
var f=o.p*(o.arr.length-1),i=Math.floor(f),v=o.arr[i].clone().lerp(o.arr[Math.min(o.arr.length-1,i+1)],f-i);
o.mesh.position.copy(v);
var hot=st.phase===1||st.phase===2;
o.mesh.material.opacity=hot?.95:.22;
o.mesh.scale.setScalar(hot?.72:.42);
});
var grow=st.phase===3?Math.min(1,(st.clock-3*STEP)/STEP*1.6):(st.phase===4?1:0);
st.forkA.forEach(function(l){l.geometry.setDrawRange(0,Math.floor(grow*21));l.material.color.setHex(st.mode==='pow'?C.amber:C.violet);l.material.opacity=st.phase===4?.62:.4;});
st.forkB.forEach(function(l){l.geometry.setDrawRange(0,Math.floor(Math.min(1,grow*.82)*21));l.material.opacity=st.phase===4?.13:.35;});
var wp=Math.max(0,1-(st.clock-4*STEP)/2.4);
st.wave.material.opacity=st.phase===4?wp*.8:0;
st.wave.scale.setScalar(1+(st.phase===4?(st.clock-4*STEP)*3.4:0));
st.wave.position.copy(w);
st.dust.rotation.y+=dt*.012;
st.sky.rotation.y+=dt*.004;
},
cinematic:function(camera,st,dt){
var v=VIEWS[st.phase],u=ease((st.clock%STEP)/STEP);
var desired=vec(v.from).lerp(vec(v.to),u);
desired.x+=Math.sin(st.clock*.24)*.35;desired.y+=Math.cos(st.clock*.19)*.22;
var look=vec(v.look);
if(st.phase===2)look=vec(NODES[st.winner]).lerp(new THREE.Vector3(0,0,0),1-u*.45);
st.camPos.lerp(desired,Math.min(1,dt*1.9));
st.camLook.lerp(look,Math.min(1,dt*2.4));
camera.position.copy(st.camPos);camera.lookAt(st.camLook);
},
getCaption:function(st){
if(st.clock<st.focusUntil&&st.focus>=0){
var n=NODES[st.focus];
return {index:st.phase+1,total:5,title:'节点 #'+st.focus,
text:'坐标 ('+n[0].toFixed(1)+', '+n[1].toFixed(1)+', '+n[2].toFixed(1)+')。每个全节点独立校验交易并保存账本副本；'+(st.focus===st.winner?'它是本轮的出块节点，点击可切换共识模式。':'没有谁能单方面修改历史。'),
progress:(st.clock%STEP)/STEP,steps:PHASES.map(function(p){return p.label;}),badge:st.mode.toUpperCase()+' · 聚焦'};
}
var p=PHASES[st.phase];
return {index:st.phase+1,total:5,title:p.title,text:p.text,progress:(st.clock%STEP)/STEP,
steps:PHASES.map(function(x){return x.label;}),badge:st.mode.toUpperCase()+' · 自动运镜'};
},
act:function(st){
st.clock=(st.phase+1)*STEP;if(st.clock>=DUR)st.clock=0;st.phase=Math.floor(st.clock/STEP);st.jFlash=.5;
return '<b>镜头切换</b> · 已跳到第 '+(st.phase+1)+' 幕「'+PHASES[st.phase].label+'」。镜头会在几秒内平滑跟进，旁白同步更新。';
},
alt:function(st){
st.mode=st.mode==='pow'?'pos':'pow';
st.winner=st.mode==='pow'?3:6;
st.clock=2*STEP+.2;st.phase=2;st.focus=-1;st.focusUntil=0;
return '<b>'+(st.mode==='pow'?'PoW':'PoS')+' 模式</b> · '+(st.mode==='pow'?'节点 #3 凭算力胜出，出块者标记变为金色。算力是成本，也是安全边界。':'节点 #6 凭质押权重胜出，标记变为紫色。作恶会被罚没质押，这是权益证明的约束。')+' 镜头正在飞向新的出块者。';
},
pick:function(st,obj){
var i=obj.userData&&obj.userData.node;
if(i===undefined||i===null)return null;
st.focus=i;st.focusUntil=st.clock+4.5;
var winner=i===st.winner;
return '<b>节点 #'+i+(winner?' · 出块者':'')+'</b> · '+(winner?'它本轮获得记账权。点击它或按「切换 PoW / PoS」比较两种共识差异。':'它保存着同样的账本副本，并独立验证每一条消息。旁白已临时切换到该节点说明，4 秒后回到自动解说。');
}
};
})(window);
