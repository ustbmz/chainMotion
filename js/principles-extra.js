(function(global){
'use strict';
var P=global.Principles;
var BLUE=0x4fd1ff,TEAL=0x2ee6c5,AMBER=0xffb84d,RED=0xff5670,DIM=0x17384a,DARK=0x0d2a3c;
function S(scene,x,y,z,r,c,o){var m=new THREE.Mesh(new THREE.SphereGeometry(r,10,10),new THREE.MeshBasicMaterial({color:c,transparent:o!==undefined,opacity:o===undefined?1:o}));m.position.set(x,y,z);scene.add(m);return m;}
function L(scene,a,b,c,o){var l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a.clone(),b.clone()]),new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o===undefined?0.6:o}));scene.add(l);return l;}
function R(scene,r,c,o){var m=new THREE.Mesh(new THREE.TorusGeometry(r,0.022,8,72),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o===undefined?0.6:o}));scene.add(m);return m;}
function cloud(scene,n,c,ctr,sp,r,o){var a=[];for(var i=0;i<n;i++)a.push(S(scene,ctr.x+(Math.random()-0.5)*sp.x,ctr.y+(Math.random()-0.5)*sp.y,ctr.z+(Math.random()-0.5)*sp.z,r,c,o));return a;}
function wire(scene,geo,c,o){var m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c,wireframe:true,transparent:true,opacity:o===undefined?0.35:o}));scene.add(m);return m;}

P.funnel={title:'单向漏斗',subtitle:'粒子只能坠入，无法从哈希里反推出原文。',action:'尝试反推',info:'<b>单向性</b> · 粒子坠入漏斗后被压成摘要，点击按钮试图反推，会看到粒子撞上漏斗壁后弹回。',
build:function(scene){var cone=wire(scene,new THREE.ConeGeometry(2.6,4.6,20,1,true),BLUE,0.3);cone.position.set(-1.5,0,0);var parts=cloud(scene,44,TEAL,{x:-1.5,y:4,z:0},{x:3.4,y:2,z:2.2},0.09,0.85);return {cone:cone,parts:parts,reverse:0};},
update:function(s,dt,t){s.cone.rotation.y+=0.006;s.parts.forEach(function(m){if(s.reverse>0){m.position.y+=dt*3;if(m.position.y>5){m.position.y=0.5;m.position.x=-1.5+(Math.random()-0.5)*3;}}else{m.position.y-=dt*(0.8+Math.random()*0.4);if(m.position.y<-2.3){m.position.y=4.6;m.position.x=-1.5+(Math.random()-0.5)*3;}}});},
act:function(s){s.reverse=s.reverse>0?0:1.4;return '<b>单向性</b> · '+(s.reverse?'反推失败：哈希把信息压缩并打散，无法从输出还原输入。':'粒子重新坠入漏斗，演示正向哈希计算。');}};

P.signature={title:'数字签名',subtitle:'私钥盖出光纹印章，公钥校验交易是否被改动。',action:'篡改交易',info:'<b>数字签名</b> · 左侧消息经私钥印章生成光纹，右侧公钥光罩负责校验。点按钮篡改消息，看校验如何失败。',
build:function(scene,clickable){var msg=cloud(scene,24,BLUE,{x:-6,y:0,z:0},{x:1.4,y:3.2,z:2},0.09,0.9);var seal=R(scene,1.5,AMBER,0.8);var verify=R(scene,1.6,TEAL,0.7);seal.position.set(-1.5,0,0);verify.position.set(4.4,0,0);clickable.push(seal);return {msg:msg,seal:seal,verify:verify,bad:false,cool:0};},
update:function(s,dt,t){s.seal.rotation.z+=0.01;s.verify.rotation.z-=0.008;if(s.cool>0)s.cool-=dt;},
pick:function(s){s.bad=!s.bad;var c=s.bad?RED:BLUE;s.msg.forEach(function(m){m.material.color.setHex(c);});s.verify.material.color.setHex(s.bad?RED:TEAL);return s.bad?'<b>校验失败</b> · 消息被改动，光纹印章与公钥光罩不再匹配。':'<b>校验通过</b> · 签名与消息一致。';},
act:function(s){return this.pick(s);}};

