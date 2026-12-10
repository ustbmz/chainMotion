/* 重做「保证金杠杆」：价格实时波动 + 盈亏柱同步放大 + 杠杆切换有明确过程 */
(function(global){
'use strict';
var P=global.Principles;if(!P)return;
var RED=0xff5670,GREEN=0x2ee6c5,BLUE=0x4fd1ff,AMBER=0xffb84d,DIM=0x17384a;
function textSprite(text,color,scale){
var c=document.createElement('canvas');c.width=256;c.height=72;
var x=c.getContext('2d');x.clearRect(0,0,256,72);
x.font='bold 44px ui-monospace,Menlo,monospace';x.textAlign='center';x.textBaseline='middle';
x.fillStyle='#'+color.toString(16).padStart(6,'0');x.fillText(text,128,36);
var s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
s.scale.set(scale*2.4,scale*.68,1);return s;
}
function box(w,h,d,color,op){
return new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:op===undefined?1:op}));
}
function glowDot(color,r){
var g=new THREE.Group();
var core=new THREE.Mesh(new THREE.SphereGeometry(r,10,10),new THREE.MeshBasicMaterial({color:color}));g.add(core);
var ring=new THREE.Mesh(new THREE.TorusGeometry(r*2,.018,6,32),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
ring.rotation.x=Math.PI/2;g.add(ring);g.userData={core:core,ring:ring};return g;
}
P.leverage={
title:'保证金杠杆',subtitle:'价格还在动，但盈亏被杠杆成倍放大——全程可见。',action:'提高到 5× 杠杆',
info:'<b>保证金杠杆</b> · 下方蓝色曲线是标的价格，左边细柱是不加杠杆的盈亏，右边粗柱是杠杆仓位盈亏。金色横线是强平线。点按钮切换杠杆，看同一段波动被放大多少倍。',
build:function(scene){
var pts=[],N=90;
for(var i=0;i<N;i++){var x=-7+i*14/(N-1);pts.push(new THREE.Vector3(x,Math.sin(i*.17)*1.15+Math.sin(i*.39)*.32-2.4,1.2));}
var curve=new THREE.CatmullRomCurve3(pts);
var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(120)),new THREE.LineBasicMaterial({color:BLUE,transparent:true,opacity:.95}));
scene.add(line);
var marker=glowDot(AMBER,.18);scene.add(marker);
var guide=box(.035,1,.035,AMBER,.7);scene.add(guide);
var spot=box(1.25,1,1.25,BLUE,.85),lev=box(1.9,1,1.9,RED,.95);
spot.position.set(-2.6,0,0);lev.position.set(2.6,0,0);scene.add(spot,lev);
var base=box(12,.08,1.6,DIM,.9);base.position.set(0,-1.35,0);scene.add(base);
var liq=box(12,.045,.045,AMBER,.8);liq.position.set(0,2.35,0);scene.add(liq);
var liqText=textSprite('强平线',AMBER,1.15);liqText.position.set(5.1,2.75,0);scene.add(liqText);
var lab1=textSprite('现货 1×',BLUE,1.0);lab1.position.set(-2.6,-1.95,0);scene.add(lab1);
var lab5=textSprite('杠杆 5×',RED,1.0);lab5.position.set(2.6,-1.95,0);scene.add(lab5);
var big1=textSprite('×1',BLUE,2.0),big5=textSprite('×5',RED,2.0);
big1.position.set(-2.6,3.3,0);big5.position.set(2.6,3.3,0);scene.add(big1,big5);big5.visible=false;
var flow=[],F=14;
for(var k=0;k<F;k++){
var s=new THREE.Sprite(new THREE.SpriteMaterial({color:AMBER,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));
s.scale.setScalar(.24);scene.add(s);flow.push({m:s,p:k/F});
}
return {curve:curve,line:line,marker:marker,guide:guide,spot:spot,lev:lev,liq:liq,liqText:liqText,
big1:big1,big5:big5,flow:flow,levNow:1,levTarget:1,lastPrice:0,flash:0,liqHit:false};
},
update:function(s,dt,t){
var curve=s.curve,p=(t*.09)%1,pos=curve.getPoint(p);
s.marker.position.copy(pos);
s.marker.userData.ring.rotation.z+=dt*1.4;
var price=pos.y+2.4;
s.lastPrice=price;
var spotH=Math.abs(price)*.9,levH=Math.abs(price)*.9*s.levNow*.62;
s.spot.scale.y=Math.max(.06,spotH);s.spot.position.y=-1.35+spotH/2;
s.lev.scale.y=Math.max(.06,levH);s.lev.position.y=-1.35+levH/2;
var col=price>=0?RED:GREEN;
s.lev.material.color.setHex(col);
s.spot.material.color.setHex(price>=0?RED:GREEN);
var gy=pos.y;
s.guide.scale.y=Math.max(.05,Math.abs(gy+1.35));s.guide.position.set(pos.x,(gy-1.35)/2,1.2);
var top1=new THREE.Vector3(-2.6,-1.35+spotH,0),top5=new THREE.Vector3(2.6,-1.35+levH,0);
s.flow.forEach(function(o,k){
o.p=(o.p+dt*(.35+s.levNow*.09))%1;
var a=top1.clone().lerp(top5,o.p);a.y+=Math.sin(o.p*Math.PI)*.9;
o.m.position.copy(a);
o.m.material.opacity=.35+.6*Math.sin(o.p*Math.PI);
o.m.scale.setScalar(.16+s.levNow*.05);
});
if(Math.abs(s.levNow-s.levTarget)>.01){
s.levNow+=(s.levTarget-s.levNow)*Math.min(1,dt*3.2);
s.big1.visible=s.levNow<3;s.big5.visible=s.levNow>=3;
}
var hit=s.levNow>3&&levH>3.5;
s.liqHit=hit;
s.liq.material.color.setHex(hit?RED:AMBER);
s.liq.material.opacity=hit?.95:.8;
s.flash=hit?Math.max(0,s.flash-dt):0;
},
act:function(s){
var up=s.levTarget===1;
s.levTarget=up?5:1;
return '<b>杠杆 '+(up?'提升到 5×':'恢复为 1×')+'</b> · 同样的价格波动，右侧盈亏柱的高度变为左侧的 '+(up?'5 倍':'1 倍')+'。'+(up?'注意它已经接近甚至越过金色强平线——这就是高杠杆的代价。':'低杠杆下波动温和，容错空间更大。');
}
};
})(window);
