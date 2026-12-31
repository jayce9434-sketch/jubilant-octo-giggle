// Solids in Y-up coordinates. The same indexed-by-material groups are previewed and exported.
import * as T from './graphics.js'
export const presets=['Stag beetle','Ant','Ladybug','Spider','Bee','Cargo crate','Scout UFO','Robot','Crystal','Sword','Pine tree','Mushroom']
export const colors={mint:'#53efbf',green:'#42c575',emerald:'#06ae92',teal:'#0ebbaa',crimson:'#c52048',red:'#ed3840',orange:'#ff7425',gold:'#ffba3d',golden:'#ffba3d',yellow:'#ffe458',white:'#eef6f5',silver:'#b2c5c9',black:'#212935',blue:'#447aff',cyan:'#24dbff',purple:'#8853ed',violet:'#9c6af7',pink:'#ff63aa',brown:'#995533',bronze:'#d88238',gray:'#8b96a8',grey:'#8b96a8',lime:'#beed52'}
export const samples=['#13af99','#ae4b2e','#e81e32','#8652ce','#ffb721','#257aff','#28bebd','#739dc4','#7f56ec','#6375e0','#269963','#f45d38']
export const starter={kind:0,color:samples[0],accent:'#ffa543',detail:1,scale:1}
export function describe(text,old=starter) {
  const s=text.toLowerCase()
  const match=[/beetle|scarab/,/\bants?\b/,/lady ?bug|ladybird/,/spider|arachnid/,/\bbees?\b|bumblebee/,/crate|chest|cargo box/,/ufo|flying saucer|spaceship/,/mech\b|robot|droid/,/crystal|gem\b|\bore\b/,/sword|blade|dagger/,/tree|pine\b/,/mushroom|toadstool/].findIndex(r=>r.test(s))
  const c=s.match(new RegExp('#[a-f0-9]{6}\\b|\\b('+Object.keys(colors).join('|')+')\\b','g'))||[]
  let o=match<0?{...old}:{...starter,kind:match,color:samples[match],accent:[2,4,10,11].includes(match)?'#fff3c3':'#ffad48'}
  if(c.length) {
    const a=colors[c[0]]||c[0],b=colors[c[1]]||c[1]
    if(!b && /light[s]? |trim |detail[s]? |accent[s]? /.test(s.replace(/(lights?|accents?|trim|details?)$/,'$1 '))) o.accent=a
    else {o.color=a;if(b)o.accent=b}
  }
  if(/low.poly|simpler|lightweight/.test(s)) o.detail=0
  if(/detailed|high.poly|more detail|ultra/.test(s)) o.detail=2
  const size=s.match(/(\d+(?:\.\d+)?)\s*x\b/)
  if(size)o.scale=Math.max(.25,Math.min(4,+size[1]))
  else if(/bigger|larger/.test(s))o.scale=Math.min(4,o.scale*1.4)
  else if(/smaller/.test(s))o.scale=Math.max(.25,o.scale*.75)
  return {spec:o,matched:match>=0,edited:JSON.stringify(o)!==JSON.stringify(old)}
}
export function validateRows(rows) {
  const ok=Array.isArray(rows)&&rows.length>0&&rows.length<=40&&rows.every(r=>Array.isArray(r)&&r.length>=8&&r.length<=11&&['box','orb','rod','ring','cone','crystal','capsule'].includes(r[0])&&/^#[a-fA-F0-9]{6}$/.test(r[1])&&r.slice(2).every(x=>Number.isFinite(x)&&Math.abs(x)<=1000)&&r.slice(5,8).every(x=>x>0))
  if(!ok)throw Error('The model returned invalid shapes. Expect 1-40 rows with positive sizes. Try fewer parts.')
  return rows
}
export function geometry(spec) {
  const {kind:k,color:C,accent:A,detail:q}=spec
  const D='#172537',R='#33465a',B='#885632',W='#f2efe0',L='#70fbdf',E='#081522'
  const n=[8,14,24][q], seg=[1,1,2][q], items=new Map(), count={tri:0,solids:0}
  const V=(...v)=>new T.Vector3(...v), pi=Math.PI, both=[-1,1]
  let section='Body'
  function part(g,c,p,rot=[0,0,0],finish='shell') {
    if(g.index) {const h=g.toNonIndexed();g.dispose();g=h}
    g.deleteAttribute('tangent')
    if(rot.isQuaternion)g.applyQuaternion(rot)
    else g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)))
    g.translate(...p)
    const name=[section,c,finish].join('_'),tri=g.attributes.position.count/3
    if(!items.has(name))items.set(name,[])
    let groups=items.get(name),last=groups.at(-1)
    if(!last||last.total+tri>19000){last={gs:[],total:0,c,finish,section};groups.push(last)}
    last.gs.push(g);last.total+=tri;count.tri+=tri;count.solids++
  }
  const oval=(c,p,dim,r,fx,t=n)=>part(new T.SphereGeometry(1,t,Math.max(5,Math.round(t*.65))).scale(...dim),c,p,r,fx)
  const ball=(c,p,v,fx)=>oval(c,p,[v,v,v],undefined,fx,Math.max(n-4,7))
  const box=(c,p,dim,r,b=.08,fx)=>part(b?new T.RoundedBoxGeometry(...dim,seg,Math.min(...dim,.5)*b):new T.BoxGeometry(...dim),c,p,r,fx)
  const rod=(c,p,r1,r2,len,rot,fx,sides=n)=>part(new T.CylinderGeometry(r1,r2,len,sides),c,p,rot,fx)
  function link(c,start,end,r1,r2=r1,fx,sides=n) {
    const a=V(...start),b=V(...end),v=b.clone().sub(a)
    rod(c,a.lerp(b,.5).toArray(),r2,r1,v.length(),new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()),fx,sides)
  }
  const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  const ring=(c,p,r,t,rot=[pi/2,0,0],fx)=>part(new T.TorusGeometry(r,t,[5,7,11][q],n*2),c,p,rot,fx)
  function chain(c,pts,r,fx) {
    for(let i=1;i<pts.length;i++) {
      link(c,pts[i-1],pts[i],r[i-1],r[i],fx)
      if(i<pts.length-1)ball(c,pts[i],r[i],fx)
    }
  }
  function radial(num,fn) {for(let i=0;i<num;i++){let a=2*pi*i/num;fn(Math.sin(a),Math.cos(a),a,i)}}
  if(k===-1){
    const rows=validateRows(spec.rows)
    for(const [shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0] of rows) {
      const tint=color===rows[0][1]?C:color===rows[1]?.[1]?A:color
      const p=[x,y,z],r=[rx,ry,rz].map(a=>a*pi/180)
      if(shape==='box')box(tint,p,[w,h,d],r,.14)
      if(shape==='orb')oval(tint,p,[w/2,h/2,d/2],r)
      if(shape==='rod'||shape==='cone')part(new T.CylinderGeometry(shape==='cone'?.01:.5,.5,1,n).scale(w,h,d),tint,p,r)
      if(shape==='ring')part(new T.TorusGeometry(.41,.09,8,n*2).scale(w,h,d/.18),tint,p,r)
      if(shape==='crystal')part(new T.IcosahedronGeometry(.5,0).scale(w,h,d),tint,p,r)
      if(shape==='capsule')part(new T.CapsuleGeometry(.5,1,4,n).scale(w,h/2,d),tint,p,r)
    }
  } else if(k<5) {
    const stag=k===0,ant=k===1,lady=k===2,spider=k===3,bee=k===4
    const back=ant?-.98:-.69
    oval(D,[0,1.04,back],[ant?.74:1,.69,ant?1.02:1.25])
    oval(ant?C:D,[0,1,.48],[ant?.51:.84,.6,.83])
    if(ant)oval(C,[0,1.1,back],[.77,.72,1.04])
    if(spider)oval(C,[0,1.34,back],[1.03,.88,1.23])
    if(bee){
      for(let i=0;i<7;i++) {
        const size=Math.sqrt(1-((i-3)*.28)**2)
        oval(i%2===0?C:D,[0,1.18,-1.65+i*.31],[1.02*size,.85*size,.37])
      }
      link(D,[0,1.1,-1.74],[0,1.18,-2.4],.23,.008)
    }
    if(stag||lady) {
      section='Carapace'
      // Two domed wing cases with an inset center seam.
      for(const s of both) {
        const g=new T.SphereGeometry(1,n*2,n)
        const pos=g.attributes.position
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
          pos.setXYZ(i,s*.025+(s*x<0?x*.017:x*1.12),y*(y>0?.89:.42),z*1.36)
        }
        g.computeVertexNormals()
        part(g,C,[0,1.24,-.73],undefined,'paint')
        const shell=(ang,z,offset=0)=>[s*(.025+Math.sin(ang)*Math.cos(z)*(1.12+offset)),1.24+Math.cos(ang)*Math.cos(z)*(.89+offset),-.73+Math.sin(z)*1.36]
        for (const a of lady?[.36,.96]:[.15,.92,1.35]){
          if(lady){
            for(const t of [-.6,.14,.66])ball(E,shell(a,t,-.06),.159)
          } else {
            const pts=Array.from({length:n},(_,i)=>shell(a,-1.23+2.15*i/(n-1),.003))
            for(let i=1;i<n;i++)link(a===.92?R:a>1?A:D,pts[i-1],pts[i],a===.92?.012:.022,undefined,'metal',6)
          }
        }
        if(stag)for(let i=0;i<6;i++) {
          const t=-.75+i*.235
          link(A,shell(.29,t),shell(.49,t+.042),.024,.027,'metal',7)
          ball(L,shell(1.18,t),.038,'light')
        }
      }
      oval(C,[0,1.39,.53],[.935,.665,.7],undefined,'paint')
      for(const s of both) {
        oval(A,[s*.77,1.42,.68],[.18,.39,.43],[0,0,-s*.48],'metal')
        oval(D,[s*.81,1.41,.7],[.17,.33,.38],[0,0,-s*.48])
        for(let i=0;i<3;i++)box(L,[s*.96,1.43,.56+i*.125],[.052,.22,.053],[.24,0,-s*.45],.28,'light')
      }
    }
    section='Head'
    const hz=spider?.95:1.36
    oval(ant?C:D,[0,1.15,hz],[.71,.54,.61])
    oval(C,[0,1.405,hz],[.71,.385,.59],undefined,'paint')
    for (const s of both){
      const p=[s*.49,1.23,hz+.392]
      oval(E,p,[.255,.262,.185],[0,s*.55,0])
      oval(A,[p[0]+s*.039,p[1]+.008,p[2]+.046],[.214,.2,.179],[0,s*.55,0],'light')
      oval(W,[s*.57,1.32,hz+.576],[.052,.048,.027],undefined,'light')
      if(spider) for(let j=0;j<3;j++)ball(A,[s*(.115+j*.136),1.49-Math.abs(j)*.02,hz+.499-j*.028],.073,'light')
      if(!spider){
        const a=[s*.38,1.59,hz+.2],b=[s*.92,2.04,hz+.36],c=[s*1.32,2.07,hz+.94]
        chain(R,[a,b,c],[.075,.042,.024],'metal')
        ball(D,a,.114);ball(A,b,.062,'metal')
        oval(A,c,[.081,.076,.168],[0,s*.47,0],'light')
      }
      if(stag){
        const base=[s*.395,1.02,1.73],j=[s*.72,1,2.21],tip=[s*.54,1.26,2.72]
        chain(D,[base,j,tip,[s*.19,1.49,2.93]],[.222,.163,.102,.008],'metal')
        link(A,lerp(base,j,.26),lerp(base,j,.44),.222,.207,'metal')
        for(let t of [0,.48])link(A,lerp(j,tip,t),[s*(.35-.14*t),1.11+.24*t,2.39+.57*t],.127,.012,'metal')
      }else link(R,[s*.24,.96,hz+.34],[s*.134,.64,hz+.78],.149,.013)
      if(bee){
        oval('#b0f7eb',[s*1.04,2.05,-.26],[.55,.105,1.39],[.36,-s*.7,s*.22],'pearl')
        oval(A,[s*.88,1.91,-.65],[.39,.085,1.03],[.4,-s*.44,s*.15])
      }
    }
    for(const s of both)for(let i=0;i<(spider?4:3);i++){
      section=(s<0?'Left':'Right')+'Legs'
      const f=i-(spider?1.5:1), z=.05+f*.68, length=spider?1.3:1
      const a=[s*(ant?.42:.63),1,z],b=[s*(1.34-.16*Math.abs(f))*length,1.25,z+f*.51]
      const c=[s*(1.79-.13*Math.abs(f))*length,.21,z+f*.83],d=[s*(2-.07*Math.abs(f))*length,.083,z+f*1.08]
      link(D,a,b,.158,.126); link(ant?C:R,lerp(a,b,.23),lerp(a,b,.81),.185,.165,'metal',8)
      link(A,lerp(a,b,.64),lerp(a,b,.719),.181,.18,'metal',8)
      ball(D,b,.189)
      link(A,b,[b[0]+s*.19,b[1],b[2]],.12,.121,'metal')
      link(E,[b[0]+s*.182,b[1],b[2]],[b[0]+s*.21,b[1],b[2]],.076,.076)
      link(D,b,c,.148,.077)
      link(C,lerp(b,c,.139),lerp(b,c,.7),.161,.105,'paint',8)
      ball(R,c,.105)
      link(D,c,d,.118,.073);ball(D,d,.073)
      if(q===2)for(let j=0;j<3;j++){
        const point=lerp(b,c,.25+j*.14)
        link(B,point,[point[0]+s*.22,point[1]+.07,point[2]],.062,.006)
      }
    }
  } else if(k===5) {
    box(D,[0,1.13,0],[3,2.15,2.16],undefined,.4)
    for(const s of both){
      box(C,[0,1.11,s*1.06],[2.62,1.51,.17],undefined,.25)
      box(R,[0,1.12,s*1.158],[1.39,.94,.108],undefined,.26)
      for(let i=-2;i<=2;i++)box(i===0?L:E,[i*.215,1.11,s*1.216],[.103,.536,.051],[0,0,-.28],.23,i===0?'light':'shell')
      for(let a of both){
        box(B,[s*1.24,1.19,a*1.07],[.26,2.22,.332])
        for(let y of [.37,1.83])ball(A,[s*1.24,y,a*1.235],.066,'metal')
      }
      for(let i=0;i<4;i++)box(C,[s*1.49,.497+i*.413,0],[.13,.33,1.8],undefined,.15)
      box(A,[s*1.2,.133,0],[.5,.266,2.42],undefined,.4,'metal')
    }
    section='Lid';box(R,[0,2.258,0],[3.29,.39,2.41],undefined,.34)
    for(let i=-3;i<=3;i++)box(C,[i*.43,2.47,0],[.37,.127,2.17],undefined,.26)
    for(const s of both)box(A,[s*1.26,2.32,0],[.284,.54,2.46],undefined,.29,'metal')
  } else if(k===6) {
    oval(R,[0,1.16,0],[2.08,.42,2.08],undefined,'metal',n*2)
    oval(C,[0,1.59,0],[1.17,.91,1.17],undefined,'paint',n*2)
    ring(A,[0,1.588,0],1.15,.084,undefined,'metal')
    ring(L,[0,1.16,0],2.07,.052,undefined,'light')
    rod(D,[0,.817,0],1.13,.61,.37)
    ring(L,[0,.65,0],.55,.052,undefined,'light')
    radial(16,(x,z,a)=>{box(D,[x*1.663,1.391,z*1.663],[.4,.21,.28],[0,a,0],.4);box(A,[x*1.744,1.459,z*1.744],[.26,.127,.173],[0,a,0],.35,'light')})
    radial(3,(x,z)=>{link(R,[x,.99,z],[x*1.43,.11,z*1.43],.111,.075);rod(D,[x*1.43,.09,z*1.43],.17,.25,.18)})
  } else if(k===7) {
    box(C,[0,1.51,0],[1.52,1.39,1.1],undefined,.5,'paint')
    box(D,[0,1.56,.53],[.94,.618,.254],undefined,.45)
    for(let i=-1;i<=1;i++)box(A,[i*.241,1.56,.664],[.111,.354,.068],[0,0,-.23],.24,'light')
    for(const s of both){
      link(R,[s*.44,1.31,0],[s*.52,.35,0],.24,.19)
      box(D,[s*.51,.233,.1],[.756,.466,.979],undefined,.33)
      ball(D,[s*.88,1.93,0],.315);rod(C,[s*1.014,1.51,0],.32,.26,.72,[0,0,s*.22])
      ball(R,[s*1.11,1.09,0],.288)
    }
    section='Head';rod(R,[0,2.24,0],.39,.42,.4)
    box(C,[0,2.969,0],[2,1.41,1.35],undefined,.63,'paint')
    box(E,[0,2.969,.52],[1.77,1.023,.51],undefined,.6)
    for(const s of both) {
      oval(L,[s*.394,3.01,.779],[.118,.221,.045],undefined,'light')
      link(A,[s*.963,2.99,0],[s*1.203,2.99,0],.369,.318,'metal')
    }
    link(D,[0,3.55,0],[.21,4.15,0],.067,.065);ball(A,[.21,4.15,0],.165,'light')
  } else if(k===8){
    rod(D,[0,.235,0],1.04,1.28,.47,undefined,'shell',8)
    ring(A,[0,.296,0],1.16,.044,undefined,'light')
    radial(7,(x,z,a,i)=>{
      const v=i%2?.8:1.1
      link(i%2?C:A,[x*.49,.35,z*.49],[x*1.01,v,z*1.01],.29,.17,'paint',5)
      link(C,[x*1.01,v,z*1.01],[x*1.23,v+.44,z*1.23],.17,.002,'paint',5)
    })
    rod(C,[0,1.39,0],.741,.456,1.969,undefined,'paint',6)
    rod(C,[0,2.862,0],.002,.741,.977,undefined,'paint',6)
  } else if(k===9) {
    rod(D,[0,.88,0],.129,.135,1.39)
    for(let i=0;i<7;i++)ring(B,[0,.321+i*.179,0],.135,.025)
    ball(A,[0,.178,0],.209,'metal')
    for(const s of both) {
      link(A,[0,1.54,0],[s*.82,1.789,0],.18,.087,'metal',6)
      link(C,[s*.69,1.75,0],[s*.88,2.107,0],.141,.009,'paint',5)
    }
    box(A,[0,1.641,0],[.53,.53,.36],[0,0,pi/4],.22,'metal')
    ball(C,[0,1.647,.139],.209,'paint')
    section='Blade'
    part(new T.CylinderGeometry(.28,.41,2.93,4).scale(1,1,.382),C,[0,3.268,0],undefined,'paint')
    part(new T.CylinderGeometry(.001,.28,.754,4).scale(1,1,.382),C,[0,5.11,0],undefined,'paint')
    for(const s of both)link(L,[0,1.98,s*.15],[0,4.763,s*.11],.033,.023,'light')
  } else if(k===10) {
    rod(B,[0,.82,0],.19,.36,1.64,undefined,'shell',9)
    for(let i=0;i<4;i++) {
      const r=1.45-.284*i,y=1.819+i*.716
      rod(C,[0,y,0],.016,r,2-i*.13,[0,i*.39,0],'shell',11)
      radial(9,(x,z,a)=>oval(i===3?C:'#19645b',[x*r*.68,y-.65,z*r*.68],[r*.246,.41,r*.343],[0,a,0]))
    }
  } else {
    rod(W,[0,.86,0],.276,.52,1.72)
    oval(W,[0,1.64,0],[1.24,.35,1.24])
    oval(C,[0,1.93,0],[1.34,.886,1.34],undefined,'paint',n*2)
    radial(9,(x,z,a,i)=>oval(A,[x*1.049,2.437,z*1.049],[.161,.078,.221],[.7,a,0],'shell'))
    radial(5,(x,z)=>ball(A,[x*.53,2.66,z*.53],.138))
    radial(6,(x,z)=>oval('#26aa71',[x*.57,.155,z*.57],[.246,.149,.269]))
  }
  const group=new T.Group()
  for(const groups of items.values())for(const {gs,c,section,finish} of groups) {
    const geo=T.mergeGeometries(gs,false)
    gs.forEach(g=>g.dispose())
    const mat=new T.MeshStandardMaterial({color:c,metalness:finish==='metal'?.67:finish==='paint'?.42:.21,roughness:finish==='paint'?.255:.41,emissive:finish==='light'?c:0,emissiveIntensity:finish==='light'?.56:1})
    const m=new T.Mesh(geo,mat);m.name=section+'_'+group.children.length
    group.add(m)
  }
  const bb=new T.Box3().setFromObject(group),center=bb.getCenter(V()),size=bb.getSize(V())
  const unit=spec.scale*4/Math.max(...size.toArray())
  for(const obj of group.children) {
    obj.geometry.translate(-center.x,-bb.min.y,-center.z)
    obj.geometry.scale(unit,unit,unit)
  }
  return {group,count:{...count,parts:group.children.length},size:size.multiplyScalar(unit)}
}