P.channel={title:'加密信道',subtitle:'公钥上锁、私钥解锁，两条光路传同一份信息。',action:'切换钥匙',info:'<b>非对称加密</b> · 公钥负责上锁，私钥负责解锁。点按钮切换两把钥匙，观察锁的开关。',
build:function(scene){var k1=new THREE.TorusGeometry(0.8,0.14,8,40);var keyA=new THREE.Mesh(k1,new THREE.MeshBasicMaterial({color:BLUE}));keyA.position.set(-5,0,0);var keyB=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.14,8,40),new THREE.MeshBasicMaterial({color:AMBER}));keyB.position.set(5,0,0);scene.add(keyA,keyB);var lock=wire(scene,new THREE.BoxGeometry(2.2,2.2,2.2),TEAL,0.5);return {a:keyA,b:keyB,lock:lock,open:false};},
update:function(s,dt,t){s.a.rotation.y+=0.01;s.b.rotation.y-=0.01;s.lock.rotation.y+=0.004;},
act:function(s){s.open=!s.open;s.lock.material.color.setHex(s.open?AMBER:TEAL);s.lock.scale.setScalar(s.open?1.25:1);return '<b>加密信道</b> · '+(s.open?'私钥开锁：密文还原为明文。':'公钥上锁：信息变成只有私钥能解开的密文。');}};

P.mempool={title:'交易池',subtitle:'交易光点汇入内存池，等待被打包进区块。',action:'提高 TPS',info:'<b>交易池</b> · 光点从四面八方汇入中央容器。点按钮提高每秒交易数，看池子如何积压。',
build:function(scene){var pool=wire(scene,new THREE.CylinderGeometry(2.4,2.4,2.4,24,1,true),BLUE,0.3);var parts=cloud(scene,60,TEAL,{x:0,y:0,z:0},{x:12,y:8,z:8},0.07,0.8);return {pool:pool,parts:parts,tps:1,count:60};},
update:function(s,dt,t){s.pool.rotation.y+=0.005;s.parts.forEach(function(m,i){var d=m.position.length();if(d>2.2){m.position.multiplyScalar(1-dt*0.25*s.tps);if(m.position.length()<2.1)m.position.set((Math.random()-0.5)*12,(Math.random()-0.5)*8,(Math.random()-0.5)*8);}else{m.position.y+=Math.sin(t*2+i)*0.003;}});},
act:function(s){s.tps=s.tps===1?3:1;return '<b>交易池</b> · TPS 提升到 '+s.tps+' 倍，'+(s.tps>1?'光点涌入过快，池子开始积压，手续费会上涨。':'流入恢复正常，池子逐步消化。');}};

P.nonce={title:'Nonce 搜索',subtitle:'光束扫过 nonce 网格，直到命中满足难度的目标。',action:'提高难度',info:'<b>Nonce 搜索</b> · 每条竖线是一次尝试，命中的光点才符合难度目标。点按钮提高难度，看命中变得更稀疏。',
build:function(scene){var grid=[],cols=12,rows=8;for(var x=0;x<cols;x++)for(var y=0;y<rows;y++)grid.push(S(scene,(x-5.5)*0.9,(y-3.5)*0.7,0,0.07,DIM,0.8));var beam=L(scene,new THREE.Vector3(-6,-3,0.5),new THREE.Vector3(-6,3,0.5),AMBER,0.9);var target=S(scene,0,0,0.2,0.2,TEAL);return {grid:grid,beam:beam,target:target,x:-6,hard:1,cool:0};},
update:function(s,dt){s.x+=dt*4*s.hard;if(s.x>6)s.x=-6;s.beam.position.x=s.x;var tx=s.target.position.x,ty=s.target.position.y;if(Math.abs(s.x-tx)<0.4&&s.cool<=0){s.target.material.color.setHex(AMBER);s.cool=0.6;}if(s.cool>0){s.cool-=dt;if(s.cool<=0)s.target.material.color.setHex(TEAL);}},
act:function(s){s.hard=s.hard===1?0.35:1;s.target.position.set((Math.random()-0.5)*9,(Math.random()-0.5)*4,0.2);return '<b>难度调整</b> · '+(s.hard<1?'难度提高：目标哈希更稀疏，平均需要更多次尝试。':'难度恢复：命中概率回到原水平。');}};

P.doublespend={title:'双花拦截',subtitle:'同一枚光币试图走两条路，只有一条会被确认。',action:'切换确认分支',info:'<b>双花问题</b> · 一枚光币复制成两份向两个方向流动。点按钮决定哪条分支被网络确认。',
build:function(scene){var coin=S(scene,0,0,0,0.4,AMBER);var a=S(scene,-5,1,0,0.3,BLUE),b=S(scene,5,-1,0,0.3,TEAL);L(scene,coin.position,a.position,BLUE,0.6);L(scene,coin.position,b.position,TEAL,0.6);var p1=S(scene,-3,0.6,0,0.09,BLUE),p2=S(scene,3,-0.6,0,0.09,TEAL);return {coin:coin,a:a,b:b,p1:p1,p2:p2,winner:0};},
update:function(s,dt,t){s.p1.position.x=-3+Math.sin(t*2)*2;s.p2.position.x=3-Math.sin(t*2)*2;},
act:function(s){s.winner=s.winner?0:1;s.a.material.color.setHex(s.winner?DIM:BLUE);s.p1.material.color.setHex(s.winner?DIM:BLUE);s.b.material.color.setHex(s.winner?TEAL:DIM);s.p2.material.color.setHex(s.winner?TEAL:DIM);return '<b>双花拦截</b> · 网络确认'+(s.winner?'右侧':'左侧')+'分支，另一条因冲突被丢弃，同一笔资金不能花两次。';}};

