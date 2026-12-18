"use strict";
// Scene code from the Night Shift page (everything above its browser player),
// run headless to dump the character buffer for each frame.
const W=224,H=68,aspect=13/7, duration=10, N=W*H;
const palette=[
  '#050913','#101d33','#192b47','#233c5b','#315275','#426c92','#628cb3','#8eb6d2',
  '#bcdcea','#edf9ff','#ffffff','#795038','#c76430','#ff8734','#ffb854','#ffe398',
  '#fffbdc','#ff4932','#a83332','#384156','#73839b','#d5e2ee','#1c1926','#ffedbf'
];
const pixels=new Uint16Array(N), depth=new Float32Array(N);
const {sin,cos,floor,ceil,abs,sqrt,min,max,PI,exp,pow}=Math, TAU=PI*2;
function ink(c,ch){return (c<<8)|ch.charCodeAt(0)}
function mod(x,n){return x-n*floor(x/n)}
function sat(x){return max(0,min(1,x))}
function ease(x){x=sat(x);return x*x*(3-2*x)}
function rnd(x,y=0){
  let v=Math.imul(x,374761393)+Math.imul(y,668265263);
  v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296;
}
function noise(x,y){
  const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j);
  return (rnd(i,j)*(1-u)+rnd(i+1,j)*u)*(1-v)+(rnd(i,j+1)*(1-u)+rnd(i+1,j+1)*u)*v;
}
function mark(x,y,c,ch){
  x=Math.round(x);y=Math.round(y);
  if(x>=0&&x<W&&y>=0&&y<H)pixels[y*W+x]=ink(c,ch);
}
function stroke(x,y,u,v,c,ch){
  const n=ceil(max(abs(u-x),abs(v-y)))||1;
  for(let i=0;i<=n;i++)mark(x+(u-x)*i/n,y+(v-y)*i/n,c,ch);
}
function landscape(pan){
  const mx=49+pan*.26,my=10.6;
  for(let x=0;x<W;x++){
    const k=x-pan*.26;
    const ridge=19+4*sin(k*.054+2)+3*noise(k*.054,5)+1.3*noise(k*.17,2);
    const near=21+3*sin((x-pan)*.044)+4*noise((x-pan)*.057,2);
    for(let y=0;y<=32;y++){
      const i=y*W+x, h=rnd(floor(k),y);
      let a=32;
      const r=Math.hypot(x-mx,(y-my)*aspect);
      if(r<12.7){
        let cr=noise(k*.28,y*.55)+.35*noise(k*.5,y);
        a=ink(r>12?14:cr>.89?14:cr>.61?15:23,cr>.98?'%':cr>.65?'#':'@');
      }else if(h<.011&&y<16)a=ink(h<.002?8:6,h<.001?'+':'.');
      else if(r<27&&h<(27-r)*.029)a=ink(r<16?11:19,'.');
      const cloud=noise((x-pan*.48)*.039,y*.64+7)+.3*noise(x*.17,y);
      if(y>6&&cloud>1.01)a=ink(r<16?11:3,h>.45?'-':'_');
      if(y>=ridge)a=ink(y-ridge<.85?5:3, y-ridge<1?'/':h>.48?'^':'.');
      if(y>=near)a=ink(h>.92?5:2,h>.65?'%':'/');
      if(y>22&&y<29&&h<.113)a=ink(h<.02?15:h<.05?13:7,h<.045?'=':'.');
      pixels[i]=a;
    }
  }
}
function pine(x,y,size,seed,tint){
  const h=ceil(size);
  if(x+h<0||x-h>=W)return;
  for(let j=0;j<h;j++){
    const width=(.45+j*.41)*(1-.37*mod(j/h*4,1))*(.78+.46*rnd(j,seed));
    for(let q=-floor(width);q<=width;q++){
      const r=rnd(seed+q,j);
      if(r<.17&&q)continue;
      mark(x+q,y-h+j,tint+(r>.71?1:0),q===0?'|':r>.45?'#':q<0?'/':'\\');
    }
  }
}
function drawFrame(time){
  const t=time*TAU/duration;
  const bend=cos(t-.28), drift=Math.tanh(1.72*bend), slip=abs(drift);
  const pan=23*sin(t-.3), run=144*time/duration-3*sin(2*t);
  const yaw=drift*1.03+.05*sin(3*t), cs=cos(yaw), sn=sin(yaw);
  const eye=1.6+.19*sin(t+.5)+.1*cos(2*t), horizon=23-1.4*sin(t);
  const lens=260, distance=9.1+.71*cos(2*t+2.2)+.54*sin(t);
  const offset=.68*sin(t+.75), cx=W/2+offset*lens/distance;
  const project=(x,y,z)=>[cx+x*lens/(distance-z),horizon+(eye-y)*lens/(aspect*(distance-z)),distance-z];
  const road=s=>.22*drift*s+.016*bend*s*abs(s)/(1+abs(s)/40)-.97*sin(t-.6);
  const width=4.75;
  landscape(pan);
  // Distant tree lines, followed by the roadside trees passing in perspective.
  for(let j=0;j<68;j++){
    let x=mod(j*4+pan+13,272)-24;
    pine(x,30,3+(4+4*abs(x-112)/112)*rnd(j,9),j,1);
  }
  for(let j=42;j>=-2;j--){
    let s=j*2.4+mod(run,2.4), id=mod(j-floor(run/2.4),60);
    for(let side of [-1,1]){
      let [x,y]=project(road(s)+side*(width+1.8+rnd(id,side)*2),0,-s);
      pine(x,y,min(8+24*pow(abs(x-112)/112,4), (2.5+4*rnd(id,8))*lens/(aspect*(distance+s))),id,2);
    }
  }
  for(let y=ceil(horizon+2);y<H;y++){
    const d=eye*lens/((y-horizon)*aspect), s=d-distance, center=road(s),w=lens/d;
    for(let x=0;x<W;x++){
      let X=(x-cx)/w, lateral=abs(X-center),edge=width-lateral;
      const i=y*W+x, h=rnd(mod(floor((s-run)*6),864),floor(X*17));
      if(edge<0){
        if(y>30)pixels[i]=ink(h>.8?3:1,h>.52?'/':'.');
        continue;
      }
      let a=h<.16?ink(2,'.'):32;
      if(h>.93)a=ink(2,h>.98?'-':',');
      if(abs(edge-.32)<max(.073,.57/w))a=ink(7,'#');
      if(edge<.14)a=ink(mod(s-run,3)<1.5?13:6,'=');
      if(lateral<max(.082,.46/w)&&mod(s-run+1,7.2)<3.8)a=ink(14,'=');
      // Reflect the headlights on the tarmac.
      for(let side of [-1,1]){
        const longitudinal=X*-sn-s*cs-1.81, across=X*cs-s*sn-side*.64;
        if(longitudinal>0&&abs(across)<.48+longitudinal*.36){
          const hot=(1-abs(across)/(.48+longitudinal*.36))*min(1,2/longitudinal);
          if(h<hot*.94)a=ink(hot>.73?15:hot>.42?14:11,h<.08?'=':'-');
        }
      }
      if((X*cs-s*sn)**2/1.32+(-X*sn-s*cs)**2/6.8<1.1)a=32;
      pixels[i]=a;
    }
  }
  for(let side of [-1,1]){
    const rail=(s,h)=>project(road(s)+side*width,h,-s);
    for(let j=47;j>=-4;j--){
      const s=j*1.5+mod(run,1.5), id=mod(j-floor(run/1.5),96);
      let [x,y]=rail(s,.7), [u,v]=rail(s+1.5,.7);
      if((x< -25&&u< -25)||(x>W+25&&u>W+25))continue;
      if(id%2===0){
        const base=rail(s,0)[1];
        stroke(x,y,x,base,5,'|');mark(x,y-1,14,'*');
      }
      stroke(x,y,u,v,7,'=');
      stroke(x,y+1,u,v+1,4,'-');
      if(id%8===0&&s<30){
        let h=max(1,Math.round(lens*.43/(distance+s)/aspect)), mid=rail(s,1.48)[1];
        stroke(x,mid,x,y-1,5,'|');
        for(let k=-h;k<=h;k++)for(let l=-h*1.45;l<=h*1.45;l++){
          let chev=abs(l-side*(abs(k)-h*.5)*1.55)<max(.8,h*.58);
          mark(x+l,mid+k,chev?14:1,chev?(side<0?'>':'<'):'#');
        }
      }
    }
  }
  // Billows originate at each rear contact patch and linger on the previous path.
  for(let j=38;j>=0;j--){
    let age=j/38, past=t-age*.85, dir=Math.tanh(1.72*cos(past-.28)), power=ease((abs(dir)-.21)*1.6);
    if(!power)continue;
    for(let side of [-1,1]){
      const s=1.35*cs+age*12-side*.82*sn;
      const x0=side*.82*cs+1.35*sn+dir*age*(8+sin(4*past))+age*.65*sin(8*past+side);
      let [x,y,d]=project(x0,.05+age*(1.12+.51*sin(13*past+side)),-s);
      let r=(.26+age*(1.94+sin(12*past)*.52))*lens/d;
      for(let b=max(0,ceil(y-r/aspect));b<=min(H-1,y+r/aspect);b++)
        for(let a=max(0,ceil(x-r));a<=min(W-1,x+r);a++){
          if(b>y+(.1+age*1.45)*lens/(aspect*d))continue;
          const R=((a-x)**2+((b-y)*aspect)**2)/(r*r);
          if(R>1)continue;
          let fog=(1-R+.94*(noise((a-x)*.081+6*sin(past),(b-y)*.16+side*11+6*cos(past))-.5))*power*(1-age);
          let k=rnd(a,b);
          if(fog<.116+.13*k)continue;
          let level=min(6,floor(fog*8+k));
          pixels[b*W+a]=ink(3+level,'.:~o*%#'[level]);
        }
    }
  }
  // Project local vehicle coordinates. A reciprocal depth buffer resolves overlapping panels.
  depth.fill(0);
  const roll=.027*drift, bounce=.012*sin(37*t);
  function car([x,y,z]){
    return project(cs*x-sn*z,y+roll*x+bounce,sn*x+cs*z);
  }
  function tri(a,b,c,color){
    let [ax,ay,az]=a,[bx,by,bz]=b,[dx,dy,dz]=c;
    const det=(by-dy)*(ax-dx)+(dx-bx)*(ay-dy);
    if(abs(det)<1e-6)return;
    const x0=max(0,ceil(min(ax,bx,dx))), x1=min(W-1,floor(max(ax,bx,dx)));
    for(let y=max(0,ceil(min(ay,by,dy)));y<=min(H-1,max(ay,by,dy));y++)
      for(let x=x0;x<=x1;x++){
        const u=((by-dy)*(x-dx)+(dx-bx)*(y-dy))/det;
        const v=((dy-ay)*(x-dx)+(ax-dx)*(y-dy))/det, w=1-u-v;
        if(min(u,v,w)<-.00001)continue;
        const i=y*W+x, z=u/az+v/bz+w/dz;
        if(z<depth[i]-1e-7)continue;
        depth[i]=z;
        pixels[i]=typeof color==='function'?color(x,y):color;
      }
  }
  function face(col,...points){
    const p=points.map(car);
    for(let i=2;i<p.length;i++)tri(p[0],p[i-1],p[i],col);
  }
  function strip(col,z1,y1,w1,z2,y2,w2){
    face(col,[-w1,y1,z1],[w1,y1,z1],[w2,y2,z2],[-w2,y2,z2]);
  }
  function front(col,x1,x2,y1,y2,z){
    face(col,[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]);
  }
  const pearl=ink(9,'#'),white=ink(10,'@'), blue=ink(7,'#'),shade=ink(6,'%'),
    black=ink(0,' '),line=ink(4,'='),metal=ink(7,'='), amber=ink(13,'#');
  const glass=(x,y)=>{
    const k=mod(x+y*2-pan*.54,55);
    return k<2?ink(6,'/'):k<9||k>51?ink(4,'/'):ink(2,':');
  };
  // Fascia, air intake, front lip, hood and roof
  front(shade,-.91,.91,.13,.62,2.13);
  front(pearl,-.92,.92,.32,.46,2.136);
  front(black,-.86,.86,.477,.6,2.14);
  front(black,-.51,.51,.16,.32,2.15);
  front(line,-.43,.43,.193,.275,2.16);
  front(metal,-.94,.94,.105,.16,2.19);
  front(ink(14,'='),-.12,.12,.515,.57,2.17);
  front(ink(21,'#'),-.21,.21,.31,.425,2.18);
  front(ink(2,'-'),-.155,.155,.345,.395,2.19);
  strip(white,2.13,.62,.91,1.96,.68,.918);
  strip(pearl,1.96,.68,.918,.69,.755,.882);
  strip(ink(8,'='),.69,.755,.882,.6,.76,.87);
  strip(glass,.6,.76,.848,-.12,1.287,.676);
  strip(white,-.12,1.287,.685,-.29,1.327,.68);
  front(pearl,-.685,.685,1.25,1.32,-.116);
  strip(pearl,-.29,1.327,.68,-.99,1.30,.658);
  strip(blue,-.99,1.30,.658,-1.84,.784,.862);
  strip(pearl,-1.84,.784,.862,-2.08,.78,.902);
  strip(black,2.09,.14,.88,-2.08,.14,.88);
  // Hood vents
  for(let j=0;j<3;j++){
    let z=1.23+j*.132,y=.755-(z-.69)*.059+.014;
    strip(ink(3,'='),z,y,.334,z+.069,y-.004,.316);
  }
  for(const side of [-1,1]){
    const panel=(col,x, ...zy)=>face(col,...zy.map(([z,y])=>[side*x,y,z]));
    function band(col,x,z1,z2,y1,y2){panel(col,x,[z1,y1],[z2,y1],[z2,y2],[z1,y2])}
    const sideColor=side>0?ink(8,'%'):ink(7,'#');
    // Tapered cabin, split side windows and pillars
    const A=[side*.85,.754,.63],B=[side*.683,1.297,-.125],
      C=[side*.66,1.302,-.995],D=[side*.869,.768,-1.84];
    face(sideColor,A,B,C,D);
    function windowPoint(z,y){return [side*(.88-(y-.76)*.357),y,z]}
    const windowFace=(...p)=>face(glass,...p.map(([z,y])=>windowPoint(z,y)));
    windowFace([.48,.797],[-.16,1.234],[-.74,1.234],[-.74,.797]);
    windowFace([-.815,.797],[-.815,1.234],[-.963,1.226],[-1.54,.797]);
    face(white,A,B,[side*.704,1.257,-.16],[side*.88,.754,.535]);
    face(sideColor,A,D,[side*.92,.68,-2.08],[side*.92,.68,.63]);
    face(sideColor,A,[side*.92,.68,.63],[side*.92,.68,1.96]);
    panel(sideColor,.92,[2.13,.145],[2.13,.62],[1.96,.68],[.63,.682],[-2.08,.686],[-2.08,.178]);
    band(blue,.925,-2.06,2.095,.22,.344);
    band(ink(2,'#'),.929,-2.06,2.104,.397,.497);
    band(amber,.93,-2.06,2.104,.477,.522);
    band(ink(4,'='),.935,-1.85,1.94,.155,.24);
    band(pearl,.941,-1,1,.135,.174);
    band(ink(3,'|'),.934,-.8,-.77,.235,.695);
    band(ink(3,'-'),.936,-.69,-.47,.605,.656);
    band(ink(17,'@'),.938,-2.08,-1.85,.57,.693);
    for(let n=0;n<3;n++){
      let z=.33+n*.146;
      panel(n===2?amber:ink(3,'/'),.938,[z,.324],[z+.085,.324],[z-.085,.61],[z-.17,.61]);
    }
    // Mirror, small wing and pop-up lamps
    band(black,1.055,.25,.47,.77,.871);
    front(blue,side*.848,side*1.105,.782,.898,.478);
    front(pearl,side*.87,side*1.086,.855,.901,.489);
    band(shade,.655,-2,-1.91,.756,.934);
    strip(blue,-1.88,.93,1.005,-2.14,.964,1.005);
    front(ink(4,'='),-.995,.995,.893,.937,-1.874);
    const lo=side*.442,hi=side*.858;
    front(ink(2,'#'),lo,hi,.662,.917,1.917);
    face(blue,[lo,.917,1.917],[hi,.917,1.917],[hi,.72,1.508],[lo,.72,1.508]);
    for(const X of [lo,hi])face(shade,[X,.671,1.917],[X,.917,1.917],[X,.705,1.499]);
    front(ink(16,'@'),side*.484,side*.821,.702,.871,1.927);
    front(ink(14,'='),side*.58,side*.831,.502,.586,2.151);
    front(black,side*.57,side*.86,.18,.308,2.155);
    front(ink(15,'@'),side*.65,side*.784,.21,.283,2.166);
    // Individually steered tires, recessed hubs and rotating alloy spokes
    for(let axle of [-1,1]){
      const steer=axle>0?-.33*drift:0;
      function wheel(a,r,x){
        const z=r*cos(a),dx=(x-.91)*side;
        return [.91*side+dx*cos(steer)-z*sin(steer),.337+r*sin(a),axle*1.359+dx*sin(steer)+z*cos(steer)];
      }
      function disk(col,r,x,n=30){
        const p=[];
        for(let i=0;i<n;i++)p.push(wheel(i*TAU/n,r,x));
        face(col,...p);
      }
      const arch=[];
      for(let i=0;i<=18;i++){
        const a=PI*i/18;
        arch.push([side*.946,.32+.401*sin(a),axle*1.359+.431*cos(a)]);
      }
      face(black,[side*.946,.15,axle*1.359+.431],...arch,[side*.946,.15,axle*1.359-.431]);
      for(let i=0;i<26;i++){
        const a=TAU*i/26,b=a+TAU/26;
        face(ink(2,i%2?':':'/'),wheel(a,.347,.699),wheel(b,.347,.699),wheel(b,.347,.999),wheel(a,.347,.999));
      }
      disk(ink(1,'#'),.348,1);
      disk(ink(8,'@'),.273,1.005);
      disk(ink(2,'.'),.207,1.012);
      for(let j=0;j<6;j++){
        let a=TAU*j/6+run*TAU*67/144;
        face(pearl,wheel(a,.04,1.017),wheel(a+.06,.235,1.017),wheel(a+.42,.235,1.017),wheel(a+.6,.04,1.017));
      }
      disk(ink(14,'@'),.072,1.02,8);
    }
  }
  // Optical streaks through the lit dust
  for(let side of [-1,1]){
    let [x,y,d]=car([side*.65,.787,1.93]);
    for(let b=-3;b<=3;b++)for(let a=-12;a<=12;a++){
      let k=a*a/144+b*b/12;
      if(k>=1)continue;
      const i=Math.round(x+a)+Math.round(y+b)*W;
      if(depth[i]>1/(d-.21))continue;
      if(k<.136)pixels[i]=ink(16,'@');
      else if((pixels[i]>>8)<6&&rnd(a,b)>k*.71)pixels[i]=ink(k<.42?15:14,k<.42?'+':'.');
    }
    for(let i=-18;i<=18;i++){
      let u=Math.round(x+i),v=Math.round(y);
      if(u<0||u>=W||depth[v*W+u]>1/(d-.27))continue;
      if(abs(i)<5)mark(u,v,16,'@');
      else if(i*sn<0||abs(i)<9)mark(u,v,abs(i)<10?15:11,'-');
    }
    mark(x,y,10,'+');
  }
  return pixels;
}

// Dump: node scene.js <frames> <out.bin>  -> header-less Uint16 frames, W*H each.
const fs = require("fs");
const frames = Number(process.argv[2] || 100), out = process.argv[3] || "frames.bin";
const buf = Buffer.alloc(frames * N * 2);
for (let f = 0; f < frames; f++) {
  const px = drawFrame(f * duration / frames);
  Buffer.from(px.buffer, px.byteOffset, px.byteLength).copy(buf, f * N * 2);
}
fs.writeFileSync(out, buf);
fs.writeFileSync(out + ".json", JSON.stringify({W, H, frames, duration, palette}));
console.log(`wrote ${frames} frames of ${W}x${H}`);
