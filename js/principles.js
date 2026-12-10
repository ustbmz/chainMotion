(function(global){
'use strict';
var BLUE=0x4fd1ff,TEAL=0x2ee6c5,AMBER=0xffb84d,RED=0xff5670,DIM=0x17384a,DARK=0x0d2a3c;
function prng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var x=Math.imul(seed^seed>>>15,1|seed);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296;};}
function seedOf(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function bitsOf(s){var r=prng(seedOf(s)),a=[];for(var i=0;i<256;i++)a.push(r()>0.5?1:0);return a;}
function addStars(scene){
var p=[];for(var i=0;i<340;i++)p.push((Math.random()-0.5)*36,(Math.random()-0.5)*18,(Math.random()-0.5)*26);
var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:BLUE,size:0.045,transparent:true,opacity:0.38})));
}
var modules={};
modules.hash={
title:'哈希雪崩',subtitle:'字符被吸入哈希函数，输出变成 256 个光点。',action:'改一个字符',
build:function(scene,clickable){
var text='blockchain',dots=[];
for(var i=0;i<10;i++){var m=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,10),new THREE.MeshBasicMaterial({color:TEAL}));m.position.set(-8,2.6-i*0.58,Math.sin(i*1.3)*0.5);scene.add(m);dots.push(m);}
var vortex=new THREE.Group();
for(var k=0;k<4;k++){var ring=new THREE.Mesh(new THREE.TorusGeometry(1.1+k*0.42,0.022,8,90),new THREE.MeshBasicMaterial({color:k%2?BLUE:AMBER,transparent:true,opacity:0.6-k*0.1}));ring.rotation.x=Math.PI/2.2+k*0.25;vortex.add(ring);}
vortex.position.set(-1.4,0,0);scene.add(vortex);
var pos=[],col=[],N=16;
for(var y=0;y<N;y++)for(var x=0;x<N;x++){pos.push(5.2+x*0.32-2.4,y*0.32-2.4,Math.sin(x*0.7+y*0.4)*0.35);col.push(0.1,0.3,0.4);}
var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
var pts=new THREE.Points(geo,new THREE.PointsMaterial({size:0.13,vertexColors:true,transparent:true,opacity:0.95}));scene.add(pts);
var st={text:text,bits:bitsOf(text),oldBits:bitsOf(text),flash:0,dots:dots,vortex:vortex,geo:geo,changed:0};
this.apply(st,false,true);return st;
},
apply:function(st,flash,init){
var arr=st.geo.attributes.color.array;
for(var i=0;i<256;i++){
var on=st.bits[i];
if(flash&&!init&&st.bits[i]!==st.oldBits[i]){arr[i*3]=1;arr[i*3+1]=0.34;arr[i*3+2]=0.44;}
else if(on){arr[i*3]=0.18;arr[i*3+1]=0.9;arr[i*3+2]=0.77;}
else{arr[i*3]=0.12;arr[i*3+1]=0.35;arr[i*3+2]=0.5;}
}
st.geo.attributes.color.needsUpdate=true;
},
update:function(st,dt,t){
st.vortex.rotation.y+=0.012;st.vortex.rotation.z+=0.006;
st.dots.forEach(function(m,i){m.position.y=2.6-i*0.58+Math.sin(t*2+i)*0.14;m.position.x=-8+Math.sin(t*1.2+i)*0.3;});
if(st.flash>0){st.flash-=dt;if(st.flash<=0)this.apply(st,false,false);}
},
act:function(st){
var chars=st.text.split(''),idx=Math.floor(Math.random()*chars.length);
chars[idx]=chars[idx]==='a'?'b':'a';st.text=chars.join('');
st.oldBits=st.bits;st.bits=bitsOf(st.text);st.changed=0;
for(var i=0;i<256;i++)if(st.bits[i]!==st.oldBits[i])st.changed++;
st.flash=1.1;this.apply(st,true,false);
return '<b>雪崩效应</b> · 输入改为 “'+st.text+'”，仅改动 1 个字符，256 位输出中有 <b>'+st.changed+'</b> 位发生变化。红色光点随后稳定为新哈希。';
},
info:'<b>哈希雪崩</b> · 左侧字符被吸入旋涡，右侧 256 个光点代表输出。点按钮改一个字符，观察输出大面积翻转。'
};
modules.merkle={
title:'Merkle 汇聚',subtitle:'交易光点两两合并，最终收敛为一个 Merkle 根。',action:'清除高亮',
build:function(scene,clickable){
var nodes=[[]],Y=[-3.4,-1.2,1,3.2],tx=[];
for(var i=0;i<8;i++){
var m=new THREE.Mesh(new THREE.SphereGeometry(0.2,12,12),new THREE.MeshBasicMaterial({color:BLUE}));
m.position.set((i-3.5)*1.7,Y[0],0);m.userData={tx:i};scene.add(m);tx.push(m);clickable.push(m);nodes[0].push(m);
}
for(var lv=1;lv<=3;lv++){
var prev=nodes[lv-1],row=[];
for(var j=0;j<prev.length/2;j++){
var p=new THREE.Mesh(new THREE.SphereGeometry(0.18,12,12),new THREE.MeshBasicMaterial({color:TEAL,transparent:true,opacity:0.5}));
p.position.set((prev[j].position.x+prev[j+1].position.x)/2,Y[lv],0);scene.add(p);row.push(p);
for(var q=0;q<2;q++)scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([prev[j+q].position.clone(),p.position.clone()]),new THREE.LineBasicMaterial({color:DIM,transparent:true,opacity:0.6})));
}
nodes.push(row);
}
var root=nodes[3][0];root.material.color.setHex(AMBER);root.material.opacity=1;
var halo=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.02,8,60),new THREE.MeshBasicMaterial({color:AMBER,transparent:true,opacity:0.7}));halo.position.copy(root.position);scene.add(halo);
return {nodes:nodes,root:root,halo:halo};
},
update:function(st,dt,t){st.halo.rotation.z+=0.01;},
mark:function(st,idx){
for(var l=0;l<st.nodes.length;l++)st.nodes[l].forEach(function(n){n.material.color.setHex(l===3?AMBER:(l===0?BLUE:TEAL));n.material.opacity=l===0||l===3?1:0.5;});
var cur=idx;
for(var lv=0;lv<3;lv++){var parent=Math.floor(cur/2);st.nodes[lv][cur].material.color.setHex(AMBER);st.nodes[lv][cur].material.opacity=1;st.nodes[lv+1][parent].material.color.setHex(AMBER);st.nodes[lv+1][parent].material.opacity=1;cur=parent;}
return '<b>证明路径</b> · 交易 #'+(idx+1)+' 只需沿高亮路径向上，经过 3 个兄弟哈希即可验证属于这棵树，不必下载全部交易。';
},
pick:function(st,obj){if(obj.userData.tx!==undefined)return this.mark(st,obj.userData.tx);return null;},
act:function(st){return this.mark(st,0);},
info:'<b>Merkle 汇聚</b> · 底部 8 笔交易两两配对逐层合并为一个 Merkle 根。点击任意交易，看它的证明路径如何向上。'
};
modules.consensus={
title:'共识收敛',subtitle:'节点交换消息，多数节点接受后账本达成一致。',action:'切换 PoW / PoS',
build:function(scene,clickable){
var nodes=[],edges=[],N=14;
for(var i=0;i<N;i++){
var a=i/N*Math.PI*2,rad=5.2+(i%3)*0.7;
var m=new THREE.Mesh(new THREE.SphereGeometry(0.16+(i%4===0?0.16:0),12,12),new THREE.MeshBasicMaterial({color:i%4===0?AMBER:BLUE,transparent:true,opacity:0.9}));
m.position.set(Math.cos(a)*rad,Math.sin(a*1.7)*2.2,Math.sin(a)*rad);m.userData={node:i};scene.add(m);nodes.push(m);clickable.push(m);
}
for(var p=0;p<N;p++)for(var q=p+1;q<N;q++)if(nodes[p].position.distanceTo(nodes[q].position)<4.2){
var l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([nodes[p].position.clone(),nodes[q].position.clone()]),new THREE.LineBasicMaterial({color:TEAL,transparent:true,opacity:0.16}));scene.add(l);edges.push([nodes[p],nodes[q]]);
}
var pulses=[];
for(var k=0;k<12;k++){var dot=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,8),new THREE.MeshBasicMaterial({color:TEAL}));scene.add(dot);pulses.push({mesh:dot,edge:Math.floor(Math.random()*edges.length),p:Math.random()});}
return {nodes:nodes,edges:edges,pulses:pulses,leader:0,pow:true,cycle:0};
},
update:function(st,dt,t){
st.cycle+=dt;
st.pulses.forEach(function(o){o.p+=dt*0.35;if(o.p>1){o.p=0;o.edge=Math.floor(Math.random()*st.edges.length);}var e=st.edges[o.edge];o.mesh.position.lerpVectors(e[0].position,e[1].position,o.p);});
if(st.cycle>3.2){st.cycle=0;st.leader=(st.leader+1)%st.nodes.length;var L=st.nodes[st.leader];st.nodes.forEach(function(n){n.material.color.setHex(n===L?AMBER:(st.pow?BLUE:TEAL));});}
},
act:function(st){
st.pow=!st.pow;
return '<b>共识收敛</b> · 已切换到 <b>'+(st.pow?'PoW':'PoS')+'</b>。'+(st.pow?'比拼算力，胜率与算力成正比。':'按质押权重出块，作恶会被罚没质押。');
},
info:'<b>共识收敛</b> · 光点是节点，流动粒子是消息。金色节点把结果广播给全网，其余节点校验后接受。点按钮切换 PoW / PoS。'
};
modules.chain={
title:'哈希链余辉',subtitle:'每个摘要带着前一个摘要的余辉，改动一处后续全部断裂。',action:'恢复原链',
build:function(scene,clickable){
var nodes=[],links=[],N=7;
for(var i=0;i<N;i++){
var m=new THREE.Mesh(new THREE.SphereGeometry(0.28,16,16),new THREE.MeshBasicMaterial({color:BLUE,transparent:true,opacity:0.95}));
m.position.set((i-(N-1)/2)*1.9,Math.sin(i*0.7)*0.5,Math.cos(i*0.7)*0.35);m.userData={idx:i};scene.add(m);nodes.push(m);clickable.push(m);
var glow=new THREE.Mesh(new THREE.SphereGeometry(0.44,16,16),new THREE.MeshBasicMaterial({color:TEAL,wireframe:true,transparent:true,opacity:0.3}));m.add(glow);
}
for(var k=0;k<N-1;k++){var l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([nodes[k].position.clone(),nodes[k+1].position.clone()]),new THREE.LineBasicMaterial({color:TEAL,transparent:true,opacity:0.7}));scene.add(l);links.push(l);}
return {nodes:nodes,links:links,bad:-1};
},
update:function(st,dt,t){st.nodes.forEach(function(n,i){n.position.y=Math.sin(i*0.7)*0.5+Math.sin(t*1.5+i)*0.1;});},
pick:function(st,obj){
if(st.bad>=0)return null;
var idx=obj.userData.idx;st.bad=idx;
st.nodes.forEach(function(n,j){n.material.color.setHex(j>=idx?RED:BLUE);n.children[0].material.color.setHex(j>=idx?RED:TEAL);});
st.links.forEach(function(l,j){l.material.color.setHex(j>=idx-1?RED:TEAL);l.material.opacity=j>=idx-1?0.9:0.7;});
return '<b>链式防篡改</b> · 第 '+(idx+1)+' 个摘要被改写后，它记录的“前一哈希”不再匹配，后面所有摘要的余辉同时断裂。';
},
act:function(st){
st.bad=-1;st.nodes.forEach(function(n){n.material.color.setHex(BLUE);n.children[0].material.color.setHex(TEAL);});
st.links.forEach(function(l){l.material.color.setHex(TEAL);l.material.opacity=0.7;});
return '<b>哈希链余辉</b> · 已恢复原链。点击任意光点，观察从它开始的连锁断裂。';
},
info:'<b>哈希链余辉</b> · 点击任意光点篡改它，看后续摘要如何连锁失效。'
};
modules.amm={
title:'AMM 曲面',subtitle:'恒定乘积曲线上的每一次交易，都会推动价格滑点。',action:'加大输入量',
build:function(scene,clickable){
var k=60,pts=[],curve=[];
for(var i=0;i<=90;i++){var x=1+i*0.13,y=k/x;pts.push(new THREE.Vector3(x-7,y-5,0));curve.push([x,y]);}
var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:TEAL,transparent:true,opacity:0.9}));scene.add(line);
var grid=[];
for(var g=1;g<=12;g++){grid.push(new THREE.Vector3(g-7,-5,0),new THREE.Vector3(g-7,5,0));}
for(var h=1;h<=10;h++){grid.push(new THREE.Vector3(-7,h-5,0),new THREE.Vector3(6,h-5,0));}
scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(grid),new THREE.LineBasicMaterial({color:DIM,transparent:true,opacity:0.5})));
var marker=new THREE.Mesh(new THREE.SphereGeometry(0.22,14,14),new THREE.MeshBasicMaterial({color:AMBER}));scene.add(marker);
var st={k:k,input:1,marker:marker,line:line};
this.place(st);return st;
},
place:function(st){
var y=st.k/st.input;st.marker.position.set(st.input-7,y-5,0);
},
update:function(st,dt,t){st.marker.scale.setScalar(1+Math.sin(t*3)*0.12);},
act:function(st){
st.input=st.input>=10?1:st.input+1;
this.place(st);
var y=st.k/st.input,price=y/st.input,next=(st.k/(st.input+1))/((st.input+1));
return '<b>滑点</b> · 输入量 '+st.input+'，按 x·y=k 得到输出 '+y.toFixed(2)+'。继续加大输入，单位输出从 '+price.toFixed(2)+' 降到 '+next.toFixed(2)+'，这就是滑点。';
},
info:'<b>AMM 曲面</b> · 曲线是 x·y=k。点按钮加大输入，光点沿曲线滑动，观察单位输出递减。'
};
modules.funding={
title:'资金费率',subtitle:'多空持仓失衡时，资金像能量一样在两侧转移。',action:'反转市场情绪',
build:function(scene,clickable){
var longs=[],shorts=[],flows=[];
for(var i=0;i<90;i++){
var a=new THREE.Mesh(new THREE.SphereGeometry(0.055,6,6),new THREE.MeshBasicMaterial({color:BLUE,transparent:true,opacity:0.8}));
a.position.set(-4+(Math.random()-0.5)*3,(Math.random()-0.5)*5,(Math.random()-0.5)*3);scene.add(a);longs.push(a);
var b=new THREE.Mesh(new THREE.SphereGeometry(0.055,6,6),new THREE.MeshBasicMaterial({color:AMBER,transparent:true,opacity:0.8}));
b.position.set(4+(Math.random()-0.5)*3,(Math.random()-0.5)*5,(Math.random()-0.5)*3);scene.add(b);shorts.push(b);
}
for(var k=0;k<26;k++){var d=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,8),new THREE.MeshBasicMaterial({color:TEAL}));scene.add(d);flows.push({mesh:d,p:Math.random(),dir:1});}
return {longs:longs,shorts:shorts,flows:flows,bull:true};
},
update:function(st,dt,t){
st.longs.forEach(function(m,i){m.position.y+=Math.sin(t*1.5+i)*0.002;});
st.shorts.forEach(function(m,i){m.position.y+=Math.sin(t*1.4+i)*0.002;});
st.flows.forEach(function(o,i){o.p+=dt*0.25;if(o.p>1){o.p=0;}o.mesh.position.x=o.dir===1?-5+o.p*10:5-o.p*10;o.mesh.position.y=Math.sin(o.p*8+i)*0.7;});
},
act:function(st){
st.bull=!st.bull;
var dir=st.bull?1:-1;st.flows.forEach(function(o){o.dir=dir;});
st.longs.forEach(function(m){m.material.color.setHex(st.bull?BLUE:DIM);});
st.shorts.forEach(function(m){m.material.color.setHex(st.bull?DIM:AMBER);});
return '<b>资金费率</b> · '+(st.bull?'多头拥挤：多头向空头支付资金费率，迫使双方回归平衡。':'空头拥挤：空头向多头支付资金费率。')+' 这是永续合约价格锚定现货的核心机制。';
},
info:'<b>资金费率</b> · 左侧蓝点代表多头，右侧金点代表空头，流动粒子是资金转移。点按钮反转市场情绪。'
};
global.Principles=modules;
var Engine=(function(){
var sceneEl,renderer,scene,camera,current,st,clickable=[],theta=0.55,phi=1.18,radius=17,playing=true,t=0,onPickCb=null,onCaption=null,onFrame=null,manualUntil=0,noWebGL=false;
function placeCamera(){if(!camera)return;camera.position.set(radius*Math.sin(phi)*Math.sin(theta),radius*Math.cos(phi),radius*Math.sin(phi)*Math.cos(theta));camera.lookAt(0,0,0);}
function showWebGLFallback(){
document.body.classList.add('no-webgl');
var d=document.createElement('div');d.className='webgl-fallback';
d.innerHTML='<div class="wf-card"><h2>3D 动画需要 WebGL</h2>'+
'<p>当前浏览器无法创建 WebGL 上下文，3D 动画暂时无法显示。你仍可正常使用下方的<b>课程地图、文字讲解和测验</b>。</p>'+
'<p class="wf-tip">想看动画：在 Chrome 地址栏打开 <code>chrome://settings/system</code>，开启「使用硬件加速模式」，重启浏览器；或换用 Edge / Safari。</p></div>';
sceneEl.appendChild(d);
}
function init(el){
sceneEl=el;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}
catch(e){noWebGL=true;}
if(noWebGL){showWebGLFallback();}
else{renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));sceneEl.appendChild(renderer.domElement);}
scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x050b14,0.028);
camera=new THREE.PerspectiveCamera(48,1,0.1,120);placeCamera();
if(noWebGL)return;
var canvas=renderer.domElement,down=null,moved=false,ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
canvas.addEventListener('pointerdown',function(e){down={x:e.clientX,y:e.clientY,theta:theta,phi:phi};moved=false;});
canvas.addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)+Math.abs(dy)>4){moved=true;manualUntil=performance.now()+5000;}theta=down.theta-dx*0.006;phi=Math.max(0.25,Math.min(2.7,down.phi-dy*0.006));placeCamera();});
canvas.addEventListener('pointerup',function(e){if(down&&!moved){var r=canvas.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;ray.setFromCamera(pointer,camera);var hit=ray.intersectObjects(clickable,true)[0];if(hit&&onPickCb){var o=hit.object;while(o&&o.userData&&Object.keys(o.userData).length===0)o=o.parent;onPickCb(o);}}down=null;});
canvas.addEventListener('wheel',function(e){e.preventDefault();radius=Math.max(8,Math.min(30,radius+e.deltaY*0.012));manualUntil=performance.now()+5000;placeCamera();},{passive:false});
window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(sceneEl);resize();
var last=performance.now();
function loop(){requestAnimationFrame(loop);var now=performance.now(),dt=Math.min(0.05,(now-last)/1000);last=now;if(playing){t+=dt;if(current&&current.update)current.update(st,dt,t);}if(current&&current.cinematic&&now>manualUntil)current.cinematic(camera,st,dt,t);if(onCaption)onCaption(current&&current.getCaption?current.getCaption(st):null);if(onFrame)onFrame();renderer.render(scene,camera);}
loop();
}
function resize(){var w=sceneEl.clientWidth,h=sceneEl.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function load(key,cb,capCb){
current=modules[key];clickable=[];onCaption=capCb||null;manualUntil=0;
while(scene.children.length)scene.remove(scene.children[0]);
addStars(scene);
st=current.build(scene,clickable);
onPickCb=function(obj){var msg=current.pick?current.pick(st,obj):null;if(msg&&cb)cb(msg);};
return st;
}
function act(){return current&&current.act?current.act(st):null;}
function alt(){return current&&current.alt?current.alt(st):null;}
function seek(v){if(st)st.clock=v;}
function stepTo(i){
if(!st)return;
if(st._boost){st._boost.clock=i*6;return;}
var total=5;
if(current&&current.getCaption){var c=current.getCaption(st);if(c&&c.total)total=c.total;}
if(i>=total)i=0;
st.clock=i*7.6;
if('phase' in st)st.phase=Math.min(total-1,i);
}
function setPlaying(v){playing=v;}
function resetView(){theta=0.55;phi=1.18;radius=17;manualUntil=0;placeCamera();}
function project(p){var v=new THREE.Vector3(p[0],p[1],p[2]);v.project(camera);return {x:(v.x+1)/2*sceneEl.clientWidth,y:(1-v.y)/2*sceneEl.clientHeight,visible:v.z<1};}
function setFrameCallback(fn){onFrame=fn;}
return {init:init,load:load,act:act,alt:alt,seek:seek,stepTo:stepTo,setPlaying:setPlaying,resetView:resetView,project:project,setFrameCallback:setFrameCallback};
})();
global.Engine=Engine;
})(window);