P.timestamp={title:'时间戳排序',subtitle:'散乱的光点按时间戳排成确定顺序。',action:'施加时间戳',info:'<b>时间戳</b> · 光点原本散乱，点按钮按高度（时间）排序，形成确定顺序。',
build:function(scene){var pts=[];for(var i=0;i<14;i++)pts.push(S(scene,-6+i*0.92,(Math.random()-0.5)*6,0,0.16,BLUE));return {pts:pts,sorted:false};},
update:function(s,dt,t){s.pts.forEach(function(m,i){if(!s.sorted)m.position.y+=Math.sin(t*1.5+i)*0.004;});},
act:function(s){s.sorted=!s.sorted;if(s.sorted){var ys=s.pts.map(function(m){return m.position.y;}).sort(function(a,b){return a-b;});s.pts.forEach(function(m,i){m.position.y=ys[i];m.material.color.setHex(TEAL);});}else{s.pts.forEach(function(m){m.material.color.setHex(BLUE);});}return s.sorted?'<b>时间戳</b> · 光点已按时间排序，顺序一旦写入区块就不可随意更改。':'<b>时间戳</b> · 顺序被打散，再次点击重新排序。';}};

P.pow={title:'PoW 算力竞赛',subtitle:'多路算力光束同时搜索，先命中者获得记账权。',action:'提升一路算力',info:'<b>PoW 竞赛</b> · 四条扫描光束代表四个矿工。点按钮提升其中一路算力，看它更容易抢先命中。',
build:function(scene){var beams=[],target=R(scene,0.7,AMBER,0.9);target.position.set(5,0,0);for(var i=0;i<4;i++){var l=L(scene,new THREE.Vector3(-6,(i-1.5)*1.4,0),new THREE.Vector3(-5.6,(i-1.5)*1.4,0),[BLUE,TEAL,AMBER,RED][i],0.9);beams.push({line:l,y:(i-1.5)*1.4,x:-6,speed:1+i*0.15,color:[BLUE,TEAL,AMBER,RED][i]});}return {beams:beams,target:target,boost:0};},
update:function(s,dt){s.target.rotation.z+=0.02;s.beams.forEach(function(b){b.x+=dt*5*b.speed*(b.boost?1.8:1);if(b.x>5.5)b.x=-6;b.line.position.x=b.x;if(Math.abs(b.x-5)<0.25&&Math.abs(b.y)<0.7)b.line.material.color.setHex(AMBER);else b.line.material.color.setHex(b.color);});},
act:function(s){s.boost=s.boost?0:1;s.beams[0].speed=s.boost?2.2:1;return '<b>算力竞赛</b> · '+(s.boost?'蓝色矿工算力提升，胜率与算力占比成正比。':'算力恢复均衡，胜率重新平均。');}};

P.pos={title:'PoS 质押权重',subtitle:'质押光环越大，被选中出块的概率越高。',action:'增加质押',info:'<b>PoS 权重</b> · 节点外的光环大小代表质押量。点按钮增加一个节点的质押，看它更频繁地被选中。',
build:function(scene){var nodes=[];for(var i=0;i<8;i++){var a=i/8*Math.PI*2,rad=4.6;var m=S(scene,Math.cos(a)*rad,Math.sin(a*1.4)*1.8,Math.sin(a)*rad,0.24,i===0?AMBER:BLUE);var ring=R(scene,0.5+i%3*0.12,TEAL,0.6);ring.position.copy(m.position);scene.add(ring);nodes.push({m:m,ring:ring,stake:1});}return {nodes:nodes,step:0,sel:0};},
update:function(s,dt,t){s.step+=dt;s.nodes.forEach(function(n){n.ring.rotation.z+=0.008;});if(s.step>1.6){s.step=0;s.sel=(s.sel+1)%s.nodes.length;s.nodes.forEach(function(n,i){n.m.material.color.setHex(i===s.sel?AMBER:(i===0?AMBER:BLUE));});}},
act:function(s){var n=s.nodes[0];n.stake=n.stake===1?4:1;n.ring.scale.setScalar(n.stake===4?2.2:1);return '<b>PoS 权重</b> · 金色节点质押提升到 '+n.stake+' 倍，被选中概率随之上升；作恶则会被罚没质押。';}};

