import assert from 'node:assert/strict';
import { prisma } from '../server/db.ts';
import { razorpayService } from '../server/modules/payments/razorpay.service.ts';
import { BrevoService } from '../server/services/email/brevo.service.ts';
import {
  startCampaignCheckout, verifyCampaignCheckout, listMyCampaignRegistrations,
  handleCampaignPaymentLinkEvent, verifiedCampaignCount,
} from '../server/modules/offers/campaignRegistration.controller.ts';
// Deliberately refuse any database other than the isolated test database.
const fixtureDb = new URL(process.env.DATABASE_URL ?? 'postgresql://invalid/test');
assert(['localhost', '127.0.0.1'].includes(fixtureDb.hostname) && fixtureDb.pathname === '/jadcheckouttest');
assert.equal(process.env.CAMPAIGN_HOSTED_CHECKOUT_ENABLED, 'true');
assert.equal(process.env.CAMPAIGN_CONFIRMATION_EMAIL_ENABLED, 'true');
const links = new Map<string, any>();
const payments = new Map<string, any>();
const mails: Array<{ to: string; html: string }> = [];
(razorpayService as any).isConfigured=()=>true;
(razorpayService as any).createCampaignPaymentLink=async (p:any)=>{
  const link={id:'plink_test_'+links.size,reference_id:p.reference, amount:p.amountPaise, amount_paid:0,currency:'INR',
  status:'created',short_url:'https://rzp.io/i/mock-'+links.size,payments:[]};
  assert.match(p.callbackUrl,/^https:\/\/jadmaa\.com\/offers\/.+\?registration=/);
  links.set(link.id,link);return link;
};
(razorpayService as any).getCampaignPaymentLink=async (id:string)=>links.get(id);
(razorpayService as any).findCampaignPaymentLink=async (reference:string)=>[...links.values()].find(x=>x.reference_id===reference);
(razorpayService as any).getPayment=async (id:string)=>payments.get(id);
(BrevoService as any).sendEmail=async (to:string,_subject:string,html:string)=>{mails.push({to,html}); return true;};
function call(fn:any,userId:string,slug:string,body:Record<string,unknown>={},id='') {
 const result={status:200,json:null as any};
 const res={status:(code:number)=>{result.status=code;return res;},json:(json:any)=>{result.json=json;return res;}};
 return Promise.resolve(fn({params:{slug,id},user:{id:userId},body},res)).then(()=>result);
}
async function createOffer(id:string,slug:string,category:string,price:number,bookingLimit:number|null) {
 return prisma.courseOffer.create({data:{id,slug,category,title:slug,shortDescription:'test',description:'test',
  isEnabled:true,status:'PUBLISHED',offerPrice:price,originalPrice:price+20,bookingLimit}});
}
const input={name:'Fixture Participant',mobile:'9876543210',whatsapp:'9876543210',city:'Test city',age:'30',acceptedDeclarations:true};
const linkFor=(id:string)=>[...links.values()].find(x=>x.reference_id==='C-'+id);
function markPaid(link:any,captured=true,amount=link.amount) {
 const id='pay_'+link.id;
 Object.assign(link,{status:'paid',amount_paid:link.amount,payments:[{payment_id:id,status:'captured'}]});
 payments.set(id,{id,status:captured?'captured':'authorized',amount,currency:'INR'});
}
async function main(){
 const workshop=await createOffer('workshop-fixture','workshop','WORKSHOP',99,100);
 await prisma.courseOffer.update({where:{id:workshop.id},data:{eventDate:new Date('2027-01-17T00:00:00Z')}});
 await createOffer('treatment-fixture','treatment','VARMA_TREATMENT',399,null);
 const free=await createOffer('free-fixture','free','VARMA_TREATMENT',0,null);
 await prisma.user.createMany({data:Array.from({length:103},(_,i)=>({id:'mock-user-'+i,name:'Fixture '+i,email:i+'@example.test',passwordHash:'not-used'}))});
 assert.equal((await call(startCampaignCheckout,'mock-user-101',free.slug,input)).status,503);
 for(let i=0;i<99;i++){
   const start=await call(startCampaignCheckout,'mock-user-'+i,'workshop',{...input,amount:1});
   assert.equal(start.status,201,JSON.stringify(start));
   const id=start.json.data.id, link=linkFor(id);
   assert.equal(link.amount,9900);
   if(i===0){
    const pending=await call(verifyCampaignCheckout,'mock-user-0','workshop',{},id);
    assert.equal(pending.json.data.status,'HOLD');assert.equal(await verifiedCampaignCount(workshop),0);
    assert.equal((await call(verifyCampaignCheckout,'mock-user-1','workshop',{},id)).status,404);
    const retry=await call(startCampaignCheckout,'mock-user-0','workshop',input);
    assert.equal(retry.json.data.id,id);
    markPaid(link,false);
    assert.equal((await call(verifyCampaignCheckout,'mock-user-0','workshop',{},id)).status,409);
    assert.equal(mails.length,0);
   }
   markPaid(link);
   const response=await call(verifyCampaignCheckout,'mock-user-'+i,'workshop',{},id);
   assert.equal(response.json.data.status,'CONFIRMED',JSON.stringify(response));
   assert.equal(response.json.data.seatNumber,i+1);
   assert.equal(response.json.data.batchName, i<35?'Batch 01':i<70?'Batch 02':'Batch 03');
 }
 assert.equal(await verifiedCampaignCount(workshop),99);
 const results=await Promise.all([99,100].map(i=> call(startCampaignCheckout,'mock-user-'+i,'workshop',input)));
 assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
 const idx=results.findIndex(r=>r.status===201), id=results[idx].json.data.id, link=linkFor(id);
 markPaid(link);
 await Promise.all([call(verifyCampaignCheckout,'mock-user-'+(99+idx),'workshop',{},id),
  handleCampaignPaymentLinkEvent(link.id,link.reference_id),handleCampaignPaymentLinkEvent(link.id,link.reference_id)]);
 assert.equal(await verifiedCampaignCount(workshop),100);
 assert.equal(await prisma.campaignRegistration.count({where:{offerId:workshop.id,status:'CONFIRMED'}}),100);
 assert.equal(mails.length,100);
 const dash=await call(listMyCampaignRegistrations,'mock-user-'+(99+idx),'');
 assert.equal(dash.json.data[0].eventDate,'2027-01-17');assert.equal(dash.json.data[0].seatNumber,100);assert.equal(dash.json.data[0].batchName,'Batch 03');
 assert(mails[0].html.includes('Workshop guidelines'));
 const treatment=await call(startCampaignCheckout,'mock-user-101','treatment',input);
 const treatId=treatment.json.data.id, treatLink=linkFor(treatId);
 assert.equal(treatLink.amount,39900);
 markPaid(treatLink,true,39800);
 assert.equal((await call(verifyCampaignCheckout,'mock-user-101','treatment',{},treatId)).status,409);
 markPaid(treatLink);
 const treat=await call(verifyCampaignCheckout,'mock-user-101','treatment',{},treatId);
 assert.equal(treat.json.data.status,'CONFIRMED');assert.equal(treat.json.data.batchName,null);
 assert(!mails.at(-1)!.html.includes('Workshop guidelines'));
 assert.equal(mails.length,101);
 const exp=await call(startCampaignCheckout,'mock-user-102','treatment',input);
 const expLink=linkFor(exp.json.data.id); expLink.status='expired';
 assert.equal((await call(verifyCampaignCheckout,'mock-user-102','treatment',{},exp.json.data.id)).json.data.status,'EXPIRED');
 assert.equal((await call(startCampaignCheckout,'mock-user-102','treatment',input)).status,201);
 console.log('Verified: 100 real local DB assignments, concurrent last seat, duplicate callbacks and emails, expiry, private dashboard, exact treatment price, capture-only confirmation and free campaign rejection.');
}
main().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>prisma.$disconnect());
