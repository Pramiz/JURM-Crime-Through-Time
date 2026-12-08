import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {geoEquirectangular,geoPath,geoContains,geoCentroid,geoOrthographic,geoGraticule10,geoDistance} from 'd3-geo';
import {feature} from 'topojson-client';
import topology from 'world-atlas/countries-110m.json';
import {focusMotion,sampleFocus,HOLD_DURATION,TURN_DURATION,ROTATION_DEGREES_PER_SECOND} from './globeMotion';
export const features=feature(topology,topology.objects.countries).features;
const locationFor=(countries,code)=>{const c=countries.find(c=>c.code===code),f=features.find(f=>String(f.id)===String(c?.numeric));return f?geoCentroid(f):null};
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export default function Globe({countries,year,metric,selected,onSelect,values,focusToken,onOpen}){
 const [fallback,setFallback]=useState(false),[spinning,setSpinning]=useState(()=>!reducedMotion()),[localFocus,setLocalFocus]=useState(0);
 const [reduced,setReduced]=useState(reducedMotion);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>{setReduced(media.matches);if(media.matches)setSpinning(false)};media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 const host=useRef(null), state=useRef(null), latest=useRef({}), marker=useRef(null);
 const country=countries.find(c=>c.code===selected), location=locationFor(countries,selected),value=values[selected];
 const choose=code=>{onSelect(code);setLocalFocus(n=>n+1)};
 const positionMarker=(x,y,visible)=>{
  const node=marker.current;if(!node)return;
  node.style.setProperty('--point-x',x+'px');node.style.setProperty('--point-y',y+'px');
  node.classList.toggle('marker-visible',!!visible);
  node.classList.toggle('marker-left',x>(host.current?.clientWidth||0)*.54);
  node.classList.toggle('marker-below',y<95);
 };
 latest.current={countries,year,metric,selected,onSelect:choose,values,spinning,location,positionMarker};
 useEffect(()=>{
  const el=host.current; let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch{setFallback(true);return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,100);camera.position.set(0,0,4.6);
  const globe=new THREE.Group();scene.add(globe);globe.rotation.set(.12,-.55,0);
  const map=document.createElement('canvas');map.width=2048;map.height=1024;const texture=new THREE.CanvasTexture(map);texture.colorSpace=THREE.SRGBColorSpace;
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(1.23,96,64),new THREE.MeshBasicMaterial({map:texture}));globe.add(sphere);
  const wire=new THREE.Mesh(new THREE.SphereGeometry(1.237,36,18),new THREE.MeshBasicMaterial({color:0x8c9aa7,wireframe:true,transparent:true,opacity:.035}));globe.add(wire);
  const halo=new THREE.Mesh(new THREE.SphereGeometry(1.29,64,32),new THREE.MeshBasicMaterial({color:0x9c263e,side:THREE.BackSide,transparent:true,opacity:.14}));globe.add(halo);
  const orbit=new THREE.Mesh(new THREE.TorusGeometry(1.50,.004,8,160),new THREE.MeshBasicMaterial({color:0xd84851,transparent:true,opacity:.62}));orbit.rotation.set(1.15,.32,.17);scene.add(orbit);
  const orbit2=orbit.clone();orbit2.material=orbit.material.clone();orbit2.material.opacity=.22;orbit2.rotation.set(.3,.95,.2);scene.add(orbit2);
  const points=[];for(let i=0;i<160;i++){const a=i*2.39996,b=Math.acos(1-2*(i+.5)/160),r=2.1+(i%7)*.15;points.push(r*Math.sin(b)*Math.cos(a),r*Math.cos(b),r*Math.sin(b)*Math.sin(a))}const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(points,3));scene.add(new THREE.Points(pg,new THREE.PointsMaterial({color:0x9ca8bb,size:.009,transparent:true,opacity:.45})));
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  let drag=null, moved=false, frame=0, motion=null, holdUntil=0,lastTime=0;const rc=new THREE.Raycaster();const pos=new THREE.Vector2();
  const down=e=>{motion=null;drag={x:e.clientX,y:e.clientY};moved=false;renderer.domElement.setPointerCapture(e.pointerId)};
  const move=e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;globe.rotation.y+=dx*.008;globe.rotation.x=Math.max(-1.2,Math.min(1.2,globe.rotation.x+dy*.008));drag={x:e.clientX,y:e.clientY}};
  const up=e=>{if(!moved&&drag){let r=renderer.domElement.getBoundingClientRect();pos.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);rc.setFromCamera(pos,camera);const hit=rc.intersectObject(sphere)[0];if(hit){const lon=hit.uv.x*360-180,lat=hit.uv.y*180-90;const f=features.find(f=>geoContains(f,[lon,lat]));const c=latest.current.countries.find(c=>String(c.numeric)===String(f?.id));if(c)latest.current.onSelect(c.code)}}drag=null;holdUntil=performance.now()+850};
  const wheel=e=>{if(!e.ctrlKey)return;e.preventDefault();camera.position.z=Math.max(3.4,Math.min(7,camera.position.z+e.deltaY*.004))};
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',()=>drag=null);renderer.domElement.addEventListener('wheel',wheel,{passive:false});
  const focus=coords=>{if(!coords)return;const [lon,lat]=coords,target=[-lon*Math.PI/180-Math.PI/2,lat*Math.PI/180];drag=null;if(reducedMotion()){globe.rotation.y=target[0];globe.rotation.x=target[1];motion=null;return}motion=focusMotion([globe.rotation.y,globe.rotation.x],target,performance.now(),2*Math.PI);holdUntil=0};
  state.current={map,texture,globe,camera,focus};
  const point=new THREE.Vector3(),world=new THREE.Vector3(),projected=new THREE.Vector3();
  const loop=now=>{frame=requestAnimationFrame(loop);const dt=Math.min(.05,(now-(lastTime||now))/1000);lastTime=now;const prefs=reducedMotion();
   if(!drag){if(motion){const result=sampleFocus(motion,prefs?motion.start+TURN_DURATION:now);globe.rotation.y=result.angles[0];globe.rotation.x=result.angles[1];if(result.done){motion=null;holdUntil=now+HOLD_DURATION}}else if(!prefs&&latest.current.spinning&&now>=holdUntil){globe.rotation.y=(globe.rotation.y+dt*ROTATION_DEGREES_PER_SECOND*Math.PI/180)%(2*Math.PI);globe.rotation.x*=Math.exp(-dt*.50)}}
   if(!prefs){orbit.rotation.z+=dt*.12;orbit2.rotation.y+=dt*.06}
   renderer.render(scene,camera);
   if(latest.current.location){const [lon,lat]=latest.current.location.map(v=>v*Math.PI/180);point.set(Math.cos(lat)*Math.cos(lon),Math.sin(lat),-Math.cos(lat)*Math.sin(lon)).multiplyScalar(1.24);world.copy(point).applyMatrix4(globe.matrixWorld);projected.copy(world).project(camera);const facing=world.dot(camera.position)-world.lengthSq()>0.22;latest.current.positionMarker((projected.x+1)*el.clientWidth/2,(1-projected.y)*el.clientHeight/2,facing&&Math.abs(projected.x)<.96&&Math.abs(projected.y)<.95)}else latest.current.positionMarker(0,0,false)
  };frame=requestAnimationFrame(loop);
  return()=>{cancelAnimationFrame(frame);ro.disconnect();renderer.dispose();texture.dispose();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.domElement.remove();state.current=null}
 },[]);
 useEffect(()=>{let s=state.current;if(!s)return;const ctx=s.map.getContext('2d'),w=s.map.width,h=s.map.height;ctx.fillStyle='#111e2a';ctx.fillRect(0,0,w,h);const proj=geoEquirectangular().scale(w/(2*Math.PI)).translate([w/2,h/2]);const path=geoPath(proj,ctx);const map=new Map(countries.map(c=>[String(c.numeric),c]));const max=Math.max(1,...Object.values(values).filter(v=>v!=null));for(const f of features){const c=map.get(String(f.id));const v=c?values[c.code]:null;ctx.beginPath();path(f);const t=v==null?0:Math.min(1,Math.sqrt(v/max));ctx.fillStyle=v==null?'#39414b':`rgb(${Math.round(55+185*t)},${Math.round(43+13*t)},${Math.round(53+9*t)})`;if(c?.code===selected)ctx.fillStyle='#f5c37d';ctx.fill();ctx.strokeStyle='#72808c';ctx.lineWidth=.7;ctx.stroke()}s.texture.needsUpdate=true},[countries,values,selected]);
 useEffect(()=>{state.current?.focus(locationFor(countries,selected));marker.current?.classList.remove('marker-visible')},[selected,focusToken,localFocus]);
 return <div className="globe" ref={host} aria-label="Interactive rotating crime globe. Drag to rotate; select a country to locate it.">
 {fallback?<FallbackGlobe latest={latest} selected={selected} values={values} focusToken={focusToken} localFocus={localFocus}/>:<span className="globefallback">Initializing globe…</span>}
 <div className="globe-toolbar"><div className="globe-locator"><label htmlFor="globe-country">Locate country</label><select id="globe-country" data-lenis-prevent value={country?.code||''} onChange={e=>choose(e.target.value)}><option value="" disabled>Select country</option>{[...countries].sort((a,b)=>a.name.localeCompare(b.name)).map(c=><option value={c.code} key={c.code}>{c.name}</option>)}</select><button type="button" className="globe-target" aria-label="Recenter selected country" title="Recenter selected country" onClick={()=>setLocalFocus(n=>n+1)}>◎</button></div><button className="globe-spin" type="button" aria-pressed={spinning} onClick={()=>setSpinning(s=>!s)} disabled={reduced}>{spinning?'Ⅱ Pause':'▶ Rotate'}</button></div>
 {country&&location&&<div className="globe-marker" ref={marker} key={country.code}><span className="marker-pin" aria-hidden="true"/><span className="marker-stem" aria-hidden="true"/><button className="country-popup" type="button" onClick={()=>onOpen(country.code)}><span className="popup-kicker"><i/> COUNTRY LOCATED · {country.code}</span><strong>{country.name}</strong><small>{year} · {value==null?'No reported record':value.toLocaleString('en-US',{maximumFractionDigits:metric==='rate'?2:0})+(metric==='rate'?' / 100k':' recorded')}</small><span className="popup-action">Open case file →</span></button></div>}
 {country&&!location&&<div className="globe-unmapped"><strong>{country.name}</strong><span>Country boundary unavailable at this map scale.</span><button onClick={()=>onOpen(country.code)}>Open case file</button></div>}
 </div>
}

