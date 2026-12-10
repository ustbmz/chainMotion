/* 全关卡动画升级：28 关按「保证金杠杆」标准重做——实时运动 / 对比柱 / 粒子流 / 阈值反馈 / 平滑切换 */
(function(global){
'use strict';
var P=global.Principles;if(!P)return;
var BLUE=0x4fd1ff,TEAL=0x2ee6c5,AMBER=0xffb84d,RED=0xff5670,VIOLET=0xa98bff,DIM=0x17384a;
function tex(){var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
var GT=tex();
function label(text,color,scale){
var c=document.createElement('canvas');c.width=256;c.height=64;var x=c.getContext('2d');
function draw(s){x.clearRect(0,0,256,64);x.font='bold 30px ui-monospace,Menlo,monospace';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#'+color.toString(16).padStart(6,'0');x.fillText(s,128,32);}
draw(text);var t=new THREE.CanvasTexture(c),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
sp.scale.set(scale*2.4,scale*.6,1);sp.setText=function(s){draw(s);t.needsUpdate=true;};return sp;
}
function dot(scene,color,r,op){var s=new THREE.Sprite(new THREE.SpriteMaterial({map:GT,color:color,transparent:true,opacity:op===undefined?.9:op,blending:THREE.AdditiveBlending,depthWrite:false}));s.scale.setScalar(r);scene.add(s);return s;}
function bar(scene,w,d,color,op){var m=new THREE.Mesh(new THREE.BoxGeometry(w,1,d),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:op===undefined?.9:op}));scene.add(m);m.setH=function(h,base){m.scale.y=Math.max(.06,h);m.position.y=base+h/2;};return m;}
function ring(scene,r,color,op){var m=new THREE.Mesh(new THREE.TorusGeometry(r,.028,6,48),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:op===undefined?.6:op,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(m);return m;}
function path(scene,pts,color,op){var l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:color,transparent:true,opacity:op===undefined?.45:op,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(l);return l;}
function wave(t){return Math.sin(t*.9)*1.05+Math.sin(t*1.7)*.32;}
function tween(st,dt){if(Math.abs(st.f-st.target)>.01)st.f+=(st.target-st.f)*Math.min(1,dt*3.2);}
function baseLine(scene){var b=bar(scene,15,.1,DIM,.85);b.position.set(0,-2.5,0);return b;}

/* 模板 A：市场/风险型——价格光标 + 现货柱 vs 放大柱 + 粒子流 + 阈值线 */
function market(cfg){
return {build:function(scene){
var pts=[],N=80;for(var i=0;i<N;i++)pts.push(new THREE.Vector3(-7+i*14/(N-1),wave(i*.17)*.9-2,1.2));
var curve=new THREE.CatmullRomCurve3(pts),line=path(scene,curve.getPoints(100),BLUE,.95);
var marker=dot(scene,AMBER,.42),mr=ring(scene,.7,AMBER,.7);scene.add(mr);
baseLine(scene);
var a=bar(scene,1.2,1.2,BLUE,.85),b=bar(scene,1.9,1.9,RED,.95);a.position.set(-2.8,0,0);b.position.set(2.8,0,0);
var th=bar(scene,13,.05,AMBER,.75);th.position.set(0,2.35,0);scene.add(th);
var la=label(cfg.left,BLUE,1.0),lb=label(cfg.right,RED,1.0);la.position.set(-2.8,-3.05,0);lb.position.set(2.8,-3.05,0);scene.add(la,lb);
var big=label('×1',AMBER,1.8);big.position.set(2.8,3.1,0);scene.add(big);
var thl=label(cfg.thresholdText||'阈值',AMBER,.9);thl.position.set(5.6,2.7,0);scene.add(thl);
var flow=[],F=14;for(var k=0;k<F;k++)flow.push({m:dot(scene,AMBER,.26,.8),p:k/F});
return {curve:curve,line:line,marker:marker,mr:mr,a:a,b:b,th:th,la:la,lb:lb,big:big,flow:flow,f:1,target:1,cfg:cfg};
},
update:function(s,dt,t){
tween(s,dt);var p=(t*.09)%1,pos=s.curve.getPoint(p),v=wave(t*.9)*.9;
s.marker.position.copy(pos);s.mr.position.copy(pos);s.mr.rotation.z+=dt*1.2;
var ha=Math.abs(v)*.8,hb=Math.abs(v)*.8*s.f*.62;
s.a.setH(ha,-2.5);s.b.setH(hb,-2.5);
var c=v>=0?RED:GREEN;s.b.material.color.setHex(c);s.a.material.color.setHex(c);
s.big.setText('×'+s.f.toFixed(1));
var t1=new THREE.Vector3(-2.8,-2.5+ha,0),t2=new THREE.Vector3(2.8,-2.5+hb,0);
s.flow.forEach(function(o){o.p=(o.p+dt*(.3+s.f*.08))%1;var q=t1.clone().lerp(t2,o.p);q.y+=Math.sin(o.p*Math.PI)*.8;o.m.position.copy(q);o.m.material.opacity=.3+.6*Math.sin(o.p*Math.PI);});
var hit=s.f>3&&hb>4.6;s.th.material.color.setHex(hit?RED:AMBER);
},
act:function(s){var up=s.target===1;s.target=up?(s.cfg.high||5):1;return '<b>'+s.cfg.name+'</b> · '+(up?s.cfg.on:s.cfg.off);}};
}

/* 模板 B：链式/顺序型——节点队列 + 行进光点 + 篡改/确认模式 */
function chain(cfg){
return {build:function(scene){
baseLine(scene);var nodes=[],N=7;
for(var i=0;i<N;i++){
var n=dot(scene,BLUE,.55);n.position.set(-6+i*2,0,0);scene.add(n);
var r=ring(scene,.72,BLUE,.35);r.position.copy(n.position);r.rotation.x=Math.PI/2;scene.add(r);
nodes.push({n:n,r:r});
}
for(var k=0;k<N-1;k++)path(scene,[new THREE.Vector3(-6+k*2,0,0),new THREE.Vector3(-4+k*2,0,0)],TEAL,.35);
var pkt=dot(scene,AMBER,.42),status=label('进度 1 / 7',AMBER,1.1);status.position.set(0,2.4,0);scene.add(status);
var tag=label(cfg.badge,BLUE,1.0);tag.position.set(0,-3.1,0);scene.add(tag);
return {nodes:nodes,pkt:pkt,status:status,f:1,target:1,cfg:cfg};
},
update:function(s,dt,t){
tween(s,dt);var p=(t*.11)%1,x=-6+p*12,idx=Math.min(6,Math.floor((x+6)/2));
s.pkt.position.set(x,Math.sin(p*Math.PI*4)*.35,0);
s.nodes.forEach(function(o,i){
var on=i<=idx;o.n.scale.setScalar(on?.62:.4);
o.n.material.color.setHex(s.target>1&&i>=idx+1?RED:(on?TEAL:BLUE));
o.r.material.color.setHex(on?BLUE:DIM);
});
s.status.setText(s.cfg.status(idx+1,s.target>1));
},
act:function(s){var up=s.target===1;s.target=up?6:1;return '<b>'+s.cfg.name+'</b> · '+(up?s.cfg.on:s.cfg.off);}};
}

/* 模板 C：竞争型——多条扫描光束竞速 + 胜者高亮 */
function race(cfg){
return {build:function(scene){
baseLine(scene);var lanes=[],cols=[BLUE,TEAL,AMBER,VIOLET];
for(var i=0;i<4;i++){
var y=2.1-i*1.4;
path(scene,[new THREE.Vector3(-7,y,0),new THREE.Vector3(7,y,0)],cols[i],.22);
var head=dot(scene,cols[i],.5),tail=dot(scene,cols[i],.75,.35);head.position.set(-7,y,0);tail.position.set(-7,y,0);scene.add(head,tail);
lanes.push({head:head,tail:tail,y:y,speed:.13+i*.035});
}
var goal=ring(scene,1.1,AMBER,.8);goal.position.set(6.4,0,0);goal.rotation.y=Math.PI/2;scene.add(goal);
var status=label(cfg.badge,AMBER,1.1);status.position.set(0,3.5,0);scene.add(status);
return {lanes:lanes,goal:goal,status:status,f:1,target:1,winner:-1,cfg:cfg};
},
update:function(s,dt,t){
tween(s,dt);var best=-1,bx=-9;
s.lanes.forEach(function(o,i){
var sp=o.speed*(i===0?s.f:1);
var x=-7+((t*sp)%1)*14;
o.head.position.set(x,o.y,0);o.tail.position.set(Math.max(-7,x-.55),o.y,0);
if(x>bx){bx=x;best=i;}
});
s.winner=best;
s.goal.rotation.z+=dt*.8;
s.status.setText(s.cfg.status(best,s.f));
},
act:function(s){var up=s.target===1;s.target=up?4:1;return '<b>'+s.cfg.name+'</b> · '+(up?s.cfg.on:s.cfg.off);}};
}

/* 模板 D：队列/传播型——通道内粒子排队流动 + 压力调节 */
function queue(cfg){
return {build:function(scene){
baseLine(scene);
var box=new THREE.Mesh(new THREE.BoxGeometry(13,3.2,2.4),new THREE.MeshBasicMaterial({color:DIM,transparent:true,opacity:.28,wireframe:true}));box.position.set(0,0,0);scene.add(box);
var parts=[],N=26;for(var i=0;i<N;i++){var m=dot(scene,i%2?BLUE:AMBER,.32,.85);m.position.set(-6.2+(i%13)*1.05,Math.floor(i/13)*1.1-.55,0);scene.add(m);parts.push({m:m,p:(i%13)/13,lane:Math.floor(i/13)});}
var gate=bar(scene,.16,2.6,TEAL,.9);gate.position.set(5.8,0,0);scene.add(gate);
var status=label(cfg.badge,TEAL,1.1);status.position.set(0,2.7,0);scene.add(status);
return {parts:parts,gate:gate,status:status,f:1,target:1,cfg:cfg};
},
update:function(s,dt,t){
tween(s,dt);
s.parts.forEach(function(o,i){
o.p=(o.p+dt*.07*s.f)%1;
o.m.position.set(-6.2+o.p*12.4,o.lane*1.1-.55+Math.sin(t*2+i)*.05,0);
o.m.material.opacity=o.p>.82?.95:.45;
});
s.gate.material.color.setHex(s.f>1?AMBER:TEAL);
s.status.setText(s.cfg.status(s.f));
},
act:function(s){var up=s.target===1;s.target=up?3.5:1;return '<b>'+s.cfg.name+'</b> · '+(up?s.cfg.on:s.cfg.off);}};
}

/* 模板 E：变换/门控型——输入块 → 旋转门 → 输出阵列，拒绝时输出变红 */
function transform(cfg){
return {build:function(scene){
baseLine(scene);
var inputs=[],N=4;for(var i=0;i<N;i++){var b=bar(scene,1.5,1.5,BLUE,.8);b.position.set(-6.5,1.5-i*1.05,0);b.setH(.8,-2);inputs.push(b);}
var gate=ring(scene,2,AMBER,.85);gate.position.set(-1,0,0);scene.add(gate);
var gate2=ring(scene,1.4,TEAL,.6);gate2.position.set(-1,0,0);gate2.rotation.y=Math.PI/2;scene.add(gate2);
var outs=[],M=16;for(var k=0;k<M;k++){var q=bar(scene,.42,.42,TEAL,.85);q.position.set(4.6+(k%4)*.95,1.6-Math.floor(k/4)*.95,0);q.setH(.35,-2);outs.push(q);}
var flow=[],F=12;for(var j=0;j<F;j++)flow.push({m:dot(scene,AMBER,.3,.8),p:j/F});
var status=label(cfg.badge,AMBER,1.1);status.position.set(0,3.3,0);scene.add(status);
return {inputs:inputs,gate:gate,gate2:gate2,outs:outs,flow:flow,status:status,f:1,target:1,reject:false,cfg:cfg};
},
update:function(s,dt,t){
tween(s,dt);s.gate.rotation.z+=dt*.6;s.gate2.rotation.y+=dt*.8;
s.gate.scale.setScalar(1+Math.sin(t*2)*.05+(s.f>1?.12:0));
s.flow.forEach(function(o,i){
o.p=(o.p+dt*.14*s.f)%1;
var x=-5.6+o.p*10.4;o.m.position.set(x,Math.sin(o.p*8+i)*.55,0);
o.m.material.color.setHex(s.reject&&o.p>.45?RED:AMBER);
o.m.material.opacity=.35+.55*Math.sin(o.p*Math.PI);
});
s.outs.forEach(function(q,i){var on=(i%4===0)?(s.f>1):(i%3===0);q.material.color.setHex(s.reject&&on?RED:(on?TEAL:DIM));});
s.status.setText(s.cfg.status(s.f,s.reject));
},
act:function(s){s.reject=!s.reject;s.target=s.reject?3:1;return '<b>'+s.cfg.name+'</b> · '+(s.reject?s.cfg.on:s.cfg.off);}};
}

function reg(key,obj,mk,cfg){
var old=P[key]||{},built=mk(cfg);
built.title=old.title||key;built.subtitle=old.subtitle||'';built.info=old.info||'';built.action=cfg.action||old.action||'演示';
P[key]=built;
}
var cfg={};
cfg.funnel={name:'单向漏斗',badge:'原像抵抗',action:'尝试反推',high:3,on:'反向穷举开始：粒子撞上漏斗壁后被弹回，无法从输出还原输入。',off:'恢复正向：输入可以顺利通过，但反向路径始终不通。',status:function(f,r){return r?'反推失败 · 不可行':'正向：通过  |  反向：阻断';}};
cfg.signature={name:'数字签名',badge:'验签门',action:'篡改交易',on:'交易被改了一个字节：验签门亮红并拒绝，签名与消息不再匹配。',off:'交易恢复原样：私钥签名通过公钥验签，门打开。',status:function(f,r){return r?'验签失败 · 拒绝':'签名有效 · 通过';}};
cfg.channel={name:'加密信道',badge:'非对称加密',action:'切换公私钥',on:'改用错误私钥解密：输出阵列失效变红，信道不可用。',off:'正确密钥配对：公钥加密、私钥解密，信道恢复。',status:function(f,r){return r?'密钥不匹配 · 拒绝':'密钥匹配 · 通过';}};
cfg.oracle={name:'预言机注入',badge:'TWAP 平滑',action:'制造价格跳变',on:'外部价格瞬间跳变，但输出阵列只缓慢跟随，瞬时操纵被平滑掉。',off:'外部价格恢复，链上标记价平稳回落。',status:function(f,r){return r?'跳变被平滑 · 已吸收':'多源稳定 · 正常注入';}};
cfg.statetable={name:'状态机',badge:'世界状态',action:'提交状态转换',on:'交易触发批量状态改写：阵列中更多格子被点亮，状态根随之变化。',off:'交易撤销：阵列回到稀疏状态，状态根恢复。',status:function(f,r){return r?'状态转换 · 已写入':'世界状态 · 稳定';}};
cfg.reentrancy={name:'重入攻击',badge:'回环检测',action:'开启防护锁',on:'防护锁生效：递归调用在第二步被门控截断，资金不再被重复提取。',off:'关闭防护：光线反复穿过门控，形成重入回环。',status:function(f,r){return r?'重入被阻断 · 安全':'重入回环 · 危险';}};
cfg.logs={name:'事件日志',badge:'事件索引',action:'查询事件',on:'按 topic 查询：更多日志格子被点亮，前端拿到可索引的执行痕迹。',off:'清空查询条件，日志阵列恢复默认状态。',status:function(f,r){return r?'命中事件 · 已索引':'事件日志 · 待查询';}};
cfg.chain={name:'哈希链余辉',badge:'链式防篡改',action:'篡改第 4 块',on:'第 4 块被改写：从它开始后续节点全部变红，链式依赖断裂。',off:'篡改撤销：整条链恢复一致的蓝绿余辉。',status:function(i,bad){return bad?'断裂 · 自第 4 块起失效':'确认 '+i+' / 7 · 链完整';}};
cfg.timestamp={name:'时间戳排序',badge:'顺序共识',action:'注入乱序交易',on:'乱序注入：后续节点被标红，说明顺序一旦改变，账本结果随之改变。',off:'顺序恢复：交易按时间戳依次确认。',status:function(i,bad){return bad?'顺序冲突 · 拒绝':'已排序 '+i+' / 7';}};
cfg.doublespend={name:'双花拦截',badge:'路径裁决',action:'发起第二次花费',on:'同一资产的第二条路径被识别并标红，只有第一条获得确认。',off:'撤销重复花费：全网只承认唯一路径。',status:function(i,bad){return bad?'双花检测 · 拦截':'唯一路径 · 确认 '+i+' / 7';}};
cfg.finality={name:'最终性',badge:'确认深度',action:'等待更多确认',on:'确认深度增加：越靠后的节点越难被重组，颜色锁定为稳定态。',off:'确认深度重置：尾部节点仍处于可重组状态。',status:function(i,bad){return bad?'深度 '+i+' · 概率最终性':'深度 '+i+' · 持续加固';}};
cfg.txlife={name:'交易生命周期',badge:'交易流转',action:'加速确认',on:'交易加速穿过钱包→内存池→验证→区块，确认链快速推进。',off:'恢复常规速度，逐阶段观察交易路径。',status:function(i,bad){return bad?'加速确认 · '+i+' / 7':'流转中 · '+i+' / 7';}};
cfg.sync={name:'状态同步',badge:'独立校验',action:'接入新节点',on:'新节点开始重放历史：后续区块被逐一校验并点亮。',off:'同步暂停：从当前区块继续观察校验流程。',status:function(i,bad){return bad?'重放校验 · '+i+' / 7':'已同步 '+i+' / 7';}};
cfg.pow={name:'PoW 算力竞赛',badge:'算力竞速',action:'提升算力',on:'第 1 路算力提升 4 倍，扫描光束明显领先，先命中目标者获得记账权。',off:'算力恢复均等，四路重新竞速。',status:function(i,f){return '领先者 #'+(i+1)+'  |  算力 ×'+f.toFixed(1);}};
cfg.pos={name:'PoS 质押权重',badge:'权重抽签',action:'增加质押',on:'第 1 路权重提高，被选中概率随之上升，扫描头更频繁地领先。',off:'质押恢复均衡，选中概率回到均分。',status:function(i,f){return '选中 #'+(i+1)+'  |  权重 ×'+f.toFixed(1);}};
cfg.attack51={name:'51% 攻击',badge:'算力边界',action:'集结 51% 算力',on:'红色算力潮超过半数，扫描头持续领先，近期链历史面临重组风险。',off:'算力回落，网络恢复诚实多数。',status:function(i,f){return f>1?'恶意算力过半 · 可重组':'诚实多数 · 安全';}};
cfg.fork={name:'分叉与最长链',badge:'分叉裁决',action:'制造分叉',on:'两条分支竞速，累计进度更高的一支被标记为胜出链。',off:'分叉合并，全网回到同一条链。',status:function(i,f){return f>1?'分叉中 · 领先 #'+(i+1):'单一链 · 收敛';}};
cfg.nonce={name:'Nonce 搜索',badge:'难度调节',action:'提高难度',on:'扫描需要更多次尝试才命中目标，右侧目标环等待时间变长。',off:'难度恢复，命中速度加快。',status:function(i,f){return '命中候选 #'+(i+1)+'  |  难度 ×'+f.toFixed(1);}};
cfg.mempool={name:'交易池',badge:'费用市场',action:'提高 Gas 报价',on:'通道内交易流速加快，高报价交易优先通过闸门。',off:'报价恢复，交易重新按普通速度排队。',status:function(f){return '吞吐量 ×'+f.toFixed(1)+'  |  闸门通行';}};
cfg.gas={name:'Gas 市场',badge:'拥堵竞价',action:'竞价提速',on:'提高报价后交易流速显著加快，拥堵通道被优先放行。',off:'报价回落，交易回到普通队列。',status:function(f){return '出价倍率 ×'+f.toFixed(1)+'  |  优先级提升';}};
cfg.p2p={name:'P2P 广播',badge:'Gossip 扩散',action:'增加邻居数',on:'更多节点参与转发，队列流速上升，消息覆盖全网更快。',off:'邻居数恢复，扩散速度回落。',status:function(f){return '转发速率 ×'+f.toFixed(1)+'  |  多跳扩散';}};
cfg.propagate={name:'区块传播',badge:'传播延迟',action:'提升带宽',on:'带宽提高后区块光流明显加速，分叉窗口缩短。',off:'带宽恢复，传播延迟回到基线。',status:function(f){return '带宽 ×'+f.toFixed(1)+'  |  延迟下降';}};
cfg.amm={name:'AMM 曲面',left:'现货储备',right:'杠杆冲击',thresholdText:'滑点上限',badge:'恒定乘积',action:'加大交易量',high:5,on:'投入量放大 5 倍，右侧储备变化显著变大，成交价沿曲线滑得更远。',off:'交易量恢复，价格沿曲线小幅移动。',status:function(f,r){return '冲击 ×'+f.toFixed(1);}};
cfg.liquidity={name:'流动性池',left:'浅池滑点',right:'深池滑点',thresholdText:'价格边界',badge:'流动性深度',action:'注入流动性',high:5,on:'池子深度提高 5 倍，同样交易量造成的滑点明显下降。',off:'流动性撤出，池子回到浅水状态。',status:function(f,r){return '池深 ×'+f.toFixed(1);}};
cfg.liquidation={name:'抵押清算',left:'抵押价值',right:'债务规模',thresholdText:'清算线',badge:'抵押率',action:'模拟价格下跌',high:5,on:'抵押品价值快速缩水，右侧债务柱越过清算线，强平被触发。',off:'价格恢复，抵押品回到清算线之上。',status:function(f,r){return '跌幅 ×'+f.toFixed(1);}};
cfg.indexprice={name:'指数与标记价',left:'单源报价',right:'加权标记',thresholdText:'操纵阈值',badge:'多源聚合',action:'断开价格源',high:5,on:'一个价格源异常跳变，但加权标记价只小幅偏移，强平不被误触发。',off:'所有价格源恢复，标记价回归稳定。',status:function(f,r){return '源异常 ×'+f.toFixed(1);}};
cfg.funding={name:'资金费率',left:'多头持仓',right:'空头持仓',thresholdText:'费率阈值',badge:'多空平衡',action:'反转市场情绪',high:5,on:'多头拥挤度升至 5 倍，资金流方向反转，多头向空头支付费率。',off:'市场情绪恢复，资金流回到平衡态。',status:function(f,r){return '拥挤度 ×'+f.toFixed(1);}};
cfg.liquidationengine={name:'强平与保险基金',left:'仓位规模',right:'基金缺口',thresholdText:'基金上限',badge:'连锁强平',action:'加剧市场波动',high:5,on:'波动放大 5 倍，多个仓位越过强平线，基金缺口上升并触发 ADL。',off:'市场平稳，保险基金覆盖全部缺口。',status:function(f,r){return '波动 ×'+f.toFixed(1);}};

Object.keys(cfg).forEach(function(k){
var c=cfg[k],mk=null;
if(k==='funnel'||k==='signature'||k==='channel'||k==='oracle'||k==='statetable'||k==='reentrancy'||k==='logs')mk=transform;
else if(k==='chain'||k==='timestamp'||k==='doublespend'||k==='finality'||k==='txlife'||k==='sync')mk=chain;
else if(k==='pow'||k==='pos'||k==='attack51'||k==='fork'||k==='nonce')mk=race;
else if(k==='mempool'||k==='gas'||k==='p2p'||k==='propagate')mk=queue;
else mk=market;
reg(k,P[k],mk,c);
});
})(window);