P.fork={title:'分叉与最长链',subtitle:'链出现分叉，节点最终收敛到最长的那条。',action:'让短链追上',info:'<b>最长链原则</b> · 从共同根部分出两条链。点按钮让短链继续延长，观察节点何时切换。',
build:function(scene){var root=S(scene,-5,0,0,0.3,AMBER);var a=[],b=[];for(var i=0;i<5;i++)a.push(S(scene,-3+i*1.9,1.2,0,0.22,BLUE));for(var j=0;j<3;j++)b.push(S(scene,-3+j*1.9,-1.2,0,0.22,TEAL));var links=[];for(var k=0;k<4;k++)links.push(L(scene,a[k].position,a[k+1].position,BLUE,0.6));for(var q=0;q<2;q++)links.push(L(scene,b[q].position,b[q+1].position,TEAL,0.6));return {root:root,a:a,b:b,links:links,extended:false,scene:scene};},
update:function(s,dt,t){s.a.forEach(function(n,i){n.position.y=1.2+Math.sin(t*2+i)*0.05;});},
act:function(s){if(s.extended)return '<b>最长链</b> · 短链已经追上。';s.extended=true;for(var i=3;i<5;i++){var n=S(s.scene,-3+i*1.9,-1.2,0,0.22,TEAL);s.b.push(n);if(i>3)L(s.scene,s.b[i-1].position,n.position,TEAL,0.6);}s.a.forEach(function(n){n.material.color.setHex(DIM);});return '<b>最长链原则</b> · 下方链延长到 5 个区块后更“重”，节点会切换并丢弃上方短链。';}};

P.attack51={title:'51% 攻击',subtitle:'红色算力潮水冲垮原有链并重组账本。',action:'提升算力至 51%',info:'<b>51% 攻击</b> · 蓝色是原链，红色潮水代表攻击者算力。点按钮让攻击成立。',
build:function(scene){var chain=[];for(var i=0;i<7;i++)chain.push(S(scene,-5+i*1.6,0,0,0.26,BLUE));var wave=cloud(scene,70,RED,{x:-9,y:0,z:0},{x:2,y:5,z:4},0.07,0.8);return {chain:chain,wave:wave,on:false};},
update:function(s,dt,t){s.wave.forEach(function(m){if(s.on)m.position.x+=dt*(1.2+Math.random());if(m.position.x>6)m.position.x=-9+(Math.random()-0.5)*2;});},
act:function(s){s.on=!s.on;if(s.on){s.chain.forEach(function(n){n.material.color.setHex(RED);});}else{s.chain.forEach(function(n){n.material.color.setHex(BLUE);});}return '<b>51% 攻击</b> · '+(s.on?'攻击者掌握超过半数算力，可以重组链、逆转自己已花费的交易。':'算力回落，原链恢复稳定。');}};

P.finality={title:'最终性',subtitle:'确认层数增加，区块从“可能”变成“确定”。',action:'等待更多确认',info:'<b>最终性</b> · 每个区块下方的光环是确认层。点按钮增加确认，看区块逐层锁定。',
build:function(scene){var blocks=[],rings=[];for(var i=0;i<6;i++){var b=S(scene,-5+i*2,0,0,0.26,AMBER);blocks.push(b);for(var k=0;k<3;k++){var r=R(scene,0.42+k*0.12,DIM,0.35);r.position.set(b.position.x,-0.7-k*0.35,0);rings.push(r);}}return {blocks:blocks,rings:rings,level:0};},
update:function(s,dt,t){s.blocks.forEach(function(b,i){b.position.y=Math.sin(t*1.6+i)*0.08;});},
act:function(s){s.level=(s.level+1)%4;s.rings.forEach(function(r,idx){var layer=idx%3;r.material.color.setHex(layer<s.level?TEAL:DIM);});return '<b>最终性</b> · 已获得 '+s.level+' 层确认。'+(s.level>=3?'深度足够，区块几乎不可能被逆转。':'继续等待确认以降低重组概率。');}};

P.p2p={title:'P2P 广播',subtitle:'一条消息从节点出发，像涟漪一样扩散到全网。',action:'新增节点',info:'<b>P2P 广播</b> · 中心节点发出消息，涟漪向外扩散。点按钮增加节点，观察传播路径变密。',
build:function(scene){var center=S(scene,0,0,0,0.38,AMBER);var nodes=[];for(var i=0;i<8;i++){var a=i/8*Math.PI*2;nodes.push(S(scene,Math.cos(a)*5.2,Math.sin(a*1.3)*2,Math.sin(a)*5.2,0.2,BLUE));}var ripple=R(scene,1,TEAL,0.7);return {center:center,nodes:nodes,ripple:ripple,r:1,scene:scene};},
update:function(s,dt){s.r+=dt*3;if(s.r>8)s.r=1;s.ripple.scale.setScalar(s.r);s.ripple.material.opacity=Math.max(0,0.7-s.r*0.08);},
act:function(s){for(var i=0;i<4;i++){var a=Math.random()*Math.PI*2;s.nodes.push(S(s.scene,Math.cos(a)*7,(Math.random()-0.5)*4,Math.sin(a)*7,0.2,TEAL));}return '<b>P2P 广播</b> · 节点增加到 '+s.nodes.length+' 个，消息通过 gossip 一跳一跳传遍全网，无需中心服务器。';}};

