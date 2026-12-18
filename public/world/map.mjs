import { SKU, FRUIT } from './garden.mjs';

export const MAP_W=480, MAP_H=215;
export const beds=[[217,57],[282,86],[347,115],[152,86],[217,115],[282,144]];
const images=Array.from({length:7},(_,i)=>{
  const im=new Image(); im.src='/world/art/fruit-'+i+'.webp'; return im;
});

function rng(seed) {
  let value=seed;
  return () => { value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296; };
}
function polygon(c,points,color) {
  c.fillStyle=color;
  const ys=points.map(p=>p[1]);
  for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++) {
    const cross=[];
    for(let k=0;k<points.length;k++){
      const [xa,ya]=points[k],[xb,yb]=points[(k+1)%points.length];
      if((ya<=y&&yb>y)||(yb<=y&&ya>y))cross.push(xa+(y-ya)*(xb-xa)/(yb-ya));
    }
    cross.sort((a,b)=>a-b);
    for(let i=0;i+1<cross.length;i+=2)c.fillRect(Math.ceil(cross[i]),y,Math.floor(cross[i+1])-Math.ceil(cross[i])+1,1);
  }
}
function rect(c,x,y,w,h,col){ c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h); }
function line(c,x1,y1,x2,y2,col,w=1) {
  const steps=Math.max(Math.abs(x1-x2),Math.abs(y1-y2));
  for(let i=0;i<=steps;i++){const t=steps?i/steps:0;rect(c,x1+(x2-x1)*t,y1+(y2-y1)*t,w,w,col);}
}
function diamond(c,x,y,w,h,col){polygon(c,[[x,y-h],[x+w,y],[x,y+h],[x-w,y]],col);}
function rock(c,x,y,s) {
  polygon(c,[[x-s,y],[x-s+1,y-3],[x,y-5],[x+s-2,y-4],[x+s,y-1],[x+s-1,y+1],[x-1,y+2]],'#493f47');
  rect(c,x-s+1,y-2,s,2,'#938580');rect(c,x-1,y-4,s-1,2,'#b5a187');
}
function tree(c,x,y,size,palette,seed){
  const rand=rng(seed),r=size;
  diamond(c,x+9,y+1,r+7,Math.floor(r*.38),'#383832');
  rect(c,x-3,y-r*.7,7,Math.round(r*.7),'#392a32');rect(c,x-2,y-r*.7,3,Math.round(r*.7),'#a16a47');
  line(c,x,y-11,x-11,y-24,'#4a3440',3);line(c,x+2,y-14,x+12,y-27,'#4a3440',2);
  const cy=Math.floor(y-r*1.08);
  const crown=[[x-r,cy+4],[x-r+2,cy-r*.35],[x-r*.62,cy-r*.5],[x-r*.45,cy-r*.86],[x+1,cy-r],[x+r*.42,cy-r*.8],[x+r*.53,cy-r*.56],[x+r*.83,cy-r*.5],[x+r,cy-r*.15],[x+r-2,cy+r*.2],[x+r*.55,cy+r*.5],[x+r*.2,cy+r*.64],[x-r*.38,cy+r*.56],[x-r*.82,cy+r*.36]];
  polygon(c,crown,palette[1]);
  for(let j=0;j<r*8;j++) {
    const a=rand()*Math.PI*2,rr=Math.sqrt(rand()),xx=Math.cos(a)*rr*r*.96,yy=Math.sin(a)*rr*r*.77;
    const pos=1.6+(-xx/r*.8-yy/r*1.3)+rand()*1.25;
    const shade=palette[Math.max(0,Math.min(4,Math.floor(pos)))];
    rect(c,x+xx,cy+yy-r*.14,2+Math.floor(rand()*5),2+Math.floor(rand()*3),shade);
  }
  for(let i=0;i<6;i++)rect(c,x-r*.6+rand()*r,cy-r*.25+rand()*r*.7,2,2,palette[4]);
}
const autumn=['#6a3747','#913b40','#bf5239','#e57c3f','#ffb55c'];
const ochre=['#72523d','#9e6634','#c98a3e','#e4ab48','#f8d372'];
const green=['#293f42','#364b41','#516140','#717a45','#91934e'];
function fence(c,a,b) {
  const n=Math.max(1,Math.round(Math.abs(b[0]-a[0])/17));
  for(let h of [5,10]){
    line(c,a[0],a[1]-h,b[0],b[1]-h,'#4e3b39',3);
    line(c,a[0],a[1]-h,b[0],b[1]-h,'#b17a50');
  }
  for(let i=0;i<=n;i++){let x=Math.round(a[0]+(b[0]-a[0])*i/n),y=Math.round(a[1]+(b[1]-a[1])*i/n);
    rect(c,x-1,y-13,4,14,'#513d3b');rect(c,x-1,y-12,2,12,'#a56c44');rect(c,x-1,y-13,4,2,'#db9d64');}
}
function lamp(c,x,y,special=false) {
  diamond(c,x+2,y,6,3,'#423a35');rect(c,x-1,y-15,3,15,'#3a3740');
  rect(c,x-3,y-20,7,7,'#413646');rect(c,x-2,y-19,5,4,special?'#93ede0':'#ffd283');
  rect(c,x-1,y-18,2,3,'#fff1b3');rect(c,x-4,y-21,9,2,'#695048');rect(c,x-1,y-23,3,2,'#99765a');
}
let landscape;
function terrain(){
  if(landscape)return landscape;
  landscape=document.createElement('canvas');landscape.width=MAP_W;landscape.height=MAP_H;
  const c=landscape.getContext('2d'),rand=rng(821);
  rect(c,0,0,480,215,'#565540');
  for(let i=0;i<7400;i++){
    const x=rand()*480,y=rand()*215,v=rand();
    rect(c,x,y,v>.88?4:2,1+Math.floor(rand()*2),['#655e43','#635741','#59583f','#706344','#4c503c','#7a6748','#51513b'][Math.floor(rand()*7)]);
  }
  // A winding creek and its stones frame the field.
  const bank=[[0,60],[31,78],[43,92],[60,108],[68,132],[102,145],[102,158],[116,173],[147,180],[171,198],[209,215],[0,215]];
  polygon(c,bank,'#8c7151');polygon(c,bank.map(([x,y])=>[x-4,y+4]),'#334748');
  polygon(c,bank.map(([x,y])=>[x-12,y+6]),'#31595a');
  for(let i=0;i<280;i++){
    const x=rand()*185,y=rand()*155+63;
    if(x<(y-61)*.70-8)rect(c,x,y,Math.floor(rand()*6)+1,1,rand()>.74?'#74947a':'#476d68');
  }
  polygon(c,[[71,86],[222,18],[409,100],[407,127],[281,184],[114,112]],'#594b3c');
  polygon(c,[[71,84],[217,20],[407,103],[407,124],[280,181],[113,109]],'#ab8355');
  for(let i=0;i<1400;i++){
    let x=rand()*330+72,y=rand()*162+19;
    if(Math.abs((x-240)/180)+Math.abs((y-98)/87)<.96)rect(c,x,y,2,1,rand()>.5?'#bd9662':'#93704e');
  }
  fence(c,[81,79],[217,18]);fence(c,[217,18],[408,103]);
  tree(c,25,29,31,green,13);tree(c,60,43,24,autumn,119);tree(c,110,11,27,ochre,100);
  tree(c,368,12,28,green,54);tree(c,405,38,25,ochre,68);tree(c,460,45,33,autumn,88);
  tree(c,439,71,17,ochre,65);tree(c,10,67,16,ochre,114);
  rock(c,65,128,5);rock(c,72,140,7);rock(c,119,174,5);rock(c,404,161,5);rock(c,435,99,4);
  for(let i=0;i<270;i++){
    let x=rand()*480,y=rand()*215;
    if((x>86&&x<407&&y>25&&y<170)||x<(y-62)*.75)continue;
    if(i%4===0){rect(c,x,y,2,3,'#414f3b');rect(c,x+2,y-2,1,4,'#97914e');}
    else rect(c,x,y,2,1,rand()>.5?'#db9754':'#b76c43');
  }
  lamp(c,79,88);lamp(c,397,134);lamp(c,220,20);
  fence(c,[312,189],[393,153]);tree(c,446,196,24,autumn,29);tree(c,466,208,17,green,56);
  return landscape;
}
function bed(c,x,y,active,i){
  const w=57,h=25,rand=rng(i+121);
  diamond(c,x+3,y+7,w+1,h,'#68523f');
  polygon(c,[[x-w,y],[x,y+h],[x,y+h+7],[x-w,y+7]],'#674839');
  polygon(c,[[x,y+h],[x+w,y],[x+w,y+7],[x,y+h+7]],'#493b36');
  diamond(c,x,y,w,h,active?'#ffd37a':'#c59b69');
  diamond(c,x,y,w-3,h-2,active?'#9c673e':'#866346');
  diamond(c,x,y,w-5,h-3,'#694738');diamond(c,x,y,w-8,h-5,'#774635');
  for(let j=-2;j<=2;j++){
    const t=j*8,dx=30-Math.abs(j)*5;
    line(c,x+t-dx,y+t*.43+dx*.43,x+t+dx,y+t*.43-dx*.43,'#55382e',2);
    line(c,x+t-dx,y+t*.43+dx*.43-1,x+t+dx,y+t*.43-dx*.43-1,'#985e40',1);
  }
  for(let n=0;n<60;n++){
    const dx=(rand()-.5)*85,dy=(rand()-.5)*33;
    if(Math.abs(dx)/44+Math.abs(dy)/17<1)rect(c,x+dx,y+dy,2,1,rand()>.5?'#9d6643':'#5a3e31');
  }
  if(active){
    line(c,x-w+2,y+4,x,y+h+4,'#f5ac59');line(c,x,y+h+4,x+w-2,y+4,'#d98c49');
  }
}
function sprout(c,x,y,stage){
  const s=stage>0?1.4:1;
  diamond(c,x,y+2,9,3,'#553a2e');rect(c,x-1,y-9,3,10,'#758944');
  const leaf=(sgn,yy,sz,col)=>polygon(c,[[x,yy],[x+sgn*4*sz,yy-5*sz],[x+sgn*10*sz,yy-6*sz],[x+sgn*8*sz,yy-sz],[x+sgn*3*sz,yy+sz]],col);
  leaf(-1,y-5,s,'#7d9b4f');leaf(1,y-7,s,'#a7bc63');rect(c,x+3,y-10,4,1,'#d4cb72');
  if(stage){rect(c,x,y-16,2,8,'#83984d');leaf(-1,y-13,.7,'#abb65b');}
}
export function paintMap(canvas,s,selected) {
  const c=canvas.getContext('2d');if(!c)return;
  c.imageSmoothingEnabled=false;c.clearRect(0,0,MAP_W,MAP_H);c.drawImage(terrain(),0,0);
  for(const [i,[x,y]] of beds.entries())bed(c,x,y,i===selected,i);
  for(const [i,[x,y]] of beds.entries()){
    const v=s.plots[i];
    if(!v){
      rect(c,x-4,y-1,9,2,'#bd936a');rect(c,x-1,y-4,2,8,'#bd936a');
    }else{
      const f=FRUIT[SKU[v.id].fruit],stage=v.growth/f.days;
      if(stage<.53) sprout(c,x,y,stage>.25);
      else{
        const icon=images[f.art],size=stage>=1?35:24;
        sprout(c,x,y,1);
        if(icon.complete&&icon.naturalWidth)c.drawImage(icon,x-size/2,y-size+2,size,size);
        else if(!icon.complete)icon.addEventListener('load',()=>{if(canvas.isConnected)canvas.dispatchEvent(new Event('artready'));},{once:true});
        if(stage>=1){rect(c,x+18,y-26,5,1,'#ffe4a0');rect(c,x+20,y-28,1,5,'#ffe4a0');rect(c,x-19,y-18,2,2,'#ffd47f');}
      }
    }
  }
  if(s.decor){lamp(c,137,135,true);lamp(c,339,165,true);lamp(c,115,93,true);}
}
