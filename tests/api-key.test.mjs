import test from 'node:test';
import assert from 'node:assert/strict';
import {createApiKeyManagerController,parseApiKeyMetadata} from '../packages/runtime/dist/api-key.js';
import {HttpError} from '../packages/runtime/dist/http.js';
const value='FAKE_UNIT_TEST_ONE_TIME_VALUE';
const row=(extra={})=>({id:'demo-1',name:'示例',prefix:'FAKE',permissionIds:['demo.read'],createdAt:null,expiresAt:null,lastUsedAt:null,status:'active',...extra});
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const tick=async()=>{await Promise.resolve();await Promise.resolve();};
const make=(overrides={})=>createApiKeyManagerController({canCreate:true,canRevoke:key=>key.status==='active',permissions:[{id:'demo.read',label:'读取'},{id:'demo.disabled',label:'禁用',disabled:true}],expiryOptions:[{id:'host.never',label:'宿主声明：无到期'}],defaultExpiryId:'host.never',adapter:{list:async()=>[row()],create:async()=>({metadata:row(),secret:value}),revoke:async()=>{}},...overrides});
test('API key metadata is a strict immutable allowlist, with null and unknown preserved',()=>{
 const parsed=parseApiKeyMetadata(row({status:null,prefix:null,secret:value,token:value,privateBody:value}));assert.equal(parsed.status,null);assert.equal(parsed.prefix,null);assert.equal(parsed.createdAt,null);assert.ok(Object.isFrozen(parsed));assert.ok(Object.isFrozen(parsed.permissionIds));assert.ok(!JSON.stringify(parsed).includes(value));
 for(const extra of [{status:'guessed'},{permissionIds:'read'},{createdAt:undefined},{prefix:undefined},{id:''}])assert.throws(()=>parseApiKeyMetadata(row(extra)),TypeError);
 assert.equal(parseApiKeyMetadata(row({status:'unknown',permissionIds:['host.legacy']})).permissionIds[0],'host.legacy');
});
test('API key configuration requires host expiry and permission declarations',()=>{
 assert.throws(()=>make({defaultExpiryId:'invented'}),TypeError);assert.throws(()=>make({permissions:[{id:'x',label:'x'},{id:'x',label:'x'}]}),TypeError);assert.throws(()=>make({defaultPermissionIds:['demo.disabled']}),TypeError);assert.throws(()=>make({defaultPermissionIds:['demo.read','demo.read']}),TypeError);assert.throws(()=>make({adapter:{}}),TypeError);
 const manager=make({canCreate:false});manager.openCreate();assert.equal(manager.getState().phase,'closed');assert.equal(manager.canRevoke(row({status:null})),false);assert.equal(make({canRevoke:()=>true}).canRevoke(row({status:null})),true);assert.equal(make({canRevoke:()=>true}).canRevoke(row({status:'revoked'})),false);
});
test('list failures retain public metadata, discard raw errors and do not repeat automatically',async()=>{
 let calls=0,fail=false;const manager=make({adapter:{list:async()=>{calls++;if(fail)throw new Error(value);return [row({secret:value})];},create:async()=>({metadata:row(),secret:value}),revoke:async()=>{}}});manager.subscribe(()=>{throw Error('observer');});await manager.refresh();fail=true;await manager.refresh();assert.equal(calls,2);assert.equal(manager.getState().rows.length,1);assert.ok(manager.getState().listError);assert.ok(!JSON.stringify(manager.getState()).includes(value));assert.equal(manager.readSecret(),null);
});
test('cancelled/replaced metadata reads settle locally and ignore late callbacks',async()=>{
 const first=deferred(),second=deferred();let calls=0;const manager=make({adapter:{list:()=>++calls===1?first.promise:second.promise,create:async()=>({metadata:row(),secret:value}),revoke:async()=>{}}});const a=manager.refresh();await tick();const b=manager.refresh();await a;second.resolve([row({name:'new'})]);await b;first.resolve([row({name:'old',secret:value})]);await tick();assert.equal(manager.getState().rows[0].name,'new');const c=manager.refresh();manager.cancelList();await c;assert.equal(manager.getState().listBusy,false);manager.destroy();assert.equal(manager.getState().rows.length,0);
});
test('creation validates host choices and sends only the explicitly selected draft',async()=>{
 const invalid=make({validateCreate:()=>({permissions:undefined,secret:value})});invalid.openCreate();invalid.setDraft({name:'New',permissionIds:['unknown']});await invalid.submitCreate();assert.ok(invalid.getState().fieldErrors.permissions);assert.ok(!JSON.stringify(invalid.getState()).includes(value));
 let draft,calls=0;const manager=make({validateCreate:input=>input.name==='blocked'?{name:'Host validation'}:undefined,adapter:{list:async()=>[],create:async input=>{calls++;draft=input;return {metadata:row(),secret:value};},revoke:async()=>{}}});manager.openCreate();await manager.submitCreate();assert.ok(manager.getState().fieldErrors.name);assert.equal(calls,0);manager.setDraft({name:'blocked'});await manager.submitCreate();assert.equal(manager.getState().fieldErrors.name,'Host validation');manager.setDraft({name:'Allowed',permissionIds:['unknown']});await manager.submitCreate();assert.ok(manager.getState().fieldErrors.permissions);manager.setDraft({permissionIds:['demo.read'],expiryId:'invented'});await manager.submitCreate();assert.ok(manager.getState().fieldErrors.expiry);manager.setDraft({name:'  Allowed  ',expiryId:'host.never'});await manager.submitCreate();assert.deepEqual(draft,{name:'Allowed',permissionIds:['demo.read'],expiryId:'host.never'});assert.equal(calls,1);
});
test('creation blocks duplicate submissions and isolates the one-time value from snapshots',async()=>{
 const held=deferred();let calls=0;const manager=make({adapter:{list:async()=>[],create:()=>{calls++;return held.promise;},revoke:async()=>{}}});manager.openCreate();manager.setDraft({name:'New'});const a=manager.submitCreate();await manager.submitCreate();await tick();assert.equal(calls,1);held.resolve({metadata:row({secret:value,token:value}),secret:value});await a;assert.equal(manager.getState().phase,'result');assert.equal(manager.readSecret(),value);assert.ok(!JSON.stringify(manager.getState()).includes(value));assert.equal(manager.getState().copyStatus,'idle');manager.close();assert.equal(manager.readSecret(),null);manager.openCreate();assert.equal(manager.readSecret(),null);assert.equal(manager.getState().draft.name,'');
});
test('creation failure or invalid result remains visible, never fakes success or auto-replays',async()=>{
 for(const result of [()=>{throw Error(value);},()=>({metadata:row({prefix:undefined}),secret:value}),()=>({metadata:row(),secret:''})]){let calls=0;const manager=make({adapter:{list:async()=>[],create:async()=>{calls++;return result();},revoke:async()=>{}}});manager.openCreate();manager.setDraft({name:'New'});await manager.submitCreate();assert.equal(calls,1);assert.equal(manager.getState().phase,'create');assert.ok(manager.getState().actionError);assert.ok(!JSON.stringify(manager.getState()).includes(value));assert.equal(manager.readSecret(),null);assert.equal(manager.getState().rows.length,0);}
});
test('closing a pending write aborts local waiting and late one-time values never revive the closed dialog',async()=>{
 const old=deferred(),current=deferred();let calls=0,signal;const manager=make({adapter:{list:async()=>[],create:(_draft,context)=>{signal=context.signal;return ++calls===1?old.promise:current.promise;},revoke:async()=>{}}});manager.openCreate();manager.setDraft({name:'Old'});const a=manager.submitCreate();await tick();manager.close();assert.equal(signal.aborted,true);await a;manager.openCreate();manager.setDraft({name:'New'});const b=manager.submitCreate();await tick();assert.equal(calls,2);old.resolve({metadata:row({name:'Old'}),secret:value});await tick();assert.equal(manager.readSecret(),null);assert.equal(manager.getState().draft.name,'New');current.resolve({metadata:row({name:'New'}),secret:'FAKE_CURRENT_VALUE'});await b;assert.equal(manager.readSecret(),'FAKE_CURRENT_VALUE');assert.equal(manager.getState().resultMetadata.name,'New');manager.destroy();assert.equal(manager.readSecret(),null);
});
test('an uncertain creation lists once, ends busy, and requires an explicit user retry',async()=>{
 let lists=0,writes=0;const manager=make({adapter:{list:async()=>{lists++;return [row({name:'Created on server'})];},create:async()=>{writes++;if(writes===1)throw new HttpError('timeout');return {metadata:row({name:'Retried explicitly'}),secret:'FAKE_RETRIED_VALUE'};},revoke:async()=>{}}});manager.openCreate();manager.setDraft({name:'Requested key'});await manager.submitCreate();assert.equal(writes,1);assert.equal(lists,1);assert.equal(manager.getState().actionBusy,false);assert.equal(manager.getState().phase,'create');assert.equal(manager.getState().actionError,manager.labels.createError);assert.equal(manager.getState().rows[0].name,'Created on server');assert.equal(manager.readSecret(),null);await manager.submitCreate();assert.equal(writes,2);assert.equal(lists,1);assert.equal(manager.getState().phase,'result');assert.equal(manager.readSecret(),'FAKE_RETRIED_VALUE');manager.destroy();
});
test('a verification list arriving after a newer dialog and write cannot replace fresh metadata',async()=>{
 const late=deferred(),entered=deferred();let reads=0,writes=0;const manager=make({adapter:{list:async()=>{if(++reads===2){entered.resolve();return late.promise;}return [row({name:'Initial'})];},create:async()=>{if(++writes===1)throw new HttpError('timeout');return {metadata:row({name:'New result'}),secret:'FAKE_NEW_RESULT'};},revoke:async()=>{}}});await manager.refresh();manager.openCreate();manager.setDraft({name:'First'});const first=manager.submitCreate();await entered.promise;manager.close();await first;manager.openCreate();manager.setDraft({name:'Second'});await manager.submitCreate();assert.equal(manager.getState().resultMetadata.name,'New result');late.resolve([row({name:'Late stale list'})]);await tick();assert.equal(manager.getState().resultMetadata.name,'New result');assert.equal(manager.getState().rows.some(key=>key.name==='Late stale list'),false);assert.equal(writes,2);manager.destroy();
});
test('an update retry uses the latest row version returned by the single verification list',async()=>{
 let current=row({version:'1',enabled:true,capabilities:{update:true,revoke:true,deleteRecord:true}}),updates=0;const manager=make({adapter:{list:async()=>[current],create:async()=>({metadata:current,secret:value}),update:async(key,draft)=>{updates++;assert.equal(key.version,updates===1?'1':'2');if(updates===1){current=row({version:'2',name:'Updated remotely',enabled:true,capabilities:{update:true,revoke:true,deleteRecord:true}});throw new HttpError('timeout');}current=row({version:'3',name:draft.name,permissionIds:draft.permissionIds,enabled:draft.enabled,capabilities:{update:true,revoke:true,deleteRecord:true}});return current;},revoke:async()=>{}}});await manager.refresh();manager.openUpdate(current.id);manager.setUpdateDraft({name:'Explicit retry',enabled:false});await manager.submitUpdate();assert.equal(manager.getState().actionBusy,false);assert.equal(manager.getState().phase,'update');assert.equal(manager.getState().updateTarget.version,'2');await manager.submitUpdate();assert.equal(updates,2);assert.equal(manager.getState().phase,'closed');assert.equal(manager.getState().rows[0].version,'3');assert.equal(manager.getState().rows[0].enabled,false);manager.destroy();
});
test('copy is explicit, failure is safe, and closing/destroying drops references and late feedback',async()=>{
 const manager=make();manager.openCreate();manager.setDraft({name:'New'});await manager.submitCreate();let writes=0;assert.equal(writes,0);await manager.copySecret(async text=>{writes++;assert.equal(text,value);throw Error(value);});assert.equal(writes,1);assert.equal(manager.getState().copyStatus,'error');assert.ok(!JSON.stringify(manager.getState()).includes(value));const held=deferred(),copy=manager.copySecret(()=>{writes++;return held.promise;});await manager.copySecret(async()=>{writes++;});assert.equal(writes,2);manager.close();held.resolve();await copy;assert.equal(manager.getState().copyStatus,'idle');assert.equal(manager.readSecret(),null);manager.subscribe(()=>manager.openCreate());manager.destroy();assert.equal(manager.getState().phase,'closed');assert.equal(manager.readSecret(),null);await manager.refresh();manager.openCreate();assert.equal(manager.getState().phase,'closed');
});
test('a revoke result cannot close a newer session opened by its subscriber',async()=>{
 const manager=make();await manager.refresh();manager.openRevoke('demo-1');let reopened=false;
 manager.subscribe(()=>{if(!reopened&&manager.getState().rows[0]?.status==='revoked'){reopened=true;manager.close();manager.openCreate();manager.setDraft({name:'New user session'});}});
 await manager.confirmRevoke();assert.equal(reopened,true);assert.equal(manager.getState().rows[0].status,'revoked');assert.equal(manager.getState().phase,'create');assert.equal(manager.getState().draft.name,'New user session');manager.destroy();
});
test('API key subscription rebinding is deferred to the next notification',()=>{
 const manager=make();let count=0,off=()=>{};const listener=()=>{count++;off();if(count<8)off=manager.subscribe(listener);};off=manager.subscribe(listener);
 manager.openCreate();assert.equal(count,1);manager.setDraft({name:'New'});assert.equal(count,2);off();manager.destroy();
});

