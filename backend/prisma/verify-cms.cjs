// Run from the repository root after local setup. Never prints credentials.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base='http://localhost:3000/api/v1';
async function main(){
 const lines=fs.readFileSync('admin-credentials.local.txt','utf8');
 const email=lines.match(/Email: (.+)/)[1].trim(),password=lines.match(/Password: (.+)/)[1].trim();
 assert.equal((await fetch(base+'/admin/content')).status,401);
 const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:3000'},body:JSON.stringify({email,password})});
 assert.equal(login.status,201);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const user=await (await fetch(base+'/auth/me',{headers:{cookie}})).json();
 assert.ok(user.roles.includes('SUPER_ADMIN'));
 const headers={cookie,Origin:'http://localhost:3000','Content-Type':'application/json','x-csrf-token':user.csrfToken};
 const original=(await (await fetch(base+'/admin/content',{headers})).json()).seo;
 const noCsrf={...headers};delete noCsrf['x-csrf-token'];
 assert.equal((await fetch(base+'/admin/content',{method:'PUT',headers:noCsrf,body:JSON.stringify(original)})).status,403);
 assert.equal((await fetch(base+'/admin/content',{method:'PUT',headers:{...headers,Origin:'https://invalid.example'},body:JSON.stringify(original)})).status,403);
 const edited=structuredClone(original);edited.brand='S3O Labs TEST';
 try {
   assert.equal((await fetch(base+'/admin/content',{method:'PUT',headers,body:JSON.stringify(edited)})).status,200);
   assert.equal((await (await fetch(base+'/content/home')).json()).brand,'S3O Labs TEST');
   assert.ok((await (await fetch('http://localhost:3000')).text()).includes('S3O Labs TEST'));
 } finally {assert.equal((await fetch(base+'/admin/content',{method:'PUT',headers,body:JSON.stringify(original)})).status,200);}
 assert.equal((await fetch(base+'/auth/logout',{method:'POST',headers})).status,201);
 assert.equal((await fetch(base+'/admin/content',{headers})).status,401);
 console.log('PASS: anonymous denial, login, Super Admin role, CSRF, origin, persistence, public rendering, logout and session revocation.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