P.txlife={title:'交易生命周期',subtitle:'一枚光点穿过钱包、内存池、验证、区块与确认。',action:'加速确认',info:'<b>交易生命周期</b> · 光点沿轨道穿过五个阶段。点按钮加速，看确认更快完成。',
build:function(scene){var curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-7,0,0),new THREE.Vector3(-3.5,2,0),new THREE.Vector3(0,-1,0),new THREE.Vector3(3.5,2,0),new THREE.Vector3(7,0,0)]);var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)),new THREE.LineBasicMaterial({color:DIM,transparent:true,opacity:0.8}));scene.add(line);var stages=[];['钱包','内存池','验证','区块','确认'].forEach(function(n,i){var r=R(scene,0.55,TEAL,0.7);r.position.copy(curve.getPoint(i/4));stages.push(r);});var dot=S(scene,-7,0,0,0.2,AMBER);return {curve:curve,dot:dot,stages:stages,p:0,speed:1};},
update:function(s,dt){s.p+=dt*0.12*s.speed;if(s.p>1)s.p=0;s.dot.position.copy(s.curve.getPoint(s.p));},
act:function(s){s.speed=s.speed===1?3:1;return '<b>交易生命周期</b> · '+(s.speed>1?'确认加速：交易更快从钱包走到最终确认。':'速度恢复常态。');}};

P.gas={title:'Gas 市场',subtitle:'拥堵通道里，出价高的光点优先通过。',action:'提高 Gas 价格',info:'<b>Gas 市场</b> · 光点按出价排队通过通道。点按钮提高其中一批的出价，看它插队。',
build:function(scene){var parts=[];for(var i=0;i<14;i++){var m=S(scene,-6+(i%4)*0.4,(i-6.5)*0.55,0,0.11,i<5?AMBER:BLUE,0.9);parts.push({m:m,prio:i<5?2:1,x:m.position.x});}var wall=L(scene,new THREE.Vector3(0,-5,0),new THREE.Vector3(0,5,0),TEAL,0.6);return {parts:parts,wall:wall};},
update:function(s,dt){s.parts.forEach(function(p){p.x+=dt*p.prio*0.6;if(p.x>7)p.x=-6;p.m.position.x=p.x;});},
act:function(s){s.parts.forEach(function(p){p.prio=p.prio===1?2.6:1;p.m.material.color.setHex(p.prio>2?AMBER:BLUE);});return '<b>Gas 市场</b> · 提高出价的光点获得优先打包权，低出价交易在拥堵时会被延迟。';}};

P.propagate={title:'区块传播',subtitle:'新区块像光波一样沿网络逐跳扩散。',action:'降低带宽',info:'<b>区块传播</b> · 光波把新区块带给相邻节点。点按钮降低带宽，看传播变慢。',
build:function(scene){var nodes=[];for(var i=0;i<16;i++){var a=i/16*Math.PI*2,rad=3.5+(i%3)*1.5;nodes.push(S(scene,Math.cos(a)*rad,Math.sin(a*1.7)*2.4,Math.sin(a)*rad,0.18,BLUE));}var marker=S(scene,nodes[0].position.x,nodes[0].position.y,nodes[0].position.z,0.34,AMBER);return {nodes:nodes,marker:marker,idx:0,speed:1,step:0};},
update:function(s,dt){s.step+=dt*s.speed;if(s.step>0.8){s.step=0;s.idx=(s.idx+1)%s.nodes.length;var n=s.nodes[s.idx];s.marker.position.copy(n.position);s.marker.material.color.setHex(AMBER);}},
act:function(s){s.speed=s.speed===1?0.25:1;return '<b>区块传播</b> · '+(s.speed<1?'带宽降低：区块在网络中传播更慢，分叉概率上升。':'带宽恢复，传播加速。');}};

