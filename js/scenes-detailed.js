(function(global){
'use strict';
var P=global.Principles;
var BLUE=0x4fd1ff,TEAL=0x2ee6c5,AMBER=0xffb84d,RED=0xff5670,DIM=0x17384a,DARK=0x0d2a3c,LITE=0xd7f5ff;

function label(text,color,w,h){
var cv=document.createElement('canvas');cv.width=256;cv.height=96;
var cx=cv.getContext('2d');
cx.fillStyle='rgba(5,18,30,0.94)';cx.fillRect(0,0,256,96);
cx.strokeStyle=color;cx.lineWidth=4;cx.strokeRect(3,3,250,90);
cx.fillStyle=color;cx.font='bold 38px monospace';cx.textAlign='center';cx.textBaseline='middle';
cx.fillText(text,128,50);
var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));
sp.scale.set(w||1.6,h||0.6,1);return sp;
}
function box(parent,w,h,d,color,o,wire){
var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:color,wireframe:!!wire,transparent:o!==undefined,opacity:o===undefined?1:o}));
parent.add(m);return m;
}
function cyl(parent,rt,rb,h,seg,color,o){
var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12),new THREE.MeshBasicMaterial({color:color,transparent:o!==undefined,opacity:o===undefined?1:o}));
parent.add(m);return m;
}
function sph(parent,r,color,o){var m=new THREE.Mesh(new THREE.SphereGeometry(r,12,12),new THREE.MeshBasicMaterial({color:color,transparent:o!==undefined,opacity:o===undefined?1:o}));parent.add(m);return m;}
function torus(parent,r,tube,color,o){var m=new THREE.Mesh(new THREE.TorusGeometry(r,tube,8,48),new THREE.MeshBasicMaterial({color:color,transparent:o!==undefined,opacity:o===undefined?1:o}));parent.add(m);return m;}
function orient(c,a,b){var d=new THREE.Vector3().subVectors(b,a);var len=d.length();c.position.copy(a).add(b).multiplyScalar(0.5);c.scale.y=len;c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());}
function renderGrid(s,flash){
var N=16;
s.grid.forEach(function(m,i){
var on=s.bits[i],x=i%N,y=Math.floor(i/N);
m.position.set(3.8+x*0.28-2.24,y*0.28-2.24,0);
if(flash&&s.bits[i]!==s.oldBits[i])m.material.color.setHex(RED);
else m.material.color.setHex(on?TEAL:DIM);
});
}

