import assert from 'node:assert/strict';
import {focusMotion,sampleFocus,shortestTurn,TURN_DURATION} from '../src/globeMotion.js';
import * as THREE from 'three';
import {geoOrthographic} from 'd3-geo';
assert.equal(shortestTurn(350,10,360),20);
assert.equal(shortestTurn(10,350,360),-20);
const m=focusMotion([350,15],[10,-30],0);
assert.deepEqual(sampleFocus(m,0).angles,[350,15]);
assert.deepEqual(sampleFocus(m,TURN_DURATION).angles,[370,-30]);
assert.equal(sampleFocus(m,TURN_DURATION).done,true);
for(const [lon,lat] of [[10.4,51.1],[-52,-10],[78,22],[85,28],[177,-40]]){
 const a=lon*Math.PI/180,b=lat*Math.PI/180;
 const world=new THREE.Vector3(Math.cos(b)*Math.cos(a),Math.sin(b),-Math.cos(b)*Math.sin(a)).applyEuler(new THREE.Euler(b,-a-Math.PI/2,0));
 assert.ok(Math.abs(world.x)<1e-9&&Math.abs(world.y)<1e-9&&Math.abs(world.z-1)<1e-9);
 const [x,y]=geoOrthographic().rotate([-lon,-lat]).translate([100,100])([lon,lat]);
 assert.ok(Math.abs(x-100)<1e-9&&Math.abs(y-100)<1e-9);
}
console.log('Globe shortest-turn, focus easing and geographic projection checks passed.');
