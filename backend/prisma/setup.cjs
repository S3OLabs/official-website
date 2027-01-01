const {PrismaClient}=require('@prisma/client');
const argon2=require('argon2');
const {randomUUID,randomBytes}=require('crypto');
const fs=require('fs');
const path=require('path');
const os=require('os');
require('dotenv').config({path:path.join(__dirname,'../.env'),quiet:true});
const db=new PrismaClient();
const {upgradeContent}=require('./site-defaults.cjs');
const card=(title,description)=>({id:randomUUID(),title,description,image:'',button:'',href:''});
const section=(type,id,title,description,cards=[])=>({...card(title,description),id,type,visible:true,cards});
async function main(){
 const role=await db.role.upsert({where:{name:'SUPER_ADMIN'},create:{name:'SUPER_ADMIN'},update:{}});
 const email='s3olabs.admin@example.com';
 if(!await db.user.findFirst({where:{roles:{some:{role:{name:'SUPER_ADMIN'}}}}})){
   const password=randomBytes(24).toString('base64url');
   await db.user.create({data:{email,passwordHash:await argon2.hash(password,{type:argon2.argon2id}),accountStatus:'ACTIVE',emailVerified:true,roles:{create:{roleId:role.id}}}});
   const credentialsFile=process.env.ADMIN_CREDENTIALS_FILE || path.join(os.tmpdir(),'s3olabs-admin-credentials.txt');
   fs.writeFileSync(credentialsFile, 'Email: '+email+'\nPassword: '+password+'\n',{mode:0o600});
   console.log('Local administrator credentials saved to '+credentialsFile);
 }
 const hero=section('hero','home','Building software that powers your next big idea.','From custom software to web and mobile apps, S3O Labs designs, builds, and delivers digital solutions that help your business grow.',[]);
 hero.button='Explore services';hero.href='#services';
 const content={brand:'S3O Labs',footer:'Strategy to Software. Solution to Outcome',sections:[hero,section('text','about','Technology that works for you.','S3O Labs is your software development partner, from planning and design to engineering, deployment, and ongoing support.'),section('cards','services','Software services','Built around your business.',[card('Custom software','Business platforms and workflow automation tailored to your team.'),card('Web applications','Responsive websites, customer portals, and web products.'),card('Mobile applications','iOS and Android experiences that keep customers connected.'),card('Cloud & DevOps','Infrastructure, automated deployments, and monitoring.')]),section('cta','contact','Have an idea? Let’s make it real.','Talk to our team about your next project.')]};
 const existing=await db.page.findUnique({where:{slug:'home'}});
 if(!existing) await db.$transaction(async tx=>{
   const services=content.sections.find(section=>section.id==='services').cards;
   await tx.page.create({data:{slug:'home',title:'Home',status:'PUBLISHED',seo:upgradeContent(content)}});
   for(const [index,item] of services.entries()){
     const slug=item.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
     await tx.service.upsert({where:{slug},update:{},create:{slug,title:item.title,shortDescription:item.description,fullDescription:item.description,status:'PUBLISHED',image:['/images/service-custom.jpg','/images/service-web.jpg','/images/service-mobile.jpg','/images/service-cloud.jpg'][index]}});
   }
 });
 console.log('Admin and website content initialized.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(()=>db.$disconnect());
