const B=require('./base.js'),fs=require('fs');
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mixv=(a,b,t)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t),ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const {V:V0,J:J0,faces}=B.load(1);let[V,F]=B.compact(V0,faces);
{const ys=V.map(p=>p[1]),lo=Math.min(...ys),s=1.8/(Math.max(...ys)-lo),N=p=>[p[0]*s,(p[1]-lo)*s-.9,p[2]*s-.02];V=V.map(N);for(const k in J0)J0[k]=N(J0[k])}
const J=k=>J0['l-'+k];
// lower the arms: a soft-weighted turn at the shoulder
const nb=(V,F)=>{const n=V.map(()=>new Set());F.forEach(f=>f.forEach((a,k)=>{const b=f[(k+1)%f.length];n[a].add(b);n[b].add(a)}));return n.map(s=>[...s])};
{const S=J('shoulder'),d=norm(sub(J('elbow'),S)),ad=norm([d[0],d[1],0]),nn=[ad[1],-ad[0],0];let w=V.map(p0=>{const p=sub([Math.abs(p0[0]),p0[1],p0[2]],S),a=dot(p,ad),q=dot(p,nn);return p0[1]>.68?0:ss(-.06,.07,a)*(1-ss(.055+Math.max(0,a-.1)*.5,.09+Math.max(0,a-.1)*.8,q))});
 const n=nb(V,F);for(let k=0;k<6;k++)w=w.map((v,i)=>.4*v+.6*n[i].reduce((a,j)=>a+w[j],0)/n[i].length);
 const A=-.33,turn=(p,t)=>{const c=Math.cos(A*t),s=Math.sin(A*t),x=p[0]-S[0],y=p[1]-S[1];return[S[0]+x*c-y*s,S[1]+x*s+y*c,p[2]]};
 V=V.map((p,i)=>{const m=p[0]<0?-1:1,q=turn([p[0]*m,p[1],p[2]],w[i]);return[q[0]*m,q[1],q[2]]});for(const k of['elbow','hand'])J0['l-'+k]=turn(J(k),1)}
const S=J('shoulder'),EL=J('elbow'),W=J('hand'),HP=J('upper-leg'),KN=J('knee'),AN=J('ankle');
// split only where muscles are; faces next to them take the extra edge points so nothing cracks
const handT=p=>{const q=[Math.abs(p[0]),p[1],p[2]],f=sub(W,EL);return dot(sub(q,EL),f)/dot(f,f)},fine=c=>c[1]<.645&&c[1]>-.7&&!(Math.abs(c[0])>.2&&c[1]<.45&&handT(c)>.8);
const partial=(V,F)=>{const m=F.map(f=>fine(mixAll(f.map(i=>V[i])))),[N]=B.subdiv(V,F),n=V.length,key=(a,b)=>a<b?a*1e6+b:b*1e6+a,E=new Map();F.forEach(f=>f.forEach((a,k)=>{const q=key(a,f[(k+1)%f.length]);if(!E.has(q))E.set(q,E.size)}));const cut=new Set();F.forEach((f,i)=>m[i]&&f.forEach((a,k)=>cut.add(key(a,f[(k+1)%f.length]))));const f0=n+E.size,O=[];
 F.forEach((f,i)=>{const L=f.length;if(m[i])f.forEach((a,k)=>O.push([a,n+E.get(key(a,f[(k+1)%L])),f0+i,n+E.get(key(f[(k+L-1)%L],a))]));else{const o=[];f.forEach((a,k)=>{o.push(a);const q=key(a,f[(k+1)%L]);if(cut.has(q))o.push(n+E.get(q))});O.push(o)}});return B.compact(N,O)};
