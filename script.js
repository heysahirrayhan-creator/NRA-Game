(()=>{"use strict";
const c=document.getElementById("game"),g=c.getContext("2d"),W=c.width,H=c.height,$=id=>document.getElementById(id),keys=new Set(),mouse={x:W/2,y:H/2,down:false};
let player={x:W/2,y:H/2,r:12,hp:100,maxHp:100,speed:225,angle:0,shield:0,rapid:0,spread:0,inv:0,dash:0,dashCooldown:0,level:1,xp:0,xpNext:100,damage:1};
let enemies=[],shots=[],hostile=[],drops=[],particles=[],boss=null,score=0,wave=1,elapsed=0,spawnTimer=0,fireTimer=0,combo=0,comboTimer=0,kills=0,shake=0,playing=false,paused=false,gameOver=false,last=0,sound=false,audio=null,best=Number(localStorage.getItem("riftBest")||0);
const rand=(a,b)=>Math.random()*(b-a)+a,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),vec=(a,b)=>{let d=Math.hypot(a,b)||1;return{x:a/d,y:b/d}};
$("best").textContent=String(best).padStart(4,"0");
function tone(freq=300,duration=.06){if(!sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();let o=audio.createOscillator(),v=audio.createGain();o.frequency.value=freq;v.gain.value=.025;o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch(e){}}
function burst(x,y,color,n=12){for(let i=0;i<n;i++){let a=rand(0,Math.PI*2),s=rand(35,210);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(.25,.65),max:.65,color,size:rand(1.5,3.5)})}}
function hud(){
$("hp").textContent=Math.ceil(player.hp);$("health").value=player.hp;$("score").textContent=String(score).padStart(4,"0");$("wave").textContent=String(wave).padStart(2,"0");$("level").textContent=String(player.level).padStart(2,"0");
$("time").textContent=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(Math.floor(elapsed%60)).padStart(2,"0");
$("dash").textContent=player.dashCooldown>0?"CHARGING "+player.dashCooldown.toFixed(1)+"s":"READY — SPACE";
let powers=[];if(player.shield>0)powers.push("SHIELD "+Math.ceil(player.shield)+"s");if(player.rapid>0)powers.push("RAPID "+Math.ceil(player.rapid)+"s");if(player.spread>0)powers.push("SPREAD "+Math.ceil(player.spread)+"s");$("power").textContent=powers.join(" · ")||"NONE ACTIVE";
$("bossbar").classList.toggle("hide",!boss);if(boss)$("bosshealth").value=Math.max(0,boss.hp/boss.max*100);
}
function spawnEnemy(type){
let side=Math.floor(rand(0,4)),x=side===1?W+25:side===3?-25:rand(20,W-20),y=side===0?-25:side===2?H+25:rand(20,H-20);
type=type||(["hunter","hunter","hunter","tank","shooter"][Math.floor(rand(0,5))]);
let e={x,y,type,phase:rand(0,7),cool:rand(.6,1.8),flash:0};
if(type==="tank")Object.assign(e,{r:19,hp:6+wave,max:6+wave,speed:52+wave*2,color:"#ff9c55",damage:22});
else if(type==="shooter")Object.assign(e,{r:13,hp:2+Math.floor(wave/3),max:2+Math.floor(wave/3),speed:68+wave*2,color:"#b58aff",damage:12});
else Object.assign(e,{r:10,hp:1+Math.floor(wave/6),max:1+Math.floor(wave/6),speed:105+Math.min(wave*3,55),color:"#ff4f91",damage:13});
enemies.push(e);
}
function spawnBoss(){boss={x:W/2,y:95,r:34,hp:260+wave*24,max:260+wave*24,speed:72+wave,phase:0,cool:1.2,flash:0};$("objective").textContent="BOSS WAVE — DEFEAT THE RIFT WARDEN";tone(90,.3);burst(W/2,95,"#ff5477",45)}
function start(){
player={x:W/2,y:H/2,r:12,hp:100,maxHp:100,speed:225,angle:0,shield:0,rapid:0,spread:0,inv:1,dash:0,dashCooldown:0,level:1,xp:0,xpNext:100,damage:1};
enemies=[];shots=[];hostile=[];drops=[];particles=[];boss=null;score=0;wave=1;elapsed=0;spawnTimer=.5;fireTimer=0;combo=0;comboTimer=0;kills=0;shake=0;playing=true;paused=false;gameOver=false;
$("start").classList.add("hide");$("over").classList.add("hide");$("pause").classList.add("hide");$("state").textContent="● LIVE";$("objective").textContent="OBJECTIVE: ELIMINATE HOSTILES · SURVIVE";for(let i=0;i<3;i++)spawnEnemy("hunter");hud();
}
function finish(){playing=false;gameOver=true;$("state").textContent="● SIGNAL LOST";$("final").textContent=String(score).padStart(4,"0");$("finalwave").textContent=String(wave).padStart(2,"0");if(score>best){best=score;localStorage.setItem("riftBest",best);$("best").textContent=String(best).padStart(4,"0")}$("over").classList.remove("hide");tone(65,.4)}
function damagePlayer(amount){if(player.inv>0||player.dash>0)return;if(player.shield>0){player.shield=Math.max(0,player.shield-1.2);burst(player.x,player.y,"#66bfff",10);tone(480);return}player.hp-=amount;player.inv=.75;shake=10;burst(player.x,player.y,"#ff675e",20);tone(90);if(player.hp<=0){player.hp=0;hud();finish()}}
function movePlayer(dt){let x=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0),y=(keys.has("s")||keys.has("arrowdown")?1:0)-(keys.has("w")||keys.has("arrowup")?1:0),v=vec(x,y);player.x=clamp(player.x+v.x*player.speed*dt,18,W-18);player.y=clamp(player.y+v.y*player.speed*dt,18,H-18);player.angle=Math.atan2(mouse.y-player.y,mouse.x-player.x)}
function dash(){if(!playing||paused||player.dashCooldown>0)return;let x=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0),y=(keys.has("s")||keys.has("arrowdown")?1:0)-(keys.has("w")||keys.has("arrowup")?1:0);if(!x&&!y){x=Math.cos(player.angle);y=Math.sin(player.angle)}let v=vec(x,y);player.x=clamp(player.x+v.x*145,18,W-18);player.y=clamp(player.y+v.y*145,18,H-18);player.dash=.28;player.dashCooldown=3.2;player.inv=.35;shake=3;burst(player.x,player.y,"#ffd27a",22);tone(620)}
function shoot(){if(fireTimer>0)return;let base=Math.atan2(mouse.y-player.y,mouse.x-player.x),speed=player.rapid>0?.075:.17;let angles=player.spread>0?[-.22,0,.22]:[0];for(let offset of angles){let a=base+offset;shots.push({x:player.x+Math.cos(a)*14,y:player.y+Math.sin(a)*14,vx:Math.cos(a)*650,vy:Math.sin(a)*650,life:1.15,damage:player.damage})}fireTimer=speed;tone(player.rapid>0?520:350,.035)}
function dropAt(x,y){let r=Math.random();let type=r<.30?"health":r<.55?"shield":r<.78?"rapid":"spread";drops.push({x,y,type,life:12,phase:rand(0,7)})}
function killEnemy(e){score+=e.type==="tank"?45:e.type==="shooter"?30:15;kills++;combo++;comboTimer=2.4;score+=Math.min(combo-1,10)*2;player.xp+=e.type==="tank"?35:20;burst(e.x,e.y,e.color,e.type==="tank"?28:14);shake=Math.max(shake,e.type==="tank"?5:2);if(Math.random()<.18||kills%7===0)dropAt(e.x,e.y);tone(210+Math.min(combo,12)*25);while(player.xp>=player.xpNext){player.xp-=player.xpNext;player.level++;player.xpNext=Math.floor(player.xpNext*1.35);player.damage+=.25;player.maxHp=Math.min(160,player.maxHp+5);player.hp=Math.min(player.maxHp,player.hp+18);$("objective").textContent="LEVEL UP! WEAPON DAMAGE INCREASED";burst(player.x,player.y,"#ffe27a",35);tone(850,.2)}}
function aimAI(e,dt){let dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;e.cool-=dt;e.flash=Math.max(0,e.flash-dt);
if(e.type==="shooter"){let desired=d>240?1:d<175?-1:0;e.x+=dx/d*e.speed*desired*dt+(-dy/d)*Math.sin(elapsed*1.7+e.phase)*35*dt;e.y+=dy/d*e.speed*desired*dt+(dx/d)*Math.sin(elapsed*1.7+e.phase)*35*dt;if(e.cool<=0&&d<520){let a=Math.atan2(dy,dx);hostile.push({x:e.x,y:e.y,vx:Math.cos(a)*205,vy:Math.sin(a)*205,life:3,r:5});e.cool=1.7}}
else{let lead=Math.min(d/e.speed,.5),tx=player.x,ty=player.y;if(keys.has("a")||keys.has("d")||keys.has("w")||keys.has("s")){tx+=((keys.has("d")?1:0)-(keys.has("a")?1:0))*player.speed*lead*.6;ty+=((keys.has("s")?1:0)-(keys.has("w")?1:0))*player.speed*lead*.6}let v=vec(tx-e.x,ty-e.y);if(e.type==="tank"&&d<150){v.x*=.65;v.y*=.65}e.x+=v.x*e.speed*dt;e.y+=v.y*e.speed*dt}
if(dist(e,player)<e.r+player.r)damagePlayer(e.damage);
}
function bossAI(dt){if(!boss)return;boss.phase+=dt;boss.flash=Math.max(0,boss.flash-dt);let targetX=player.x,targetY=player.y-100;boss.x+=(targetX-boss.x)*dt*.55+Math.sin(boss.phase*1.5)*38*dt;boss.y=clamp(boss.y+Math.sin(boss.phase*.8)*24*dt,55,190);boss.cool-=dt;if(boss.cool<=0){let a=Math.atan2(player.y-boss.y,player.x-boss.x);for(let j=-1;j<=1;j++){let ang=a+j*.23;hostile.push({x:boss.x,y:boss.y,vx:Math.cos(ang)*230,vy:Math.sin(ang)*230,life:3,r:7,bossShot:true})}boss.cool=1.05}if(dist(boss,player)<boss.r+player.r)damagePlayer(28)}
function update(dt){
if(!playing||paused)return;elapsed+=dt;fireTimer=Math.max(0,fireTimer-dt);player.dashCooldown=Math.max(0,player.dashCooldown-dt);player.dash=Math.max(0,player.dash-dt);player.inv=Math.max(0,player.inv-dt);player.shield=Math.max(0,player.shield-dt);player.rapid=Math.max(0,player.rapid-dt);player.spread=Math.max(0,player.spread-dt);comboTimer-=dt;if(comboTimer<=0)combo=0;movePlayer(dt);if(mouse.down)shoot();
let nextWave=Math.floor(elapsed/20)+1;if(nextWave>wave){wave=nextWave;$("objective").textContent=wave%5===0?"WARNING: BOSS INCOMING":"THREAT INCREASED — WAVE "+wave;tone(500,.12);if(wave%5===0){enemies=[];spawnTimer=3}else spawnTimer=Math.min(spawnTimer,.4)}
if(wave%5===0&&!boss&&spawnTimer>0){spawnTimer-=dt;if(spawnTimer<=0)spawnBoss()}else if(!boss&&(spawnTimer-=dt)<=0){spawnEnemy();spawnTimer=Math.max(.34,1.2-wave*.045)}
enemies.forEach(e=>aimAI(e,dt));bossAI(dt);
for(let b of shots){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;for(let e of enemies){if(e.hp>0&&dist(b,e)<e.r+4){b.life=0;e.hp-=b.damage;e.flash=.08;if(e.hp<=0)killEnemy(e);break}}if(boss&&b.life>0&&dist(b,boss)<boss.r+5){b.life=0;boss.hp-=b.damage;boss.flash=.08;burst(b.x,b.y,"#55f6dc",4);if(boss.hp<=0){score+=500;player.xp+=150;burst(boss.x,boss.y,"#ff5477",80);boss=null;wave+=1;$("objective").textContent="BOSS DEFEATED! +500 BONUS";dropAt(player.x,player.y);tone(950,.3)}}}
for(let b of hostile){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(dist(b,player)<player.r+b.r){b.life=0;damagePlayer(b.bossShot?18:12)}}
for(let d of drops){d.life-=dt;d.phase+=dt*4;if(dist(d,player)<player.r+14){d.life=0;if(d.type==="health")player.hp=Math.min(player.maxHp,player.hp+30);if(d.type==="shield")player.shield=8;if(d.type==="rapid")player.rapid=8;if(d.type==="spread")player.spread=9;score+=25;burst(d.x,d.y,"#ffe27a",22);tone(780)}}
for(let f of particles){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=.97;f.vy*=.97;f.life-=dt}
enemies=enemies.filter(e=>e.hp>0);shots=shots.filter(b=>b.life>0&&b.x>-20&&b.x<W+20&&b.y>-20&&b.y<H+20);hostile=hostile.filter(b=>b.life>0&&b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);drops=drops.filter(d=>d.life>0);particles=particles.filter(f=>f.life>0);shake=Math.max(0,shake-dt*20);hud();
}
function draw(){
g.save();if(shake>0)g.translate(rand(-shake,shake),rand(-shake,shake));g.fillStyle="#080f1a";g.fillRect(-20,-20,W+40,H+40);
g.strokeStyle="#152638";g.lineWidth=1;for(let x=0;x<W;x+=40){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=0;y<H;y+=40){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
g.strokeStyle="#294056";g.strokeRect(12,12,W-24,H-24);
function glow(x,y,r,color){g.save();g.shadowBlur=20;g.shadowColor=color;g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.restore()}
drops.forEach(d=>{g.save();g.translate(d.x,d.y);g.rotate(d.phase);g.shadowBlur=18;g.shadowColor="#ffe27a";g.fillStyle=d.type==="health"?"#55f6dc":d.type==="shield"?"#65baff":d.type==="rapid"?"#ffe27a":"#c28bff";g.fillRect(-8,-8,16,16);g.restore()});
shots.forEach(b=>glow(b.x,b.y,3,"#b4fff4"));hostile.forEach(b=>glow(b.x,b.y,b.r,b.bossShot?"#ff5477":"#c28bff"));
enemies.forEach(e=>{g.save();g.translate(e.x,e.y);g.rotate(elapsed+e.phase);g.shadowBlur=18;g.shadowColor=e.color;g.fillStyle=e.flash?"#fff":e.color;if(e.type==="tank"){g.fillRect(-e.r,-e.r,e.r*2,e.r*2);g.strokeStyle="#fff";g.strokeRect(-e.r+5,-e.r+5,e.r*2-10,e.r*2-10)}else if(e.type==="shooter"){g.beginPath();g.moveTo(0,-e.r);g.lineTo(e.r,e.r);g.lineTo(-e.r,e.r);g.closePath();g.fill()}else{g.beginPath();g.arc(0,0,e.r,0,7);g.fill()}g.restore();if(e.hp<e.max){g.fillStyle="#351c30";g.fillRect(e.x-e.r,e.y-e.r-7,e.r*2,3);g.fillStyle="#ff719b";g.fillRect(e.x-e.r,e.y-e.r-7,e.r*2*e.hp/e.max,3)}});
if(boss){g.save();g.translate(boss.x,boss.y);g.rotate(Math.sin(elapsed)*.15);g.shadowBlur=35;g.shadowColor="#ff5477";g.fillStyle=boss.flash?"#fff":"#b82f62";g.beginPath();for(let i=0;i<12;i++){let a=i*Math.PI/6,r=i%2?boss.r*.72:boss.r;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.strokeStyle="#ffb2c1";g.lineWidth=3;g.stroke();g.fillStyle="#fff";g.fillRect(-12,-5,7,7);g.fillRect(6,-5,7,7);g.restore()}
particles.forEach(f=>{g.globalAlpha=Math.max(0,f.life/f.max);glow(f.x,f.y,f.size,f.color)});g.globalAlpha=1;
if(player){g.save();g.translate(player.x,player.y);g.rotate(player.angle);g.globalAlpha=player.inv>0&&Math.floor(elapsed*20)%2===0?.35:1;g.shadowBlur=24;g.shadowColor="#55f6dc";g.fillStyle="#55f6dc";g.beginPath();g.moveTo(18,0);g.lineTo(-11,-10);g.lineTo(-6,0);g.lineTo(-11,10);g.closePath();g.fill();g.restore();if(player.shield>0){g.strokeStyle="#65baff";g.lineWidth=3;g.beginPath();g.arc(player.x,player.y,player.r+9,0,Math.PI*2);g.stroke()}}
g.restore();
if(playing){g.fillStyle="#8ea2b9";g.font="12px Arial";g.fillText("XP "+Math.floor(player.xp)+" / "+player.xpNext,22,H-20);g.fillStyle="#1e3548";g.fillRect(88,H-29,130,5);g.fillStyle="#ffe27a";g.fillRect(88,H-29,130*player.xp/player.xpNext,5);if(combo>1){g.fillStyle="#ffe27a";g.font="bold 20px Arial";g.fillText(combo+"x COMBO",W-150,36)}}
}
function frame(now){let dt=Math.min((now-last)/1000||0,.033);last=now;update(dt);draw();requestAnimationFrame(frame)}
function pointer(e){let r=c.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*W;mouse.y=(e.clientY-r.top)/r.height*H}
c.addEventListener("pointermove",pointer);c.addEventListener("pointerdown",e=>{mouse.down=true;pointer(e);if(c.setPointerCapture)c.setPointerCapture(e.pointerId)});c.addEventListener("pointerup",()=>mouse.down=false);c.addEventListener("pointercancel",()=>mouse.down=false);window.addEventListener("pointerup",()=>mouse.down=false);
window.addEventListener("keydown",e=>{let k=e.key.toLowerCase();keys.add(k);if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();if(k===" "&&!e.repeat)dash();if(k==="p"&&playing){paused=!paused;$("pause").classList.toggle("hide",!paused);$("state").textContent=paused?"● PAUSED":"● LIVE"}});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));$("play").addEventListener("click",start);$("retry").addEventListener("click",start);$("sound").addEventListener("click",()=>{sound=!sound;$("sound").textContent="SOUND: "+(sound?"ON":"OFF");tone(500)});hud();draw();requestAnimationFrame(frame);
})();