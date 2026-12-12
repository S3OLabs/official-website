// Run from the repository root. Uses disposable records; never prints credentials.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const zlib=require('node:zlib');
const base='http://localhost:4001/api/v1';
function png(){
 function chunk(type,data){const name=Buffer.from(type),all=Buffer.concat([name,data]);let crc=0xffffffff;for(const byte of all){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}const size=Buffer.alloc(4),end=Buffer.alloc(4);size.writeUInt32BE(data.length);end.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([size,all,end]);}
 const header=Buffer.alloc(13);header.writeUInt32BE(2,0);header.writeUInt32BE(2,4);header[8]=8;header[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(Buffer.from([0,120,40,180,120,40,180,0,120,40,180,120,40,180]))),chunk('IEND',Buffer.alloc(0))]);
}
async function main(){
 const credentials=fs.readFileSync('admin-credentials.local.txt','utf8');
 const email=credentials.match(/Email: (.+)/)[1].trim(),password=credentials.match(/Password: (.+)/)[1].trim();
 for(const path of ['/admin/collections/projects','/admin/collections/blog','/admin/media'])assert.equal((await fetch(base+path)).status,401,path);
 const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:4001'},body:JSON.stringify({email,password})});
 assert.equal(login.status,201,'Login');
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const user=await (await fetch(base+'/auth/me',{headers:{cookie}})).json();
 const headers={cookie,Origin:'http://localhost:4001','x-csrf-token':user.csrfToken};
 const req=(path,method='GET',body,overrides={})=>fetch(base+path,{method,headers:{...headers,...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{}),...overrides},body:body?(body instanceof FormData?body:JSON.stringify(body)):undefined});
 let asset,project,article;const prefix='qa-'+Date.now();let original;
 try{
  assert.equal((await req('/admin/collections/projects','POST',{}, {'x-csrf-token':''})).status,403);
  assert.equal((await req('/admin/collections/projects','POST',{}, {Origin:'https://invalid.example'})).status,403);
  const invalid=new FormData();invalid.append('file',new Blob(['<svg/>'],{type:'image/svg+xml'}),'bad.svg');
  assert.equal((await req('/admin/media','POST',invalid)).status,400,'SVG rejected');
  const fake=new FormData();fake.append('file',new Blob(['not an image'],{type:'image/png'}),'fake.png');
  assert.equal((await req('/admin/media','POST',fake)).status,400,'Fake image rejected');
  const upload=new FormData();upload.append('file',new Blob([png()],{type:'image/png'}),'qa.png');
  const uploaded=await req('/admin/media','POST',upload);assert.equal(uploaded.status,201,await uploaded.clone().text());asset=await uploaded.json();
  const image=await fetch('http://localhost:4001'+asset.url);assert.equal(image.status,200);assert.match(image.headers.get('content-type'),/image\/webp/);assert.equal(Buffer.from(await image.arrayBuffer()).subarray(0,4).toString(),'RIFF');
  const projectBody={slug:prefix,name:'QA project '+prefix,status:'DRAFT',category:'QA category',overview:'Test overview',image:asset.url,url:'https://example.com',technologies:['Next.js','Node.js']};
  const created=await req('/admin/collections/projects','POST',projectBody);assert.equal(created.status,201);project=await created.json();
  assert.equal((await req('/admin/collections/projects','POST',projectBody)).status,409,'Duplicate slug');
  assert.equal((await fetch(base+'/content/projects/'+prefix)).status,404,'Draft detail hidden');
  assert.equal((await (await fetch(base+'/content/projects?q='+prefix)).json()).total,0,'Draft absent from public listing');
  assert.equal((await req('/admin/media/'+asset.id,'DELETE')).status,409,'In-use image protected');
  const published=await req('/admin/collections/projects/'+project.id,'PUT',{...projectBody,status:'PUBLISHED'});assert.equal(published.status,200);
  assert.equal((await (await fetch(base+'/content/projects?q='+prefix+'&category=QA%20category')).json()).total,1);
  assert.equal((await (await fetch(base+'/content/projects?q='+prefix+'&category=other')).json()).total,0);
  assert.ok((await (await fetch('http://localhost:4001/projects/'+prefix)).text()).includes('Test overview'));
  const postBody={slug:prefix,title:'QA article '+prefix,status:'DRAFT',category:'Engineering',image:asset.url,excerpt:'Test excerpt',content:'First paragraph.\n\nSecond paragraph.',tags:['Testing']};
  const post=await req('/admin/collections/blog','POST',postBody);assert.equal(post.status,201);article=await post.json();
  assert.equal((await fetch(base+'/content/blog/'+prefix)).status,404);
  assert.equal((await req('/admin/collections/blog/'+article.id,'PUT',{...postBody,status:'PUBLISHED'})).status,200);
  assert.ok((await (await fetch('http://localhost:4001/blog/'+prefix)).text()).includes('Second paragraph.'));
  assert.ok((await (await fetch('http://localhost:4001')).text()).includes('QA article '+prefix));
  assert.equal((await req('/admin/collections/blog/'+article.id,'PUT',{...postBody,image:'javascript:alert(1)'})).status,400);
  assert.equal((await req('/admin/collections/blog/'+article.id,'PUT',postBody)).status,200);
  assert.equal((await fetch(base+'/content/blog/'+prefix)).status,404,'Unpublish works');
  original=(await (await req('/admin/content')).json()).seo;
  const edited=structuredClone(original);edited.sections[0].image=asset.url;
  assert.equal((await req('/admin/content','PUT',edited)).status,200,'Uploaded hero image accepted');
  assert.equal((await req('/admin/media/'+asset.id,'DELETE')).status,409);
  assert.equal((await req('/admin/content','PUT',original)).status,200);original=null;
  const list=await (await req('/admin/collections/projects?q='+prefix)).json();assert.equal(list.total,1,'Proxy forwards search');
  console.log('PASS: permissions, CSRF/origin, image validation and binary proxy, media references, project/blog CRUD, duplicate slugs, draft visibility, publish/unpublish, public rendering, search and category filtering.');
 }finally{
  if(original)await req('/admin/content','PUT',original);
  if(project)await req('/admin/collections/projects/'+project.id,'DELETE');
  if(article)await req('/admin/collections/blog/'+article.id,'DELETE');
  if(asset)assert.equal((await req('/admin/media/'+asset.id,'DELETE')).status,200,'Unused media deletion');
  await req('/auth/logout','POST');
 }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});