const mixAll=a=>[0,1,2].map(q=>a.reduce((s,p)=>s+p[q],0)/a.length);
[V,F]=partial(V,F);[V,F]=partial(V,F);
const T=[];F.forEach(f=>{if(f.length===4)T.push(f[0],f[1],f[2],f[0],f[2],f[3]);else if(f.length===3)T.push(...f);else{let c=f.slice();while(c.length>3){let bi=0,bl=9;for(let i=0;i<c.length;i++){const a=V[c[(i+c.length-1)%c.length]],b=V[c[(i+1)%c.length]],o=V[c[i]],ar=len(cross(sub(a,o),sub(b,o))),l=len(sub(a,b));if(ar>1e-9&&l<bl){bl=l;bi=i}}const L=c.length;T.push(c[(bi+L-1)%L],c[bi],c[(bi+1)%L]);c.splice(bi,1)}T.push(...c)}});
const normals=()=>{const n=V.map(()=>[0,0,0]);for(let t=0;t<T.length;t+=3){const[a,b,c]=[V[T[t]],V[T[t+1]],V[T[t+2]]],k=cross(sub(b,a),sub(c,a));for(let j=0;j<3;j++){const o=n[T[t+j]];o[0]+=k[0];o[1]+=k[1];o[2]+=k[2]}}return n.map(norm)};
let N=normals();
// ---- anchors on the skin ----
const ray=(o,d,ok)=>{let best=-1,bi=null;for(let t=0;t<T.length;t+=3){const a=V[T[t]],b=V[T[t+1]],c=V[T[t+2]];if(a[0]<-.02)continue;const e1=sub(b,a),e2=sub(c,a),p=cross(d,e2),D=dot(e1,p);if(Math.abs(D)<1e-12)continue;const s=sub(o,a),u=dot(s,p)/D;if(u<-1e-3||u>1.001)continue;const q=cross(s,e1),v=dot(d,q)/D;if(v<-1e-3||u+v>1.001)continue;const h=dot(e2,q)/D;if(h>best&&h>0){const pt=[0,1,2].map(i=>o[i]+d[i]*h);if(!ok||ok(pt)){best=h;bi=pt}}}if(!bi)throw new Error('miss '+o+' '+d);return bi};
const limb=(A,C,R)=>(t,deg)=>{const ax=norm(sub(C,A));let fr=sub([0,0,1],ax.map(v=>v*ax[2]));fr=norm(fr);const lat=cross(ax,fr);const s=lat[0]>0?1:-1,th=deg*Math.PI/180,d=[0,1,2].map(i=>fr[i]*Math.cos(th)+lat[i]*s*Math.sin(th)),o=mixv(A,C,t);return ray(o,d,p=>len(sub(p,o))<R)};
const at={f:(x,y)=>ray([x,y,0-.02],[0,0,1]),b:(x,y)=>ray([x,y,-.02],[0,0,-1]),t:(y,deg)=>{const th=deg*Math.PI/180;return ray([.03,y,-.02],[Math.sin(th),0,Math.cos(th)],p=>p[0]<.215)},ua:limb(S,EL,.1),fa:limb(EL,W,.09),th:limb(HP,KN,.16),sh:limb(KN,AN,.12)};
const M=[];const strip=(reg,h,w,...pts)=>{const P=pts.map(([k,...a])=>at[k](...a));const Q=[];for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];for(let s=0;s<6;s++){const t=s/6;Q.push([0,1,2].map(q=>.5*(2*p1[q]+(p2[q]-p0[q])*t+(2*p0[q]-5*p1[q]+4*p2[q]-p3[q])*t*t+(3*p1[q]-p0[q]-3*p2[q]+p3[q])*t*t*t)))}}Q.push(P[P.length-1]);
 const L=[0];for(let i=1;i<Q.length;i++)L.push(L[i-1]+len(sub(Q[i],Q[i-1])));const wf=u=>{const x=u*(w.length-1),i=Math.min(w.length-2,Math.floor(x));return w.length<2?w[0]:w[i]+(w[i+1]-w[i])*(x-i)};const lo=[0,1,2].map(q=>Math.min(...Q.map(p=>p[q]))-Math.max(...w)),hi=[0,1,2].map(q=>Math.max(...Q.map(p=>p[q]))+Math.max(...w));M.push({reg,h,w,Q,L,wf,lo,hi})};