P.bytecode={
title:'字节码执行',subtitle:'EVM 工厂：机械臂逐条取指，CPU 执行，栈与存储同步变化。',action:'单步执行',
info:'<b>EVM 工厂</b> · 传送带上是字节码指令，机械臂会把它们一条条送进 CPU。点「单步执行」，看栈和存储如何被改写。',
build:function(scene,clickable){
var belt=box(scene,12.5,0.18,1.8,DARK,0.95);belt.position.set(0,-1,0);
var rollers=[];
[-6,6].forEach(function(x){var r=cyl(scene,0.42,0.42,1.9,16,TEAL,0.75);r.rotation.x=Math.PI/2;r.position.set(x,-1,0);rollers.push(r);});
var ops=['PUSH1','PUSH2','ADD','SSTORE','PUSH1','MUL','RETURN'];
var cards=[];
ops.forEach(function(op,i){
var g=new THREE.Group();
box(g,0.95,0.06,1.3,0x123648,0.98);
var lb=label(op,AMBER,0.82,0.31);lb.position.set(0,0.34,0);g.add(lb);
g.position.set(-5.2+i*1.55,-0.8,0);
scene.add(g);cards.push(g);
});
var cpuBase=cyl(scene,1.7,1.9,0.28,18,DIM,0.8);cpuBase.position.set(0,0,-2.5);
var cpuShell=box(scene,2.3,2.3,2.3,BLUE,0.32,true);cpuShell.position.set(0,1.5,-2.5);
var cpuCore=box(scene,1.2,1.2,1.2,AMBER,0.95);cpuCore.position.set(0,1.5,-2.5);
var cpuRings=[];
for(var k=0;k<2;k++){var r=torus(scene,1.55+k*0.4,0.03,k?AMBER:TEAL,0.7);r.position.set(0,1.5,-2.5);r.rotation.x=Math.PI/2+k*0.45;cpuRings.push(r);}
var stackBase=box(scene,1.6,0.12,1.4,DIM,0.85);stackBase.position.set(5.3,-2.3,1);
var stack=[];
for(var i=0;i<3;i++){var b=box(scene,1.05,0.3,1.0,TEAL,0.9);b.position.set(5.3,-2.1+i*0.4,1);stack.push(b);}
var stackLabel=label('STACK',TEAL,1.3,0.45);stackLabel.position.set(5.3,-2.9,1);scene.add(stackLabel);
var storage=[];
for(var r=0;r<3;r++)for(var c=0;c<3;c++){var b=box(scene,0.52,0.52,0.12,DIM,0.65);b.position.set(4.5+c*0.78,2.7-r*0.78,-2.2);storage.push(b);}
var storeLabel=label('STORAGE',AMBER,1.7,0.45);storeLabel.position.set(5.3,3.7,-2.2);scene.add(storeLabel);
var armBase=new THREE.Vector3(0,4.8,-1.6);
var joint=sph(scene,0.24,AMBER);joint.position.copy(armBase);
var arm=cyl(scene,0.09,0.09,1,8,BLUE,0.95);
var claw1=box(scene,0.12,0.42,0.12,TEAL,0.95),claw2=box(scene,0.12,0.42,0.12,TEAL,0.95);
var s={scene:scene,rollers:rollers,cards:cards,ops:ops,cpuCore:cpuCore,cpuRings:cpuRings,stack:stack,storage:storage,storageLit:0,arm:arm,armBase:armBase,claw1:claw1,claw2:claw2,exec:{active:false,phase:0,t:0,idx:0},dur:[0.4,0.9,0.6],flash:0,step:0};
return s;
},
applyOp:function(s,op){
if(op.indexOf('PUSH')===0){
var b=box(s.scene,1.05,0.3,1.0,TEAL,0.9);
b.position.set(5.3,-2.1+s.stack.length*0.4,1);s.stack.push(b);
}else{
if(s.stack.length){var b=s.stack.pop();s.scene.remove(b);}
if(op==='SSTORE'&&s.storageLit<s.storage.length){s.storage[s.storageLit].material.color.setHex(AMBER);s.storageLit++;}
}
s.step++;
},
update:function(s,dt,t){
s.rollers.forEach(function(r){r.rotation.x+=dt*2.2;});
s.cpuRings.forEach(function(r,k){r.rotation.z+=dt*(0.4+k*0.25);});
if(s.flash>0){s.flash-=dt;s.cpuCore.material.color.setHex(s.flash>0?LITE:AMBER);}
var e=s.exec,cur=s.cards[e.idx];
var cardPos=cur.position.clone();
var hover=new THREE.Vector3(cardPos.x,cardPos.y+0.55,cardPos.z);
var cpuPos=new THREE.Vector3(0,1.5,-2.5);
var end=hover.clone();
if(e.active){
e.t+=dt/s.dur[e.phase];
if(e.t>=1){
e.t=0;e.phase++;
if(e.phase===2){this.applyOp(s,s.ops[e.idx]);s.flash=0.45;cur.visible=false;}
if(e.phase>=3){e.active=false;e.phase=0;e.idx=(e.idx+1)%s.cards.length;cur.visible=true;}
}
if(e.phase===0){end=hover.clone();}
else if(e.phase===1){end=hover.clone().lerp(cpuPos,e.t);cur.position.copy(end).add(new THREE.Vector3(0,-0.55,0));}
else if(e.phase===2){var nx=s.cards[(e.idx+1)%s.cards.length].position;end=cpuPos.clone().lerp(new THREE.Vector3(nx,nx.y+0.55,nx.z),e.t);}
}else{
end.y+=Math.sin(t*2)*0.08;
}
orient(s.arm,s.armBase,end);
s.claw1.position.copy(end);s.claw1.position.x-=0.24;
s.claw2.position.copy(end);s.claw2.position.x+=0.24;
},
act:function(s){
if(s.exec.active)return '<b>执行中</b> · 机械臂正在把指令送进 CPU，请稍候。';
s.exec.active=true;s.exec.phase=0;s.exec.t=0;
return '<b>取指 → 执行</b> · 正在执行第 '+(s.exec.idx+1)+' 条指令 <b>'+s.ops[s.exec.idx]+'</b>。机械臂取出指令送入 CPU，栈与存储会随之改变。';
}};

