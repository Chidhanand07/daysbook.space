// loads the human mesh, blends the body shapes, subdivides once
const fs=require('fs');
exports.load=(mus=1)=>{
 const V=[],G={};let g='';
 for(const l of fs.readFileSync('base.obj','utf8').split('\n')){if(l[0]==='v'&&l[1]===' ')V.push(l.split(/\s+/).slice(1,4).map(Number));else if(l.startsWith('g '))g=l.slice(2).trim();else if(l.startsWith('f '))(G[g]??=[]).push(l.trim().split(/\s+/).slice(1).map(x=>parseInt(x)-1))}
 const add=(f,w)=>{for(const l of fs.readFileSync(f,'utf8').split('\n')){if(!l||l[0]==='#')continue;const[i,x,y,z]=l.trim().split(/\s+/).map(Number);V[i][0]+=x*w;V[i][1]+=y*w;V[i][2]+=z*w}};
 for(const r of['caucasian','african','asian'])add(r+'-male-young.target',1/3);add('universal-male-young-maxmuscle-averageweight.target',mus);
 const J={};for(const k in G)if(k.startsWith('joint-')){const s=[...new Set(G[k].flat())];J[k.slice(6)]=[0,1,2].map(q=>s.reduce((a,i)=>a+V[i][q],0)/s.length)}
 const faces=[...G.body,...(G['helper-l-eye']||[]),...(G['helper-r-eye']||[])];
 return{V,G,J,faces}};
exports.compact=(V,F)=>{const m=new Map(),v=[];const f=F.map(q=>q.map(i=>{if(!m.has(i)){m.set(i,v.length);v.push(V[i].slice())}return m.get(i)}));return[v,f,m]};
// Catmull-Clark; attributes ride along because every vertex is an array of numbers
exports.subdiv=(V,F)=>{const D=V[0].length,mid=a=>{const o=new Array(D).fill(0);for(const p of a)for(let i=0;i<D;i++)o[i]+=p[i]/a.length;return o};
 const n=V.length,fp=F.map(f=>mid(f.map(i=>V[i]))),E=new Map(),key=(a,b)=>a<b?a*1e6+b:b*1e6+a;
 F.forEach((f,fi)=>f.forEach((a,k)=>{const b=f[(k+1)%f.length],q=key(a,b);if(!E.has(q))E.set(q,{a,b,f:[]});E.get(q).f.push(fi)}));
 const out=V.map(()=>null),vf=V.map(()=>[]),ve=V.map(()=>[]);F.forEach((f,fi)=>f.forEach(i=>vf[i].push(fi)));
 const ep=[];for(const e of E.values()){e.id=ep.length;const m=mid([V[e.a],V[e.b]]);e.m=m;e.edge=e.f.length!==2;ep.push(e.edge?m:mid([V[e.a],V[e.b],fp[e.f[0]],fp[e.f[1]]]));ve[e.a].push(e);ve[e.b].push(e)}
 V.forEach((p,i)=>{const b=ve[i].filter(e=>e.edge);if(b.length){const m=mid(b.map(e=>e.m));out[i]=p.map((v,q)=>(v*3+m[q])/4)}else{const k=vf[i].length,Q=mid(vf[i].map(f=>fp[f])),R=mid(ve[i].map(e=>e.m));out[i]=p.map((v,q)=>(Q[q]+2*R[q]+(k-3)*v)/k)}});
 const e0=n,f0=n+ep.length,NF=[];F.forEach((f,fi)=>f.forEach((a,k)=>{const L=f.length,b=f[(k+1)%L],z=f[(k+L-1)%L];NF.push([a,e0+E.get(key(a,b)).id,f0+fi,e0+E.get(key(z,a)).id])}));
 return[out.concat(ep,fp),NF]};
exports.tri=F=>F.flatMap(f=>f.length===4?[f[0],f[1],f[2],f[0],f[2],f[3]]:f);
exports.write=(file,V,T,reg)=>{const b=a=>Buffer.from(a.buffer).toString('base64');fs.writeFileSync(file,JSON.stringify({scale:30000,pos:b(new Int16Array(V.flatMap(p=>p.slice(0,3).map(v=>Math.round(v*30000))))),idx:b(new Uint16Array(T)),reg:b(new Uint8Array(reg))}))};