require('./muscles.js')(strip);
const field=(p,m)=>{for(let q=0;q<3;q++)if(p[q]<m.lo[q]||p[q]>m.hi[q])return 0;let b=9,u=0;const tot=m.L[m.L.length-1];for(let i=0;i<m.Q.length-1;i++){const a=m.Q[i],e=sub(m.Q[i+1],a),r=sub(p,a),t=Math.max(0,Math.min(1,dot(r,e)/(dot(e,e)||1))),d=Math.hypot(r[0]-e[0]*t,r[1]-e[1]*t,r[2]-e[2]*t);if(d<b){b=d;u=(m.L[i]+t*(m.L[i+1]-m.L[i]))/tot}}
 const x=b/m.wf(u);return x>=1?0:m.h*(1-ss(.62,1,x)*.55-.45*x*x)*(.45+.55*Math.sin(Math.PI*Math.min(1,Math.max(0,.08+u*.84))))};
const SOFT={1:.022,10:.02,11:.012,13:.022,8:.008};// fibres of these sheet-like muscles melt together
const reg=new Uint8Array(V.length),H=new Float32Array(V.length),muscly=new Float32Array(V.length);
V.forEach((p0,i)=>{const p=[Math.abs(p0[0]),p0[1],p0[2]];let best=0,r=0;const G={};for(const m of M){const h=field(p,m);if(h<=0)continue;const k=SOFT[m.reg];if(!k){if(h>best){best=h;r=m.reg}continue}const a=G[m.reg]||0,q=Math.max(k-Math.abs(a-h),0)/k;G[m.reg]=Math.max(a,h)+q*q*k*.25*Math.min(1,Math.min(a,h)/.004)}for(const k in G)if(G[k]>best){best=G[k];r=+k}H[i]=best;reg[i]=best>.0016?r:0;muscly[i]=fine(p0)?1:0});
const n1=nb(V,F),smooth=(a,k,w)=>{for(let q=0;q<k;q++){const o=a.slice();a=a.map((v,i)=>(1-w)*o[i]+w*n1[i].reduce((s,j)=>s+o[j],0)/n1[i].length)}return a};
let mask=smooth(muscly,8,.6),h=smooth(H,3,.5);const INSET=.006,wide=smooth(h,14,.6);
V=V.map((p,i)=>{const d=mask[i]*(h[i]-INSET);return[0,1,2].map(q=>p[q]+N[i][q]*d)});N=normals();
// shade: creases between muscles, plus any fold in the mesh itself
let cav=V.map((p,i)=>{const c=mixAll(n1[i].map(j=>V[j])),e=n1[i].reduce((s,j)=>s+len(sub(V[j],p)),0)/n1[i].length;return dot(sub(c,p),N[i])/e});cav=smooth(cav,2,.5);
const ao=new Uint8Array(V.map((p,i)=>{const g=mask[i]*Math.max(0,wide[i]-h[i])/.006;return Math.round(255*Math.max(.12,Math.min(1,1-.75*Math.min(1,g)-1.5*Math.max(0,cav[i]))))}));
console.log('verts',V.length,'tris',T.length/3,'range x',Math.max(...V.map(p=>p[0])).toFixed(3));if(V.length>65535)throw new Error('too many');
const cnt={};reg.forEach(r=>cnt[r]=(cnt[r]||0)+1);console.log(JSON.stringify(cnt));
const b=a=>Buffer.from(a.buffer).toString('base64');fs.writeFileSync('../preview/_dev/a.json',JSON.stringify({scale:30000,pos:b(new Int16Array(V.flatMap(p=>p.map(v=>Math.round(v*30000))))),idx:b(new Uint16Array(T)),reg:b(reg),ao:b(ao)}));
fs.writeFileSync('sculpted.json',JSON.stringify({V,T,reg:[...reg]}));
