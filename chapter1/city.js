import * as THREE from './three.module.js';

// Procedural Nairobi streets. All repeat geometry is batched by primitive, not by shop.
export function makeCity(scene){
  const blocks=[], batches=new Map(), pi=Math.PI;
  const stone=new THREE.MeshLambertMaterial({flatShading:true});
  const groundShade=new THREE.MeshBasicMaterial({
    color:0x221934,opacity:.19,transparent:true,depthWrite:false
  });
  const cube=new THREE.BoxGeometry(), pole=new THREE.CylinderGeometry(.5,.5,1,7),
    disk=new THREE.CylinderGeometry(.5,.5,1,32),
    flare=new THREE.CylinderGeometry(.5,.36,1,32),
    bush=new THREE.IcosahedronGeometry(.5,0),
    shadow=new THREE.CircleGeometry(.5,12).rotateX(-pi/2),
    rectangle=new THREE.PlaneGeometry(1,1).rotateX(-pi/2);
  let seed=53436;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const choose=colors=>colors[Math.floor(rand()*colors.length)];
  const dummy=new THREE.Object3D(), pigment=new THREE.Color();
  // Independent bounds let Three skip entire streets behind the chase camera.
  const cell=n=>Math.max(0,Math.min(3,Math.floor((n+68)/34)));
  function add(g,x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
    let sector=0;
    if(g===cube) sector=Math.max(Math.abs(x),Math.abs(z))>75?16:cell(x)+4*cell(z);
    else if(g===bush) sector=Number(x>0)+2*Number(z>0);
    const key=g.id*32+sector;
    if(!batches.has(key)) batches.set(key,{shape:g,rows:[]});
    batches.get(key).rows.push([x,y,z,w,h,d,c,ry,rz,rx]);
  }
  function box(...args){add(cube,...args)}
  function shade(x,z,w,d,y=.014,angle=0,rect=false){
    add(rect?rectangle:shadow,x,y,z,w,1,d,0xffffff,angle);
  }
  function commit(){
    for(const {shape,rows} of batches.values()){
      const dark=shape===shadow||shape===rectangle;
      const mesh=new THREE.InstancedMesh(shape,dark?groundShade:stone,rows.length);
      for(let i=0;i<rows.length;i++){
        const [x,y,z,w,h,d,c,ry,rz,rx]=rows[i];
        dummy.position.set(x,y,z);
        dummy.scale.set(w,h,d);
        dummy.rotation.set(rx,ry,rz,'YXZ');
        dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);
        if(!dark)mesh.setColorAt(i,pigment.set(c));
      }
      mesh.receiveShadow=!dark;
      mesh.computeBoundingBox();
      mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new THREE.Sphere());
      scene.add(mesh);
    }
  }
  // One repeating, subtly flecked road surface. Lane markings are independent geometry.
  const asphalt=document.createElement('canvas');
  asphalt.width=asphalt.height=384;
  const roadCtx=asphalt.getContext('2d');
  roadCtx.fillStyle='#535a60';
  roadCtx.fillRect(0,0,384,384);
  for(let i=0;i<11000;i++){
    roadCtx.fillStyle=rand()<.5?'#27263832':'#f9f5e814';
    roadCtx.fillRect(rand()*384,rand()*384,1+rand()*2,1+rand()*2);
  }
  const pavement=new THREE.CanvasTexture(asphalt);
  pavement.wrapS=pavement.wrapT=THREE.RepeatWrapping;
  pavement.repeat.set(24,24);
  pavement.colorSpace=THREE.SRGBColorSpace;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(240,240),
    new THREE.MeshLambertMaterial({map:pavement}));
  ground.rotation.x=-pi/2;
  ground.position.y=-.012;
  ground.receiveShadow=true;
  scene.add(ground);
  const roads=[-68,-34,0,34,68], lots=[-51,-17,17,51];
  for(const cross of roads)for(const along of lots)for(const axis of [0,1]){
    function paint(x,z,w,d,c){
      if(axis) box(along+z,0,cross+x,d,.008,w,c);
      else box(cross+x,0,along+z,w,.008,d,c);
    }
    for(const sign of [-1,1]){
      paint(sign*6.45,0,.095,20,0xd9b158);
      for(let i=-6;i<=6;i+=4) paint(sign*3.2,i,.115,1.75,0xe0d6b9);
      paint(sign*.105,0,.09,14.8,0xebb24c);
      for(let k=-5;k<=5;k++)paint(k*1.06,sign*8.72,.56,1.96,0xe8dfc7);
      paint(sign*3.18,sign*7.2,5.6,.23,0xede6d2);
    }
  }

  // The sign texture is a local atlas. Each shop front uses one quad from it.
  const artwork=document.createElement('canvas');
  artwork.width=2048;artwork.height=2048;
  const ctx=artwork.getContext('2d'), labels=new Map(), xyz=[],uv=[],idx=[];
  function sign(x,y,z,w,h,angle,str,bg,fg='#fff1c9'){
    const key=[str,bg,fg].join('|');
    let i=labels.get(key);
    if(i===undefined){
      i=labels.size;
      labels.set(key,i);
      ctx.save();
      ctx.translate((i%4)*512,(i>>2)*80);
      ctx.fillStyle=bg;ctx.fillRect(0,0,512,80);
      ctx.fillStyle=fg;ctx.fillRect(8,6,496,2);ctx.fillRect(8,72,496,2);
      ctx.font='900 51px Arial, sans-serif';ctx.textAlign='center';
      ctx.textBaseline='middle';ctx.fillText(str,256,43,475);
      ctx.restore();
    }
    const l=(i%4)*.25+.001,r=l+.248,t=1-((i>>2)*80+2)/2048,b=t-76/2048;
    const ax=Math.cos(angle)*w/2,az=-Math.sin(angle)*w/2,n=xyz.length/3;
    xyz.push(x-ax,y-h/2,z-az,x+ax,y-h/2,z+az,x+ax,y+h/2,z+az,x-ax,y+h/2,z-az);
    uv.push(l,b,r,b,r,t,l,t);
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  function finishSigns(){
    const tex=new THREE.CanvasTexture(artwork);
    tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    scene.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex})));
  }
  const petrol=['#146464','#bb4834','#17415c','#b35826','#72436d','#29784e'];
  const shopNames=['SOKO LA JIJI','KARIBU CAFE','UHURU PRINT','CITY TAILORS','KAZI MOTORS',
    'NAIROBI NEWS','VITABU','SIMU CENTRE','SAFARI HOTEL','MAMA MBOGA','HARAKA TAXI',
    'EASTLANDS','JUA KALI','AFYA CHEMIST','KILIMO FRUITS','SAVANNA TOURS',
    'ZURI TEXTILES','KENYA COFFEE','KIBANDA','BIASHARA','NYAMA CHOMA','JAMBO RADIO',
    'RIFT VALLEY TEA','SOKO FRESH','KENYATTA AVE','MOI AVENUE'];
  const glass=[0x21505d,0x22404f,0x437580,0x2e5261,0x567986];
  const stoneColors=[0xe3af7d,0xe5d3ab,0xc47c55,0xecc084,0xeca176,0xcac8ac,0xe5b07a];
  const cream=0xf8dba4,iron=0x28434c;
  function acacia(x,z,size){
    const H=2.9*size;
    add(pole,x,H*.47,z,.29,H,.29,0x68483c,0,-.11);
    for(const s of [-1,1]) add(pole,x+s*.51*size,H*.82,z,.155,H*.66,.165,0x60483c,0,-s*.68);
    const leaf=choose([[0x326047,0x4e8050,0x80a64b],[0x325e48,0x618445,0x94b752],
      [0x294e45,0x3f714b,0x749948],[0x493960,0x8661a0,0xb580c1]]);
    for(let j=0;j<7;j++){
      const angle=j*2.39996;
      const rad=j===0?0:1.15+rand()*.42;
      const y=H+size*(j===0?.98:rand()*.82);
      const tx=x+Math.cos(angle)*rad*size,tz=z+Math.sin(angle)*rad*size;
      add(bush,tx,y,tz,3.55*size,1.95*size,2.85*size,leaf[j%2],angle);
      add(bush,tx+.12,y+.45*size,tz-.12,3.25*size,1.35*size,2.9*size,leaf[1+j%2],angle);
    }
    shade(x-1.85*size,z+1.65*size,5.9*size,3.75*size,.016,.56);
    shade(x,z,1,.8,.087);
  }
  function lamp(x,z,s){
    const color=0x254452;
    add(pole,x,2.72,z,.104,5.3,.104,color);
    add(pole,x,.42,z,.22,.8,.22,color);
    add(pole,x+s*.56,5.56,z,.087,1.28,.085,color,0,-s*1.18);
    box(x+s*1.43,5.78,z,.95,.18,.37,color);
    box(x+s*1.48,5.67,z,.79,.07,.29,0xffe6a6);
    // Kenya's colors on street banners
    box(x+s*.39,4.28,z,.74,1.72,.055,0xf3eccf);
    for(let j=0;j<3;j++)box(x+s*.39,4.84-j*.56,z,.74,.47,.07,[0x202b33,0xb63128,0x1d7853][j]);
  }

  function shopFront(x,z,ang,stories,accent,variant){
    const nx=Math.sin(ang),nz=Math.cos(ang);
    // Coordinates relative to the front wall, facing the street.
    function local(offset,y,depth,w,h,d,c,tilt=0){
      box(x+(8+depth)*nx+offset*nz,y,z+(8+depth)*nz-offset*nx,w,h,d,c,ang,0,tilt);
    }
    function label(offset,y,depth,w,h,str,bg){
      sign(x+(8+depth)*nx+offset*nz,y,z+(8+depth)*nz-offset*nx,w,h,ang,str,bg);
    }
    local(0,1.6,.035,15.95,3.12,.1,0x214455);
    for(let j=0;j<8;j++) {
      const a=(j-3.5)*1.96;
      local(a,1.62,.10,1.82,1.97,.068,choose(glass));
      local(a,2.15,.142,1.8,.065,.04,iron);
      local(a,.36,.12,1.95,.55,.15,accent);
    }
    for(const j of [-7.88,-3.96,0,3.96,7.88])local(j,1.66,.18,.25,3.3,.36,cream);
    for(const s of [-1,1]){
      const garage=x===17&&z===17&&nx<-.9&&s===-1;
      const market=x===-17&&z===17&&nx>.9&&s===1;
      const id=(variant+(s<0?0:1))%shopNames.length;
      const name=garage?"TONY'S GARAGE":market?'CITY MARKET':shopNames[id];
      const color=garage?'#9b3425':market?'#135952':petrol[id%petrol.length];
      local(s*3.98,3.36,.17,7.93,.96,.38,iron);
      label(s*3.98,3.36,.373,7.81,.94,name,color);
      if(garage){
        local(s*3.98,1.47,.36,6.95,2.8,.2,iron);
        for(let j=0;j<12;j++)local(s*3.98,.25+j*.215,.48,6.74,.196,.06,0x657c7d);
      } else if(market||id%3!==1){
        for(let j=0;j<10;j++){
          const c=j%2?0xffdfa5:color;
          local(s*3.98+(j-4.5)*.751,2.68,.78,.754,.074,1.49,c,.275);
          local(s*3.98+(j-4.5)*.751,2.37,1.49,.751,.238,.073,c);
        }
        if(market||id%4===0){
          for(let j=-2;j<=2;j++){
            local(s*3.98+j*1.26,.48,.73,1.18,.84,.69,0xa16035);
            local(s*3.98+j*1.26,.76,.75,1.23,.18,.73,0xe3a363);
            for(let k=-1;k<=1;k++)local(s*3.98+j*1.26+k*.32,.96,.77,.31,.23,.4,
              [0xe09126,0x9aaa32,0xd34d2f,0xe3ab39,0x71933f][j+2]);
          }
        }
      }
    }
    // Upper storey rhythm, lintels, recesses and sun shades.
    for(let j=0;j<stories;j++){
      const y=5.35+3.15*j;
      if(variant%2) local(0,y,.04,15.66,1.86,.11,iron);
      for(let k=0;k<6;k++){
        const dx=(k-2.5)*2.56;
        local(dx,y,.115,2.06,1.63,.1,choose(glass));
        if(j<3) local(dx,y,.19,.075,1.65,.075,cream);
      }
      local(0,y+.91,.18,15.98,.16,.5,cream);
      local(0,y-.94,.13,15.98,.2,.29,accent);
    }
    for(let k=-3;k<=3;k++){
      if(variant%2===0||Math.abs(k)===3) local(k*2.56,3.83+1.575*stories,.12,.24,stories*3.15,.31,cream);
    }
  }
  let id=0;
  for(const x of lots)for(const z of lots){
    const near=Math.abs(x)===17&&Math.abs(z)===17;
    const stories=near?(z>0?1:x<0?2:3):(1+Math.floor(rand()*5));
    const height=3.96+stories*3.15;
    const facade=choose(stoneColors),accent=choose([0xab533a,0xdd8150,0x487878,0xc48242]);
    blocks.push({x,z,w:16,d:16});
    box(x,.027,z,20,.096,20,0xc9b397);
    // Warm curb in alternating light and charcoal strips.
    for(let j=0;j<10;j++)for(const s of [-1,1]){
      const color=j%2?0x374444:0xeddbaf;
      box(x-9+2*j,.036,z+s*9.94,1.99,.105,.16,color);
      box(x+s*9.94,.036,z-9+2*j,.16,.105,1.99,color);
    }
    box(x,height/2,z,16,height,16,facade);
    box(x,height,z,16.46,.31,16.46,cream);
    box(x,height+.28,z,15.86,.33,15.86,accent);
    box(x,height+.9,z,7,1.8,5,facade);
    box(x,height+1.82,z,7.38,.23,5.38,cream);
    add(pole,x+4,height+1.38,z+3,2.15,2.16,2.15,iron);
    add(pole,x+4,height+2.49,z+3,2.28,.19,2.28,0x586b6a);
    if(id%3===0){
      add(pole,x-3,height+3.65,z,.084,4.21,.084,iron);
      box(x-3,height+5.58,z,1.76,.086,.082,iron);
    }
    for(let side=0;side<4;side++){
      shopFront(x,z,side*pi/2,stories,accent,(id*7+side*5)%shopNames.length);
    }
    shade(x-.79,z+.63,18.42,18.45,.083,0,true);
    shade(x-1.9,z+1.7,20,19.65,.018,0,true);
    const side=x<0?1:-1;
    acacia(x+side*8.88,z+7.7,1.09+rand()*.25);
    acacia(x-side*8.88,z-7.9,.97+rand()*.25);
    acacia(x+side*8.89,z-8.57,.79+rand()*.27);
    lamp(x+side*9.73,z-2.4,side);
    lamp(x-side*9.73,z+3.1,-side);
    id++;
  }

  // Signs above the canopy orient the player on the return journey.
  function rooftop(x,y,z,name,color){
    for(const offset of [-3.7,3.7])box(x+offset,y-.76,z,.14,2.08,.24,iron);
    box(x,y,z,10.2,1.97,.38,iron);
    sign(x,y,z+.21,9.95,1.82,0,name,color);
  }
  rooftop(-14.86,11.97,-9.52,'NAIROBI  •  CBD','#10605c');
  rooftop(14.4,8.85,24.57,"TONY'S GARAGE",'#973022');
  rooftop(-14.4,8.85,24.57,'CITY MARKET','#15655b');
  // KICC-inspired terracotta tower, circular rooftop and low plenary hall.
  const tx=6,tz=-86;
  function ring(y,d,h,c){add(disk,tx,y,tz,d,h,d,c);}
  ring(17.18,8.53,34.36,0xa85b37);
  for(let j=0;j<24;j++){
    const y=1.52+j*1.35;
    ring(y,8.62,.62,0x34505a);
    ring(y+.43,8.85,.22,0xd78146);
  }
  for(let j=0;j<24;j++){
    const a=2*pi*j/24;
    box(tx+4.32*Math.sin(a),17,tz+4.32*Math.cos(a),.16,33.84,.21,0xd98c52,a);
  }
  box(tx+3.42,17.61,tz+.5,2.65,35.22,3.46,0xbc7244);
  ring(33.78,9.29,.86,0xe09a64);
  ring(34.65,8.14,1.08,0x573c33);
  add(flare,tx,35.87,tz,13.2,2.13,13.2,0xbf7346);
  ring(37.08,13.28,.37,0xe7ac71);
  ring(37.78,12.91,1.07,0x295064);
  ring(38.49,14.03,.52,0xd68550);
  ring(38.84,14.38,.19,0xf2bd7e);
  for(let j=0;j<25;j++){
    const a=2*pi*j/25;
    box(tx+6.47*Math.sin(a),37.72,tz+6.47*Math.cos(a),.13,1.16,.15,0xe9b06f,a);
  }
  add(pole,tx-3,40.73,tz,.11,3.96,.11,iron);
  for(let j=0;j<3;j++)box(tx-2.05,42.46-j*.33,tz,1.9,.32,.09,[0x22282f,0xbb422d,0x278553][j]);
  add(disk,tx-13,2.46,tz,12,4.92,12,0xc17b4b);
  add(flare,tx-13,6.17,tz,16,3.08,16,0xe5a56b);
  add(disk,tx-13,7.83,tz,16.45,.29,16.45,0xf1c581);
  add(flare,tx-13,8.82,tz,13.27,1.91,13.27,0xd69c79,0,pi);
  for(let side=0;side<4;side++){
    const a=side*pi/2,nx=Math.sin(a),nz=Math.cos(a);
    for(let j=-7;j<=7;j++){
      const radius=94+rand()*14;
      const x=nx*radius+nz*j*13,z=nz*radius-nx*j*13;
      const h=6+Math.floor(rand()*12)*2;
      const color=choose([0x91a3a3,0xcf9570,0x838d99,0xe2b486,0x81a29c]);
      box(x,h/2,z,10.6,h,11.8,color,a);
      for(let k=4;k<h;k+=3)box(x,k,z,10.81,1.32,11.92,0x526978,a);
      if(j%2)box(x,h+.9,z,6.2,1.8,5.5,color);
    }
    // Close the horizon below the skyline without walling off the avenue.
    for(let j=-7;j<=7;j++){
      const x=nx*81+nz*j*11,z=nz*81-nx*j*11;
      add(bush,x,1.3,z,13,4.68,9,choose([0x546953,0x617b54,0x577757]),a);
      if(j%2===0)acacia(x,z,.9+rand()*.41);
    }
  }
  // Corner boards, poles and compact signal boxes, out of the carriageway.
  for(let u=0;u<4;u++)for(let v=0;v<4;v++){
    const x=lots[u],z=lots[v];
    for(const s of [-1,1]){
      const l=x+s*9.52,b=z+s*9.49;
      add(pole,l,1.86,b,.108,3.65,.108,iron);
      const dir=s===1?0:pi;
      box(l,3.47,b,.47,1.13,.4,0x223642);
      for(let k=0;k<3;k++){
        const on=k===((u+v)%2)*2;
        add(pole,l,3.82-k*.35,b+s*.213,.22,.075,.22,
          !on?0x404848:k===0?0xec583b:0x44df9c,0,0,pi/2);
      }
      box(l-s*1.07,2.61,b,2.25,.42,.105,0x1e443f);
      sign(l-s*1.07,2.61,b+s*.059,2.15,.384,dir,
        ['MOI AVENUE','KOINANGE ST','CITY HALL WAY','KENYATTA AVE'][v],'#15655b');
    }
  }
  finishSigns();
  commit();
  return {blocks};
}