function FallbackGlobe({latest,selected,values,focusToken,localFocus}){
 const canvas=useRef(null),rotation=useRef([20,-5]),draw=useRef(null), focus=useRef(null);
 useEffect(()=>{const c=canvas.current,ctx=c.getContext('2d');let proj,drag=null,moved=false,raf,motion=null,holdUntil=0,lastTime=0,lastPaint=0;
 const paint=()=>{const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(devicePixelRatio,2);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);const r=Math.min(w,h)*.41,cx=w/2,cy=h/2;
 proj=geoOrthographic().scale(r).translate([cx,cy]).rotate(rotation.current).clipAngle(90);const path=geoPath(proj,ctx);
 ctx.save();ctx.translate(cx,cy);ctx.rotate(-.28);ctx.strokeStyle='#bd4b6166';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,r*1.25,r*.43,0,0,Math.PI*2);ctx.stroke();ctx.rotate(1.2);ctx.strokeStyle='#bd4b6133';ctx.beginPath();ctx.ellipse(0,0,r*1.2,r*.62,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 ctx.save();ctx.shadowColor='#d14b5b66';ctx.shadowBlur=22;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle='#14242e';ctx.fill();ctx.restore();
 const byId=new Map(latest.current.countries.map(x=>[String(x.numeric),x]));const max=Math.max(1,...Object.values(latest.current.values).filter(v=>v!=null));
 ctx.beginPath();path(geoGraticule10());ctx.strokeStyle='#60768c33';ctx.lineWidth=.65;ctx.stroke();
 for(const f of features){const country=byId.get(String(f.id)),v=country?latest.current.values[country.code]:null,t=v==null?0:Math.min(1,Math.sqrt(v/max));ctx.beginPath();path(f);ctx.fillStyle=country?.code===latest.current.selected?'#f5c37d':v==null?'#35424e':`rgb(${Math.round(55+185*t)},${Math.round(43+13*t)},${Math.round(53+9*t)})`;ctx.fill();ctx.strokeStyle='#8c9ba777';ctx.lineWidth=.65;ctx.stroke()}
 const shade=ctx.createRadialGradient(cx-r*.36,cy-r*.32,r*.08,cx,cy,r);shade.addColorStop(0,'transparent');shade.addColorStop(.72,'#050a1000');shade.addColorStop(1,'#080c1477');ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle=shade;ctx.fill();ctx.strokeStyle='#bd6575';ctx.lineWidth=1.5;ctx.stroke();
 if(latest.current.location){const coords=latest.current.location,xy=proj(coords);const facing=geoDistance(coords,[-rotation.current[0],-rotation.current[1]])<Math.PI/2-.1;latest.current.positionMarker(xy[0],xy[1],facing)}else latest.current.positionMarker(0,0,false);
 };
 draw.current=paint;focus.current=coords=>{if(!coords)return;const target=[-coords[0],-coords[1]];drag=null;if(reducedMotion()){rotation.current=target;motion=null;paint()}else{motion=focusMotion(rotation.current,target,performance.now());holdUntil=0}};const ro=new ResizeObserver(paint);ro.observe(c);const down=e=>{motion=null;drag=[e.clientX,e.clientY];moved=false;c.setPointerCapture(e.pointerId)};const move=e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.abs(dx)+Math.abs(dy)>1)moved=true;rotation.current=[rotation.current[0]+dx*.45,Math.max(-85,Math.min(85,rotation.current[1]-dy*.45))];drag=[e.clientX,e.clientY];paint()};const up=e=>{if(drag&&!moved&&proj){const r=c.getBoundingClientRect(),xy=[e.clientX-r.left,e.clientY-r.top];if(Math.hypot(xy[0]-r.width/2,xy[1]-r.height/2)<=Math.min(r.width,r.height)*.41){const coords=proj.invert(xy);if(coords){const f=features.find(f=>geoContains(f,coords)),country=latest.current.countries.find(c=>String(c.numeric)===String(f?.id));if(country)latest.current.onSelect(country.code)}}}drag=null;holdUntil=performance.now()+850};
 c.addEventListener('pointerdown',down);c.addEventListener('pointermove',move);c.addEventListener('pointerup',up);c.addEventListener('pointercancel',()=>drag=null);
 const loop=t=>{const dt=Math.min(.05,(t-(lastTime||t))/1000);lastTime=t;let changed=false,force=false;const prefs=reducedMotion();if(!drag){if(motion){const result=sampleFocus(motion,prefs?motion.start+TURN_DURATION:t);rotation.current=result.angles;changed=true;if(result.done){motion=null;holdUntil=t+HOLD_DURATION;force=true}}else if(!prefs&&latest.current.spinning&&t>=holdUntil){rotation.current[0]=(rotation.current[0]+dt*ROTATION_DEGREES_PER_SECOND)%360;rotation.current[1]*=Math.exp(-dt*.50);changed=true}}if(changed&&(t-lastPaint>30||force)){paint();lastPaint=t}raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);paint();return()=>{cancelAnimationFrame(raf);ro.disconnect();c.removeEventListener('pointerdown',down);c.removeEventListener('pointermove',move);c.removeEventListener('pointerup',up);draw.current=null;focus.current=null}
 },[]);
 useEffect(()=>{draw.current?.()},[values]);
 useEffect(()=>{focus.current?.(latest.current.location)},[selected,focusToken,localFocus]);
 return <canvas ref={canvas} className="fallback-canvas" aria-label="Rotating orthographic globe. Drag to rotate or click a country."/>
}
