const w=require('web-push'),fs=require('fs'),v=require('./vapid.json'),x=fs.readFileSync('push.xml','utf8');
const g=k=>x.match(new RegExp('name="'+k+'">([^<]*)<'))[1].replace(/&amp;/g,'&');
w.setVapidDetails('mailto:bayitana@users.noreply.github.com',v.publicKey,v.privateKey);
w.sendNotification({endpoint:g('endpoint'),keys:{p256dh:g('p256dh'),auth:g('auth')}},JSON.stringify({title:'بيتنا',body:'🛍️ محمد كمّل المسواق '+process.argv[2],tag:process.argv[2],url:'./#bought'}),{TTL:86400,urgency:'high'}).then(r=>console.log('SENT',process.argv[2],r.statusCode),e=>console.log('SEND FAILED',e.statusCode,e.body));
