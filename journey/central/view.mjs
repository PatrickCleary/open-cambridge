import {shareLink,withoutPose,deliverLink,announce,MESSAGES} from './share.mjs'
import {drawSplit,splitPixelRatio,splitValueText} from './split.mjs'
import {addSky} from './environment.mjs'
import {createViewController} from './controller.mjs'
import {badge} from './photo-badge.mjs'
import * as T from '../../viewer/node_modules/three/build/three.module.js'
import {makeWorld} from './world.mjs'
const el=id=>document.getElementById(id),canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.075,400)
scene.background=new T.Color(0xb6d6e7)
scene.fog=new T.FogExp2(0xf8e7cd,.009)
scene.add(new T.HemisphereLight(0xfffaff,0xd6c4bb,1.7))
const sun=new T.DirectionalLight(0xffe4bc,2.3)
sun.position.set(-44,58,36)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-58,right:58,top:58,bottom:-58,near:1,far:170})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.035
scene.add(sun)
addSky(T,scene,{lite:innerWidth<700})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const worlds={now:makeWorld(scene,'now'),then:makeWorld(scene,'then')}
const ctrl=createViewController({era:'then',startT:4/7.75,segment:{a:{east:-4,north:-16.5},b:{east:3.75,north:-16.5}}})
canvas.addEventListener('pointerdown',()=>canvas.focus({preventScroll:true}))
ctrl.attach(canvas,canvas)
let dirty=true,current,comparing=false
for(const k in worlds){
 const fog=scene.fog.clone()
 fog.density=k==='then'?.0065:.009
 worlds[k].userData.fog=fog
}
function setSplit(on){
 comparing=on
 // Turning the split off also clears it from the address, so a reload does not bring it back.
 if(!on&&new URL(location.href).searchParams.has('split')){const u=new URL(location.href);u.searchParams.delete('split');history.replaceState(null,'',u)}
 el('divide').hidden=!on
 el('split').setAttribute('aria-pressed',on)
 current=null
 resize()
 refresh()
}
el('slide').oninput=()=>{
 const v=el('slide').value
 el('divide').style.setProperty('--cut',v+'%')
 el('slide').setAttribute('aria-valuenow',v)
 el('slide').setAttribute('aria-valuetext',splitValueText(v))
 dirty=true
}
el('slide').oninput()
el('slide').onkeydown=e=>e.stopPropagation()
el('split').onclick=()=>setSplit(!comparing)
function refresh(){
 const p=ctrl.getPose()
 if(current!==p.era){
  current=p.era
  scene.fog.density=current==="then"?.0065:.009
  for(const key in worlds){worlds[key].visible=key===current;el(key).setAttribute('aria-pressed',!comparing&&key===current)}
  renderer.shadowMap.needsUpdate=true
 }
 // OC194: the link names the photo's date and direction and how far the view is turned from it.
 const b=badge(p.heading)
 if(el('photo').dataset.ref!==b.ref)el('photo').dataset.ref=b.ref,el('photo').href=b.href
 el('photo').setAttribute('aria-label',b.label)
 el('turn').textContent=ctrl.isCircling()?'Stop':'360°'
 dirty=true
}
ctrl.onChange(refresh)
// T switches era like the era buttons do, so it also leaves the split. Same guards as the controller.
canvas.addEventListener('keydown',e=>{if(comparing&&e.code==='KeyT'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.closest?.('input,textarea,select,[contenteditable]'))setSplit(false)})
for(const k in worlds)el(k).onclick=()=>{if(comparing)setSplit(false);ctrl.setEra(k)}
el('reset').onclick=()=>{const era=ctrl.getEra();ctrl.reset();ctrl.setEra(era)}
el('tower').onclick=()=>{if(comparing)setSplit(false);ctrl.stopCircle();ctrl.setPose({t:0,era:'then',heading:229,pitch:15})}
el('turn').onclick=()=>ctrl.isCircling()?ctrl.stopCircle():ctrl.startCircle()
for(const [id,step] of [['left',-1],['right',1]])el(id).onclick=()=>{
 const p=ctrl.getPose()
 const side=p.heading>90&&p.heading<270?-1:1
 ctrl.stopCircle()
 ctrl.setPose({t:p.t+step*side/ctrl.segmentLength})
}
el('clean').onclick=()=>{
 const clean=document.body.classList.toggle('clean')
 el('clean').textContent=clean?'Show':'Hide'
 el('clean').setAttribute('aria-pressed',clean)
}
const currentLink=()=>shareLink(location.href,{comparing,split:el('slide').value,toShareURL:ctrl.toShareURL})
let noticeTimer
function notice(key){
 clearTimeout(noticeTimer)
 announce(el('status'),MESSAGES[key])
 noticeTimer=setTimeout(()=>announce(el('status'),''),2400)
}
ctrl.onChange((pose,reason)=>{
 if(reason!=='reset')return
 queueMicrotask(()=>{
  const url=currentLink()
  history.replaceState(null,'',ctrl.getEra()==='then'?withoutPose(url):url)
  notice('reset')
 })
})
el('share').onclick=async()=>{
 const url=currentLink()
 history.replaceState(null,'',url)
 const result=await deliverLink(url,{nav:navigator,coarse:matchMedia('(pointer: coarse)').matches})
 if(result==='manual')prompt('Copy link',url)
 notice(result)
}
function resize(){renderer.setPixelRatio(splitPixelRatio(devicePixelRatio,Math.min(innerWidth,innerHeight),comparing));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=true}
addEventListener('resize',resize);resize();ctrl.applyShareURL(location.href);refresh()
addEventListener('hashchange',()=>{ctrl.stopCircle();ctrl.applyShareURL(location.href)})
const cut=new URL(location.href).searchParams.get('split')
if(cut){el('slide').value=cut;el('slide').oninput();setSplit(true)}
let prev=0
renderer.setAnimationLoop(t=>{ctrl.update((t-prev)/1000);prev=t;if(dirty){ctrl.applyToCamera(camera);if(comparing)drawSplit(renderer,scene,camera,worlds,el("slide").value/100);else renderer.render(scene,camera);dirty=false}})
