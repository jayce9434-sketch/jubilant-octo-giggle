import * as T from './graphics.js'
import {geometry} from './geometry.js'
export function viewport(canvas){
  let renderer,camera,scene,orbit,asset,wire=false,requested=false
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
    renderer.setPixelRatio(Math.min(2,devicePixelRatio))
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=.79
    scene=new T.Scene()
    const pm=new T.PMREMGenerator(renderer),room=new T.RoomEnvironment()
    scene.environment=pm.fromScene(room,.04).texture
    pm.dispose();room.dispose();scene.environmentIntensity=.56
    scene.add(new T.HemisphereLight(0xdbfaff,0x9fa0bc,1.14))
    function light(rgb,x,y,z,p) {
      const l=new T.DirectionalLight(rgb,p)
      l.position.set(x,y,z);scene.add(l)
    }
    light(0xffffff,4,7,5,2.1);light(0x73ffd8,-5,4,-5,3);light(0x9ac7ff,-4,1,4,.81)
    camera=new T.PerspectiveCamera(33,1,.005,300)
    orbit=new T.OrbitControls(camera,canvas)
    orbit.enablePan=false;orbit.addEventListener('change',frame)
    new ResizeObserver(resize).observe(canvas)
  }catch(err){
    console.error(err);canvas.hidden=true
    canvas.parentElement.querySelector('.gpuError').hidden=false
  }
  function frame(){
    if(requested||!renderer)return
    requested=true
    requestAnimationFrame(()=>{requested=false;if(canvas.clientWidth)renderer.render(scene,camera)})
  }
  function resize(){
    if(!renderer||!canvas.clientWidth||!canvas.clientHeight)return
    const aspect=canvas.clientWidth/canvas.clientHeight
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    camera.aspect=aspect;camera.updateProjectionMatrix()
    if(asset)reset()
    frame()
  }
  function reset(){
    if(!renderer||!asset)return
    const s=asset.size,target=new T.Vector3(0,s.y*.5,0)
    const direction=new T.Vector3(.74,.83,1.08).normalize()
    const dist=Math.max((s.x*.79+s.z*.615)/camera.aspect,(s.y*.895+.34*s.x+.35*s.z))*1.93
    orbit.target.copy(target);camera.position.copy(target).addScaledVector(direction,dist)
    orbit.minDistance=dist*.25;orbit.maxDistance=dist*4
    orbit.update();frame()
  }
  function update(spec,keep=false){
    const next=geometry(spec)
    if(asset){
      scene?.remove(asset.group)
      for(const m of asset.group.children){m.geometry.dispose();m.material.dispose()}
    }
    asset=next;asset.group.name='KodeAI'
    scene?.add(asset.group)
    if(!keep)reset()
    mode(wire);frame()
    return asset.count
  }
  function mode(w){wire=w;for(const m of asset.group.children)m.material.wireframe=w;frame()}
  async function glb(){
    const data=await new T.GLTFExporter().parseAsync(asset.group,{binary:true,onlyVisible:false})
    return new Blob([data],{type:'model/gltf-binary'})
  }
  function photo(){
    renderer.render(scene,camera)
    return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  }
  return {update,reset,resize,mode,glb,photo}
}