P.sync={title:'状态同步',subtitle:'新节点从老节点拉取数据，重建完整账本。',action:'切换新节点',info:'<b>状态同步</b> · 数据光点从老节点流向中央新节点。点按钮切换同步目标。',
build:function(scene){var peers=[];for(var i=0;i<6;i++){var a=i/6*Math.PI*2;peers.push(S(scene,Math.cos(a)*5.5,Math.sin(a*1.2)*2,Math.sin(a)*5.5,0.26,BLUE));}var target=S(scene,0,0,0,0.4,AMBER);var flows=[];for(var k=0;k<24;k++)flows.push({m:S(scene,(Math.random()-0.5)*8,(Math.random()-0.5)*6,(Math.random()-0.5)*8,0.07,TEAL),p:Math.random(),from:Math.floor(Math.random()*6)});return {peers:peers,target:target,flows:flows,tidx:0};},
update:function(s,dt){s.flows.forEach(function(o){o.p+=dt*0.5;if(o.p>1){o.p=0;o.from=Math.floor(Math.random()*s.peers.length);}var a=s.peers[o.from].position,b=s.target.position;o.m.position.lerpVectors(a,b,o.p);});},
act:function(s){s.tidx=(s.tidx+1)%s.peers.length;var n=s.peers[s.tidx];n.material.color.setHex(AMBER);return '<b>状态同步</b> · 新节点正向节点 '+s.tidx+' 拉取区块与状态，逐条校验后重建账本。';}};

P.statetable={title:'状态机',subtitle:'交易把世界状态的一组光点整体改写。',action:'发送一笔交易',info:'<b>世界状态</b> · 网格里的每个光点是一个状态位。点按钮模拟交易改写状态。',
build:function(scene){var cells=[];for(var y=0;y<6;y++)for(var x=0;x<8;x++)cells.push(S(scene,(x-3.5)*1.05,(y-2.5)*1.05,0,0.13,DIM,0.8));return {cells:cells};},
update:function(s,dt,t){s.cells.forEach(function(c,i){if(Math.sin(t+i)>0.99)c.material.color.setHex(TEAL);});},
act:function(s){s.cells.forEach(function(c){c.material.color.setHex(Math.random()>0.5?TEAL:DIM);});return '<b>状态机</b> · 一笔交易按规则改写若干状态位，所有节点执行后得到相同的世界状态。';}};

P.bytecode={title:'字节码执行',subtitle:'指令流在轨道上逐条展开，状态随之改变。',action:'单步执行',info:'<b>EVM 执行</b> · 光标沿指令轨道前进。点按钮单步执行一条指令。',
build:function(scene){var ops=[];for(var i=0;i<8;i++)ops.push(S(scene,-6+i*1.7,0,0,0.18,DIM));var line=L(scene,new THREE.Vector3(-7,0,0),new THREE.Vector3(7,0,0),TEAL,0.5);var cursor=S(scene,-6,0.7,0,0.24,AMBER);return {ops:ops,cursor:cursor,step:0};},
update:function(s,dt,t){s.cursor.position.y=0.7+Math.sin(t*3)*0.08;},
act:function(s){s.step=(s.step+1)%s.ops.length;s.cursor.position.x=s.ops[s.step].position.x;s.ops.forEach(function(o,i){o.material.color.setHex(i<=s.step?TEAL:DIM);});return '<b>字节码执行</b> · 已执行第 '+(s.step+1)+' 条指令，EVM 按顺序修改栈与存储。';}};

P.reentrancy={title:'重入攻击',subtitle:'光线回环反复提取资金，防护锁可以打断它。',action:'开启防护',info:'<b>重入攻击</b> · 回环光线代表递归调用。点按钮开启防护，看回环被切断。',
build:function(scene){var core=new THREE.Mesh(new THREE.TorusGeometry(1.6,0.08,8,70),new THREE.MeshBasicMaterial({color:AMBER}));scene.add(core);var curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(3,2,0),new THREE.Vector3(4,-2,0),new THREE.Vector3(0,0,0)]);var path=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(60)),new THREE.LineBasicMaterial({color:RED,transparent:true,opacity:0.8}));scene.add(path);var dot=S(scene,0,0,0,0.18,RED);var drain=cloud(scene,26,RED,{x:5,y:-2,z:0},{x:2,y:2,z:2},0.06,0.8);return {core:core,path:path,curve:curve,dot:dot,drain:drain,guard:false,p:0};},
update:function(s,dt){s.core.rotation.z+=0.012;if(!s.guard){s.p+=dt*0.4;if(s.p>1)s.p=0;s.dot.position.copy(s.curve.getPoint(s.p));}},
act:function(s){s.guard=!s.guard;s.path.material.color.setHex(s.guard?TEAL:RED);s.dot.material.color.setHex(s.guard?TEAL:RED);return '<b>重入攻击</b> · '+(s.guard?'防护生效：先更新余额再外部调用，回环被切断。':'防护关闭：合约在余额更新前被反复调用，资金被抽走。');}};