// Let a local model pick semantic parts. Place them with geometric constraints so
// tiny models don't have to guess precise dimensions or do coordinate arithmetic.
export function placeParts(plan,prompt) {
  if(!Array.isArray(plan)||!plan.length)throw Error('Empty shape plan.')
  const s=prompt.toLowerCase()
  const requested=s.match(new RegExp('#[0-9a-f]{6}\\b|\\b('+Object.keys(colors).join('|')+'|brass)\\b','g'))||[]
  const paint=x=>x==='brass'?'#d79e42':colors[x]||x
  const [,base,,c,prop]=plan[0]
  const main=paint(requested[0]||c)
  const accent=paint(requested[1]||plan.find(x=>x[3]!==c)?.[3]||'gold')
  const dims={large:[2.4,2.3,2.4],thin:[.66,2.8,.66],round:[2,2,2],small:[1.5,1.5,1.5],wide:[3,1.25,2.2],tall:[1.65,3,1.65]}
  const [w,h,d]=dims[prop]||dims.round
  const list=[[base,main,0,0,0,w,h,d]]
  const put=(shape,color,...v)=>list.push([shape,color,...v.map(n=>+n.toFixed(4))])
  const used=new Set(),features=new Map()
  for(let [label,shape,place,tone,size] of plan.slice(1)){
    if(/handle|grip/i.test(label))place='handle'
    if(/leg|feet/i.test(label))place='feet'
    if(/eye/i.test(label))place='eyes'
    if(!features.has(place))features.set(place,[shape,paint(tone),size])
  }
  if(/handle|grip/.test(s))features.set('handle',['ring',accent,'large'])
  if(/lantern|lamp/.test(s)){
    features.set('top',['cone',accent,'wide'])
    features.set('base',['rod',accent,'wide'])
    features.set('rim',['rod',accent,'wide'])
    features.set('sides',['rod',accent,'tall'])
  }
  const f=features.get('top'),cap=f?(f[2]==='tall'?.49:f[2]==='thin'?.075:.23)*h:0
  for(let [place,[shape,tint,size]] of features){
    if(used.has(place))continue
    used.add(place)
    const col=tint===main&&['base','rim','handle','band','feet'].includes(place)?accent:tint
    const t=size==='thin'?.09:size==='large'?.34:size==='small'?.14:.24
    const wide=size==='wide'?1.13:size==='small'?.51:1
    switch(place){
      case 'top':put(shape,col,0,h*.45+cap*.43,0,w*wide,cap,d*wide);break
      case 'base':put(shape,col,0,-h*.47,0,w*wide,h*.18,d*wide);break
      case 'crown':put(shape,col,0,h*.48+cap*.72,0,w*.36,h*t,d*.36);break
      case 'feet':
        for(const x of [-1,1])for(const z of [-1,1])put(shape,col,x*w*.29,-h*.55,z*d*.26,w*.16,h*.48,d*.16)
        break
      case 'eyes':
        for(const x of [-1,1])put(shape,col,x*w*.186,h*.11,d*.45,w*.153,h*.144,d*.153)
        break
      case 'sides':
        for(const x of [-1,1])put(shape,col,x*w*.486,0,0,w*.159,h*(size==='tall'?1:.6),d*.189)
        break
      case 'front':case 'back':
        put(shape,col,0,0,(place==='front'?1:-1)*d*.483,w*.58,h*.55,d*t)
        break
      case 'rim':case 'band':
        put('ring',col,0,place==='rim'?h*.378:0,0,w*1.125,d*1.125,h*.094,90,0,0);break
      case 'handle':
        put('ring',col,0,h*.57+cap*.67,0,w*.62,h*.39,Math.min(w,d)*.09)
        break
    }
  }
  return validateRows(list)
}