test('live presentation retains rows, dialog drafts, authority and the transient secret without IO',async()=>{
 let calls=0;const manager=make({confirmationLabel:'Confirm permissions',adapter:{list:async()=>{calls++;return [row()];},create:async()=>{calls++;return {metadata:row(),secret:value};},revoke:async()=>{calls++;}}});
 await manager.refresh();manager.openCreate();manager.setDraft({name:'draft stays',permissionIds:['demo.read'],confirmed:true});
 const before=manager.getState(),options=manager.options;let changes=0;manager.subscribe(()=>changes++);
 const presentation={labels:{name:'名称',create:'创建'},permissions:[{id:'demo.read',label:'读取信息',description:'说明'}],expiryOptions:[{id:'host.never',label:'永久有效'}],confirmationLabel:'确认权限'};
 manager.updatePresentation(presentation);
 assert.equal(manager.labels.name,'名称');assert.equal(manager.options.permissions[0].label,'读取信息');assert.equal(manager.options.permissions[1].disabled,true);assert.equal(manager.options.adapter,options.adapter);
 assert.equal(manager.getState().draft,before.draft);assert.equal(manager.getState().rows,before.rows);assert.equal(manager.getState().phase,'create');assert.equal(calls,1);
 manager.updatePresentation(presentation);assert.equal(changes,1,'identical text does not loop');
 assert.throws(()=>manager.updatePresentation({permissions:[{id:'invented',label:'bad'}]}),TypeError);assert.equal(manager.options.permissions[0].label,'读取信息');
 await manager.submitCreate();assert.equal(manager.readSecret(),value);const result=manager.getState();manager.updatePresentation({labels:{name:'Name'}});
 assert.equal(manager.readSecret(),value);assert.equal(manager.getState().resultMetadata,result.resultMetadata);assert.equal(calls,2);manager.destroy();
});
test('live presentation updates existing validation and list errors without submitting',async()=>{
 let nameError='Host invalid name',reads=0;const manager=make({validateCreate:()=>({name:nameError}),adapter:{list:async()=>{reads++;throw Error('private');},create:async()=>{throw Error('must not submit');},revoke:async()=>{}}});
 await manager.refresh();manager.openCreate();await manager.submitCreate();
 manager.updatePresentation({labels:{nameRequired:'名称必填',listError:'列表读取失败'}});assert.equal(manager.getState().fieldErrors.name,'名称必填');assert.equal(manager.getState().listError,'列表读取失败');
 manager.setDraft({name:'custom invalid'});await manager.submitCreate();nameError='宿主名称无效';manager.updatePresentation({labels:{create:'创建'}});
 assert.equal(manager.getState().fieldErrors.name,'宿主名称无效');assert.equal(reads,1);manager.destroy();
});
test('an inflight write uses the latest localized failure and is never replayed',async()=>{
 const pending=deferred();let creates=0,reads=0;const manager=make({adapter:{list:async()=>{reads++;return [];},create:()=>{creates++;return pending.promise;},revoke:async()=>{}}});
 manager.openCreate();manager.setDraft({name:'pending'});const draft=manager.getState().draft,writing=manager.submitCreate();await tick();
 manager.updatePresentation({labels:{createError:'创建结果尚未确认'}});assert.equal(manager.getState().actionBusy,true);assert.equal(manager.getState().draft.name,draft.name);
 pending.reject(Error('private transport failure'));await writing;assert.equal(manager.getState().actionError,'创建结果尚未确认');assert.equal(creates,1);assert.equal(reads,1);
 manager.updatePresentation({labels:{createError:'Creation remains unconfirmed'}});assert.equal(manager.getState().actionError,'Creation remains unconfirmed');assert.equal(creates,1);assert.equal(reads,1);manager.destroy();
});