function prng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var x=Math.imul(seed^seed>>>15,1|seed);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296;};}
function seedOf(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function bitsOf(s){var r=prng(seedOf(s)),a=[];for(var i=0;i<256;i++)a.push(r()>0.5?1:0);return a;}

P.hash={
title:'哈希雪崩',subtitle:'哈希熔炉：字符被齿轮碾碎重组，吐出 256 位光栅。',action:'改一个字符',
info:'<b>哈希熔炉</b> · 左侧文字被送进旋转的熔炉碾碎，右侧 256 个光点是输出。点按钮改一个字符，看输出如何大面积翻转。',
build:function(scene,clickable){
var text='blockchain';
var panel=box(scene,4.2,2.4,0.3,DARK,0.95);panel.position.set(-6.4,0,0);
var word=label(text,TEAL,3.4,1.0);word.position.set(-6.4,0,0.35);scene.add(word);
var hopper=cyl(scene,2.2,0.85,2.8,20,BLUE,0.32,true);hopper.position.set(-1.8,1.7,0);
var gearA=torus(scene,1.05,0.16,AMBER,0.85);gearA.position.set(-2.4,-0.2,0.4);gearA.rotation.x=Math.PI/2;
var gearB=torus(scene,0.85,0.14,TEAL,0.85);gearB.position.set(-1.0,-0.7,-0.3);gearB.rotation.x=Math.PI/2;
for(var i=0;i<8;i++){
var a=i/8*Math.PI*2;
var ta=box(scene,0.3,0.55,0.22,AMBER,0.9);ta.position.set(-2.4+Math.cos(a)*1.05,-0.2+Math.sin(a)*1.05,0.4);ta.rotation.z=a;
var tb=box(scene,0.26,0.45,0.2,TEAL,0.9);tb.position.set(-1.0+Math.cos(a)*0.85,-0.7+Math.sin(a)*0.85,-0.3);tb.rotation.z=a;
}
var chamber=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35,0),new THREE.MeshBasicMaterial({color:AMBER,wireframe:true,transparent:true,opacity:0.75}));chamber.position.set(-1.8,-2.0,0);scene.add(chamber);
var parts=[];
for(var k=0;k<34;k++)parts.push(sph(scene,0.075,k%2?TEAL:BLUE,0.85));
var grid=[],N=16;
for(var y=0;y<N;y++)for(var x=0;x<N;x++)grid.push(sph(scene,0.085,DIM,0.9));
var s={text:text,bits:bitsOf(text),oldBits:bitsOf(text),word:word,hopper:hopper,gearA:gearA,gearB:gearB,chamber:chamber,parts:parts,grid:grid,flash:0,changed:0,heat:0};
renderGrid(s,false);return s;
},
placeGrid:function(s,flash){renderGrid(s,flash);},
update:function(s,dt,t){
var sp=s.heat>0?5:1;
s.gearA.rotation.z+=dt*sp;s.gearB.rotation.z-=dt*sp*1.2;s.chamber.rotation.y+=dt*sp*0.5;s.chamber.rotation.x+=dt*0.3;
s.hopper.rotation.y+=dt*0.2;
s.parts.forEach(function(m,i){
var p=(t*(0.35+s.heat*0.25)+i/s.parts.length)%1;
m.position.set(-6.0+p*4.2,1.4-p*3.0,Math.sin(i*2.1)*0.6);
if(p>0.72)m.position.x-=0.6;
});
if(s.flash>0){s.flash-=dt;s.heat-=dt;if(s.flash<=0){s.heat=0;placeGridSafe(s);}}
},
act:function(s){
var chars=s.text.split(''),idx=Math.floor(Math.random()*chars.length);
chars[idx]=chars[idx]==='a'?'b':'a';s.text=chars.join('');
s.oldBits=s.bits;s.bits=bitsOf(s.text);s.changed=0;
for(var i=0;i<256;i++)if(s.bits[i]!==s.oldBits[i])s.changed++;
s.flash=1.3;s.heat=1.3;
if(s.word.material.map&&s.word.material.map.dispose)s.word.material.map.dispose();
var cv=document.createElement('canvas');cv.width=256;cv.height=96;var cx=cv.getContext('2d');
cx.fillStyle='rgba(5,18,30,0.94)';cx.fillRect(0,0,256,96);cx.strokeStyle='#2ee6c5';cx.lineWidth=4;cx.strokeRect(3,3,250,90);
cx.fillStyle='#2ee6c5';cx.font='bold 38px monospace';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(s.text,128,50);
s.word.material.map=new THREE.CanvasTexture(cv);s.word.material.needsUpdate=true;
renderGrid(s,true);
return '<b>雪崩效应</b> · 输入改为 “'+s.text+'”，只改动一个字符，齿轮重新碾磨，256 位输出中有 <b>'+s.changed+'</b> 位翻转（红色光点）。';
}};
function placeGridSafe(s){renderGrid(s,false);}

