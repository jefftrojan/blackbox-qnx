import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse,analyze} from './core.mjs'
const frames=parse(readFileSync(new URL('./examples/rover.pidin',import.meta.url),'utf8'))
const check=s=>analyze(parse(s)[0])
test('one cycle appears, then upstream callers accumulate',()=>{
 assert.deepEqual(frames.map(f=>analyze(f).upstream.size),[0,0,0,2,4])
 assert.deepEqual(frames.map(f=>analyze(f).loops.size),[0,0,2,2,2])
 assert.equal(analyze(frames[4],'103-1').loops.size,0)
 assert.equal(analyze(frames[4],'102-1').loops.size,2)
})
test('RECEIVE channel ID is not a process wait',()=>{
 assert.equal(check('4 1 devc-pty 10r RECEIVE 1\n1 1 a 10r SEND 4').edges.length,1)
})
test('multiple possible workers and missing targets stay unresolved',()=>{
 const a=check('1 1 a 10r SEND 2\n2 1 b 10r REPLY 8\n2 2 b 10r READY')
 assert.deepEqual(a.unresolved,['1-1','2-1'])
})
test('mutex owner pair is distinct from opaque address',()=>{
 const a=check('1 1 a 10r MUTEX 1-2 #1\n1 2 a 10r MUTEX 1-1 #2\n2 1 b 5f MUTEX 0x200')
 assert.equal(a.loops.size,2);assert.deepEqual(a.unresolved,['2-1'])
})
test('bad input and duplicate identities do not fabricate samples',()=>{
 assert.throws(()=>parse('hello'));assert.throws(()=>parse('1 1 a 1r READY\n1 1 a 1r READY'))
 assert.equal(parse('pid tid name prio STATE Blocked\n1 1 a 10r RUNNING\npid tid name prio STATE Blocked\n1 1 a 10r READY').length,2)
})