P.logs={title:'事件日志',subtitle:'合约执行后在链上留下可查的光痕。',action:'新增事件',info:'<b>事件日志</b> · 执行路径旁的光痕就是事件。点按钮新增一条事件。',
build:function(scene){var line=L(scene,new THREE.Vector3(-6,0,0),new THREE.Vector3(6,0,0),TEAL,0.5);var traces=[];for(var i=0;i<4;i++)traces.push(S(scene,-4+i*2.4,0.6,0,0.12,BLUE));return {line:line,traces:traces,scene:scene};},
update:function(s,dt,t){s.traces.forEach(function(d,i){d.position.y=0.6+Math.sin(t*2+i)*0.16;});},
act:function(s){var x=-4+(s.traces.length%5)*2.4;var d=S(s.scene,x,0.6,0,0.14,AMBER);s.traces.push(d);return '<b>事件日志</b> · 新增第 '+s.traces.length+' 条事件。日志写在交易回执里，前端可订阅但不参与共识。';}};

P.oracle={title:'预言机注入',subtitle:'外部价格信号经平滑后注入链上，抵御突变操纵。',action:'制造价格跳变',info:'<b>预言机</b> · 右侧粒子是外部价格，中央光点是平滑后的链上价。点按钮制造跳变。',
build:function(scene){var src=cloud(scene,26,AMBER,{x:6,y:0,z:0},{x:1,y:4,z:2},0.07,0.8);var line=L(scene,new THREE.Vector3(4,0,0),new THREE.Vector3(0,0,0),TEAL,0.6);var marker=S(scene,0,0,0,0.28,BLUE);return {src:src,line:line,marker:marker,spike:0,val:0};},
update:function(s,dt,t){s.src.forEach(function(m,i){m.position.y=Math.sin(t*1.6+i)*2+s.spike;});s.val+=(s.spike-s.val)*dt*2;s.marker.position.y=s.val*0.5;},
act:function(s){s.spike=s.spike>0?0:4;return '<b>预言机</b> · '+(s.spike?'外部价格瞬间跳变，但链上标记价经 TWAP 平滑后才缓慢移动，降低操纵风险。':'价格恢复，标记价回落。');}};

P.liquidity={title:'流动性池',subtitle:'两种资产按比例共存，交易改变池中储备。',action:'添加流动性',info:'<b>流动性池</b> · 蓝金两色粒子代表两种资产。点按钮按比例添加流动性。',
build:function(scene){var box=wire(scene,new THREE.BoxGeometry(8,4,4),BLUE,0.3);var a=cloud(scene,50,BLUE,{x:-2,y:0,z:0},{x:2.4,y:2.4,z:2.2},0.09,0.85);var b=cloud(scene,50,AMBER,{x:2,y:0,z:0},{x:2.4,y:2.4,z:2.2},0.09,0.85);return {box:box,a:a,b:b,scene:scene};},
update:function(s,dt,t){s.a.forEach(function(m,i){m.position.y+=Math.sin(t*1.4+i)*0.002;});s.b.forEach(function(m,i){m.position.y+=Math.sin(t*1.5+i)*0.002;});},
act:function(s){for(var i=0;i<10;i++){s.a.push(S(s.scene,-2+(Math.random()-0.5)*2.4,(Math.random()-0.5)*2.4,(Math.random()-0.5)*2.2,0.09,BLUE,0.85));s.b.push(S(s.scene,2+(Math.random()-0.5)*2.4,(Math.random()-0.5)*2.4,(Math.random()-0.5)*2.2,0.09,AMBER,0.85));}return '<b>流动性池</b> · 按当前比例同时注入两种资产（现有 '+s.a.length+' / '+s.b.length+' 粒子），池子变深，滑点下降。';}};

P.liquidation={title:'抵押清算',subtitle:'抵押光柱跌破清算线时，仓位被强制平掉。',action:'模拟价格下跌',info:'<b>抵押清算</b> · 光柱是抵押品价值，横线是清算阈值。点按钮让价格下跌。',
build:function(scene){var col=[];for(var i=0;i<8;i++)col.push(S(scene,0,-2.5+i*0.7,0,0.24,BLUE));var line=L(scene,new THREE.Vector3(-4,-0.5,0),new THREE.Vector3(4,-0.5,0),AMBER,0.8);var debt=S(scene,3,2,0,0.28,AMBER);return {col:col,line:line,debt:debt,down:false};},
update:function(s,dt,t){s.col.forEach(function(m,i){if(s.down)m.position.y-=dt*0.35*(i+1)/8;});},
act:function(s){s.down=!s.down;if(s.down)s.col.forEach(function(m){m.material.color.setHex(m.position.y<-0.5?RED:BLUE);});else s.col.forEach(function(m,i){m.position.y=-2.5+i*0.7;m.material.color.setHex(BLUE);});return '<b>抵押清算</b> · '+(s.down?'抵押品跌破清算线，部分仓位被强制卖出以偿还债务。':'价格恢复，抵押品回到安全区。');}};

