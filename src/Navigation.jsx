import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
const items=[['observatory','Observatory'],['rankings','Rankings'],['annual-summary','Year summary'],['casefile','Case files'],['analytics','Analytics'],['underworld','Underworld'],['critical','Critical'],['methodology','Sources']];
export default function Navigation(){
 const nav=useRef(null), [active,setActive]=useState('observatory'), [bounds,setBounds]=useState(null);
 useEffect(()=>{
   let raf=0;
   const update=()=>{raf=0;let current=items[0][0];const header=document.querySelector('header');const threshold=(header?.getBoundingClientRect().height||76)+120;for(const [id] of items){if(document.getElementById(id)?.getBoundingClientRect().top<=threshold)current=id}if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-8)current=items.at(-1)[0];setActive(current)};
   const schedule=()=>{if(!raf)raf=requestAnimationFrame(update)};
   update();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
   return()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);if(raf)cancelAnimationFrame(raf)};
 },[]);
 useLayoutEffect(()=>{
   const root=nav.current;if(!root)return;
   const measure=()=>{const link=root.querySelector('[aria-current="location"]');if(link)setBounds({x:link.offsetLeft,w:link.offsetWidth})};
   measure();const observer=new ResizeObserver(measure);observer.observe(root);for(const link of root.querySelectorAll('a'))observer.observe(link);return()=>observer.disconnect();
 },[active]);
 return <nav className="nav-motion" ref={nav} aria-label="Main sections" data-lenis-prevent>{bounds&&<span className="nav-indicator" aria-hidden="true" style={{width:bounds.w,transform:'translateX('+bounds.x+'px)'}}/>}{items.map(([id,label])=><a key={id} href={'#'+id} className={active===id?'current':''} aria-current={active===id?'location':undefined} onClick={()=>setActive(id)}>{label}</a>)}</nav>
}