P.merkle={
title:'Merkle 汇聚',subtitle:'Merkle 树：八笔交易作为果实，沿树枝汇聚成树顶的宝石。',action:'清除高亮',
info:'<b>Merkle 树</b> · 底部八块是交易，树枝把哈希两两合并，最终长成树顶的宝石。点任意交易，看它的证明路径如何点亮。',
build:function(scene,clickable){
var layers=[];
var y=[-2.8,-0.4,1.9,4.0];
var leaf=[];
for(var i=0;i<8;i++){
var b=box(scene,0.85,0.95,0.85,BLUE,0.95);
b.position.set(-5.4+i*1.55,y[0],0);
b.userData={tx:i};scene.add(b);clickable.push(b);leaf.push(b);
}
layers.push(leaf);
for(var lv=1;lv<=2;lv++){
var prev=layers[lv-1],row=[];
for(var j=0;j<prev.length/2;j++){
var n=new THREE.Mesh(new THREE.OctahedronGeometry(0.48),new THREE.MeshBasicMaterial({color:TEAL,transparent:true,opacity:0.85}));
n.position.set((prev[j].position.x+prev[j+1].position.x)/2,y[lv],0);scene.add(n);row.push(n);
}
layers.push(row);
}
var root=new THREE.Mesh(new THREE.OctahedronGeometry(0.8),new THREE.MeshBasicMaterial({color:AMBER}));
root.position.set(0,y[3],0);scene.add(root);
layers.push([root]);
var rootRing=torus(scene,1.25,0.035,AMBER,0.8);rootRing.position.copy(root.position);rootRing.rotation.x=Math.PI/2;
var branches=[];
for(var l=0;l<3;l++){
var prev=layers[l],next=layers[l+1];
for(var k=0;k<next.length;k++){
for(var q=0;q<2;q++){
var br=cyl(scene,0.055,0.055,1,8,DIM,0.8);
br.userData={layer:l,child:k};
scene.add(br);orient(br,prev[k*2+q].position,next[k].position);branches.push(br);
}
}
}
var s={layers:layers,root:root,rootRing:rootRing,branches:branches};
this.mark(s,0);return s;
},
mark:function(s,idx){
s.layers.forEach(function(row,l){row.forEach(function(n){n.material.color.setHex(l===0?BLUE:(l===3?AMBER:TEAL));n.material.opacity=l===0?0.95:0.85;});});
s.branches.forEach(function(b){b.material.color.setHex(DIM);});
var cur=idx;
for(var l=0;l<3;l++){
var parent=Math.floor(cur/2);
s.layers[l][cur].material.color.setHex(AMBER);
s.layers[l+1][parent].material.color.setHex(AMBER);
s.branches.forEach(function(b){if(b.userData.layer===l&&b.userData.child===parent)b.material.color.setHex(AMBER);});
cur=parent;
}
return '<b>证明路径</b> · 交易 #'+(idx+1)+' 沿点亮的树枝向上，经过 3 个兄弟哈希汇聚到树顶宝石，无需下载整棵树。';
},
update:function(s,dt,t){s.root.rotation.y+=dt*0.6;s.rootRing.rotation.z+=dt*0.4;},
pick:function(s,obj){if(obj.userData&&obj.userData.tx!==undefined)return this.mark(s,obj.userData.tx);return null;},
act:function(s){return this.mark(s,0);}
};
})(window);