P.leverage={title:'保证金杠杆',subtitle:'同一个价格波动，被杠杆放大成更大的盈亏。',action:'提高杠杆',info:'<b>杠杆</b> · 下方曲线是标的价格，上方光柱是仓位盈亏幅度。点按钮提高杠杆。',
build:function(scene){var pts=[];for(var i=0;i<60;i++){var x=-6+i*0.2;pts.push(new THREE.Vector3(x,Math.sin(i*0.2)*1.2-2,0));}var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:BLUE,transparent:true,opacity:0.8}));scene.add(line);var col=[];for(var k=0;k<6;k++)col.push(S(scene,0,-1+k*0.5,0,0.2,TEAL));return {col:col,lev:1,line:line};},
update:function(s,dt,t){s.col.forEach(function(m,i){m.position.y=-1+i*0.5*s.lev+Math.sin(t*2+i)*0.08*s.lev;});},
act:function(s){s.lev=s.lev===1?5:1;s.col.forEach(function(m){m.material.color.setHex(s.lev>1?AMBER:TEAL);});return '<b>杠杆</b> · 杠杆提升到 '+s.lev+' 倍，同样的价格波动被放大 '+s.lev+' 倍，收益与亏损同时放大。';}};

P.indexprice={title:'指数与标记价',subtitle:'多个价格源加权汇聚，单点异常难以操纵标记价。',action:'断开一个价格源',info:'<b>标记价格</b> · 四周光点是价格源，中央光点是加权标记价。点按钮断开一个源。',
build:function(scene){var src=[],lines=[];for(var i=0;i<4;i++){var a=i/4*Math.PI*2;var m=S(scene,Math.cos(a)*5,Math.sin(a)*3,Math.sin(a)*4,0.28,BLUE);src.push(m);lines.push(L(scene,m.position,new THREE.Vector3(0,0,0),TEAL,0.45));}var mark=S(scene,0,0,0,0.4,AMBER);return {src:src,lines:lines,mark:mark,off:false};},
update:function(s,dt,t){s.src.forEach(function(m,i){m.position.y=Math.sin(i/4*Math.PI*2)*3+Math.sin(t*1.5+i)*0.5;});var avg=0;s.src.forEach(function(m,i){if(!(s.off&&i===0))avg+=m.position.y;});s.mark.position.y=avg/(s.off?3:4);},
act:function(s){s.off=!s.off;s.src[0].material.color.setHex(s.off?RED:BLUE);s.lines[0].material.color.setHex(s.off?RED:TEAL);return '<b>标记价格</b> · '+(s.off?'一个价格源异常被剔除，加权标记价仅小幅偏移，避免操纵强平。':'所有价格源恢复正常。');}};

P.liquidationengine={title:'强平与保险基金',subtitle:'爆仓仓位被接走，缺口由保险基金与 ADL 吸收。',action:'加剧市场波动',info:'<b>强平引擎</b> · 光柱是仓位，金色球是保险基金。点按钮加剧波动，看连锁强平。',
build:function(scene){var pos=[];for(var i=0;i<7;i++)pos.push(S(scene,-5+i*1.7,0,0,0.24,BLUE));var fund=S(scene,0,-3.5,0,0.45,AMBER);var flows=[];for(var k=0;k<14;k++)flows.push({m:S(scene,(Math.random()-0.5)*10,(Math.random()-0.5)*6,(Math.random()-0.5)*6,0.07,TEAL),p:Math.random(),i:Math.floor(Math.random()*7)});return {pos:pos,fund:fund,flows:flows,chaos:false};},
update:function(s,dt){s.flows.forEach(function(o){o.p+=dt*0.6;if(o.p>1){o.p=0;o.i=Math.floor(Math.random()*s.pos.length);}o.m.position.lerpVectors(s.pos[o.i].position,s.fund.position,o.p);});if(s.chaos)s.pos.forEach(function(m,i){m.position.y=Math.sin(performance.now()*0.003+i)*1.4;});},
act:function(s){s.chaos=!s.chaos;if(s.chaos)s.pos.forEach(function(m){m.material.color.setHex(RED);});else{s.pos.forEach(function(m,i){m.position.y=0;m.material.color.setHex(BLUE);});}return '<b>强平引擎</b> · '+(s.chaos?'波动加剧：多个仓位触发强平，损失先由保险基金吸收，不足时启动 ADL 自动减仓。':'市场平稳，仓位恢复正常。');}};
})(window);
