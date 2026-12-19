import assert from 'node:assert/strict';
import {startMaze,moveMaze,inputSequence,SEQUENCE,LIGHT_START,toggleLights} from './engine.mjs';
let s=startMaze();assert.equal(moveMaze(s,'left'),s);
let todo=[[s,[]]],seen=new Set(),goal;
while(todo.length){const [state,path]=todo.shift(),id=state.position+':'+[...state.crystals].sort();if(seen.has(id))continue;seen.add(id);if(state.won){goal=path;break}for(let d of ['left','right','up','down'])todo.push([moveMaze(state,d),[...path,d]]);}
assert.ok(goal,'maze solvable');for(let d of goal)s=moveMaze(s,d);assert.equal(s.crystals.length,3);assert.equal(s.won,true);assert.equal(moveMaze(s,'left'),s);
assert.equal(inputSequence(0,0).wrong,true);let q=0,hit;for(let i of SEQUENCE){hit=inputSequence(q,i);q=hit.progress;}assert.equal(hit.won,true);assert.notEqual(LIGHT_START,511);assert.equal([0,4,8].reduce(toggleLights,LIGHT_START),511);console.log('PASS maze, walls, all crystals, glyph sequence, lights, reset initial state. Maze solution:',goal.join(' '));
