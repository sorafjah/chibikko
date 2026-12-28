// 光の焼き込み。頂点ごとに、空・照明・壁の照り返しで届く光をパストレースで求める
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}V;
static inline V v(float a,float b,float c){V r={a,b,c};return r;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V nor(V a){return mul(a,1.f/sqrtf(dot(a,a)+1e-20f));}
int nv,nt,np; V*P,*N,*A; int*I; float*E; int*ord; V*tmin,*tmax,*ctr;
V sunD,sunC,zen,hor,gnd; int spp; float fill,desat; unsigned char*inn;
typedef struct{V mn,mx;int l,r;}Nd; Nd*nd;int nn=0;
static float comp(V a,int k){return k==0?a.x:k==1?a.y:a.z;}
static int bx;static int cmpf(const void*a,const void*b){float d=comp(ctr[*(int*)a],bx)-comp(ctr[*(int*)b],bx);return d<0?-1:d>0;}
static int bld(int s,int e){int id=nn++;V mn=v(1e9,1e9,1e9),mx=v(-1e9,-1e9,-1e9),cn=mn,cx=mx;
 for(int i=s;i<e;i++){int t=ord[i];mn=v(fminf(mn.x,tmin[t].x),fminf(mn.y,tmin[t].y),fminf(mn.z,tmin[t].z));mx=v(fmaxf(mx.x,tmax[t].x),fmaxf(mx.y,tmax[t].y),fmaxf(mx.z,tmax[t].z));
  cn=v(fminf(cn.x,ctr[t].x),fminf(cn.y,ctr[t].y),fminf(cn.z,ctr[t].z));cx=v(fmaxf(cx.x,ctr[t].x),fmaxf(cx.y,ctr[t].y),fmaxf(cx.z,ctr[t].z));}
 nd[id].mn=mn;nd[id].mx=mx; if(e-s<=4){nd[id].l=-s-1;nd[id].r=e;return id;}
 // SAH をざっくり評価して分け方を決める
 float best=1e30;int bk=-1,bi=0;enum{B=12};
 for(int k=0;k<3;k++){float lo=comp(cn,k),hi=comp(cx,k);if(hi-lo<1e-6)continue;V bn[B],bm[B];int c[B]={0};for(int i=0;i<B;i++){bn[i]=v(1e9,1e9,1e9);bm[i]=v(-1e9,-1e9,-1e9);}
  for(int i=s;i<e;i++){int t=ord[i];int b=(comp(ctr[t],k)-lo)/(hi-lo)*B;if(b>=B)b=B-1;c[b]++;bn[b]=v(fminf(bn[b].x,tmin[t].x),fminf(bn[b].y,tmin[t].y),fminf(bn[b].z,tmin[t].z));bm[b]=v(fmaxf(bm[b].x,tmax[t].x),fmaxf(bm[b].y,tmax[t].y),fmaxf(bm[b].z,tmax[t].z));}
  for(int q=1;q<B;q++){float cost=0;for(int h=0;h<2;h++){V a=v(1e9,1e9,1e9),b=v(-1e9,-1e9,-1e9);int n=0;for(int i=h?q:0;i<(h?B:q);i++)if(c[i]){n+=c[i];a=v(fminf(a.x,bn[i].x),fminf(a.y,bn[i].y),fminf(a.z,bn[i].z));b=v(fmaxf(b.x,bm[i].x),fmaxf(b.y,bm[i].y),fmaxf(b.z,bm[i].z));}
    if(!n){cost=1e30;break;}V d=sub(b,a);cost+=n*(d.x*d.y+d.y*d.z+d.z*d.x);} if(cost<best){best=cost;bk=k;bi=q;}}}
 int m;if(bk<0)m=(s+e)/2;else{float lo=comp(cn,bk),hi=comp(cx,bk);int i=s,j=e-1;while(i<=j){int b=(comp(ctr[ord[i]],bk)-lo)/(hi-lo)*B;if(b>=B)b=B-1;if(b<bi)i++;else{int t=ord[i];ord[i]=ord[j];ord[j]=t;j--;}}m=i;if(m<=s||m>=e)m=(s+e)/2;}
 int l=bld(s,m),r=bld(m,e);nd[id].l=l;nd[id].r=r;return id;}
static inline int hitb(Nd*n,V o,V iv,float tm){float a=(n->mn.x-o.x)*iv.x,b=(n->mx.x-o.x)*iv.x;float t0=fminf(a,b),t1=fmaxf(a,b);a=(n->mn.y-o.y)*iv.y;b=(n->mx.y-o.y)*iv.y;t0=fmaxf(t0,fminf(a,b));t1=fminf(t1,fmaxf(a,b));a=(n->mn.z-o.z)*iv.z;b=(n->mx.z-o.z)*iv.z;t0=fmaxf(t0,fminf(a,b));t1=fminf(t1,fmaxf(a,b));return t1>=fmaxf(t0,0)&&t0<tm;}
static int trace(V o,V d,float*tm,float*bu,float*bv,int any){V iv=v(1/(fabsf(d.x)<1e-9?1e-9f:d.x),1/(fabsf(d.y)<1e-9?1e-9f:d.y),1/(fabsf(d.z)<1e-9?1e-9f:d.z));int st[96],sp=0,h=-1;st[sp++]=0;
 while(sp){Nd*n=&nd[st[--sp]];if(!hitb(n,o,iv,*tm))continue;if(n->l<0){for(int i=-n->l-1;i<n->r;i++){int t=ord[i];V a=P[I[t*3]],e1=sub(P[I[t*3+1]],a),e2=sub(P[I[t*3+2]],a),p=cross(d,e2);float dt=dot(e1,p);if(fabsf(dt)<1e-12f)continue;float id=1/dt;V s=sub(o,a);float u=dot(s,p)*id;if(u<0||u>1)continue;V q=cross(s,e1);float w=dot(d,q)*id;if(w<0||u+w>1)continue;float T=dot(e2,q)*id;if(T>1e-4f&&T<*tm){*tm=T;h=t;*bu=u;*bv=w;if(any)return h;}}}
  else{st[sp++]=n->l;st[sp++]=n->r;}}return h;}
static inline float rn(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216.f);}
static V cosd(V n,float a,float b){float r=sqrtf(a),t=6.2831853f*b;V u=fabsf(n.x)>.5f?v(0,1,0):v(1,0,0);u=nor(cross(u,n));V w=cross(n,u);return nor(add(add(mul(u,r*cosf(t)),mul(w,r*sinf(t))),mul(n,sqrtf(fmaxf(0,1-a)))));}
static V sky(V d){if(d.y<0)return gnd;float t=powf(d.y,.45f);return add(mul(hor,1-t),mul(zen,t));}
static V rad(V o,V d,unsigned*s){V L=v(0,0,0),T=v(1,1,1);for(int b=0;b<4;b++){float tm=1e9,bu,bv;int h=trace(o,d,&tm,&bu,&bv,0);if(h<0){L=add(L,had(T,sky(d)));break;}
  if(E[h]>0){int a=I[h*3];L=add(L,had(T,mul(A[a],E[h])));break;}
  int*q=I+h*3;float w0=1-bu-bv;V n=nor(add(add(mul(N[q[0]],w0),mul(N[q[1]],bu)),mul(N[q[2]],bv)));V g=nor(cross(sub(P[q[1]],P[q[0]]),sub(P[q[2]],P[q[0]])));if(dot(g,d)>0)g=mul(g,-1);if(dot(n,g)<0)n=mul(n,-1);
  T=had(T,add(add(mul(A[q[0]],w0),mul(A[q[1]],bu)),mul(A[q[2]],bv)));V p=add(add(o,mul(d,tm)),mul(g,.002f));float c=dot(n,sunD);if(c>0&&sunC.x+sunC.y+sunC.z>0){float t2=1e9,x,y;if(trace(p,sunD,&t2,&x,&y,1)<0)L=add(L,had(T,mul(sunC,c)));}
  d=cosd(n,rn(s),rn(s));if(dot(d,g)<=0)break;o=p;if(b==3)L=add(L,mul(T,fill));} float m=fmaxf(L.x,fmaxf(L.y,L.z));if(m>12)L=mul(L,12/m);return L;}
V*out;V*Q,*QN;int nq;int next=0;pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*_){for(;;){pthread_mutex_lock(&mu);int s=next;next+=256;pthread_mutex_unlock(&mu);if(s>=nq)return 0;int e=s+256<nq?s+256:nq;for(int i=s;i<e;i++){unsigned sd=i*2654435761u+12345u;if(!sd)sd=1;rn(&sd);rn(&sd);V n=QN[i],o=add(Q[i],mul(n,.004f)),a=v(0,0,0);float r1=rn(&sd),r2=rn(&sd);
  if(i<nv){int c=0;for(int k=0;k<24;k++){float t=.14f,x,y;if(trace(o,cosd(n,rn(&sd),rn(&sd)),&t,&x,&y,1)>=0)c++;}if(c>=22)inn[i]=1;}
  for(int k=0;k<spp;k++){float x=fmodf((k+.5f)/spp+r1/spp,1.f),y=fmodf(k*.61803398875f+r2,1.f);a=add(a,rad(o,cosd(n,x,y),&sd));}out[i]=mul(a,1.f/spp);}}}
int main(int c,char**av){FILE*f=fopen(av[1],"rb");int h[4];fread(h,4,4,f);nv=h[0];nt=h[1];np=h[2];spp=h[3];float s[18];fread(s,4,18,f);fill=s[16];desat=s[17];sunD=nor(v(s[0],s[1],s[2]));sunC=v(s[3],s[4],s[5]);zen=v(s[6],s[7],s[8]);hor=v(s[9],s[10],s[11]);gnd=v(s[12],s[13],s[14]);
 P=malloc(12*nv);N=malloc(12*nv);A=malloc(12*nv);I=malloc(12*nt);E=malloc(4*nt);V*pr=malloc(12*np+12);fread(P,12,nv,f);fread(N,12,nv,f);fread(A,12,nv,f);fread(I,12,nt,f);for(int i=0;i<nv;i++){float g=dot(A[i],v(.3f,.59f,.11f));A[i]=add(mul(A[i],1-desat),mul(v(g,g,g),desat));}fread(E,4,nt,f);fread(pr,12,np,f);fclose(f);
 ord=malloc(4*nt);tmin=malloc(12*nt);tmax=malloc(12*nt);ctr=malloc(12*nt);nd=malloc(sizeof(Nd)*nt*2+64);
 for(int i=0;i<nt;i++){ord[i]=i;V a=P[I[i*3]],b=P[I[i*3+1]],d=P[I[i*3+2]];tmin[i]=v(fminf(a.x,fminf(b.x,d.x)),fminf(a.y,fminf(b.y,d.y)),fminf(a.z,fminf(b.z,d.z)));tmax[i]=v(fmaxf(a.x,fmaxf(b.x,d.x)),fmaxf(a.y,fmaxf(b.y,d.y)),fmaxf(a.z,fmaxf(b.z,d.z)));ctr[i]=mul(add(tmin[i],tmax[i]),.5f);}
 bld(0,nt);nq=nv+np*6;Q=malloc(12*nq);QN=malloc(12*nq);out=malloc(12*nq);inn=calloc(nq,1);{V*c=calloc(nv,12);int*w=calloc(nv,4);for(int i=0;i<nt;i++){V m=mul(add(add(P[I[i*3]],P[I[i*3+1]]),P[I[i*3+2]]),1/3.f);for(int k=0;k<3;k++){c[I[i*3+k]]=add(c[I[i*3+k]],m);w[I[i*3+k]]++;}}for(int i=0;i<nv;i++)Q[i]=w[i]?add(mul(P[i],.92f),mul(c[i],.08f/w[i])):P[i];}memcpy(QN,N,12*nv);V dr[6]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};for(int i=0;i<np;i++)for(int k=0;k<6;k++){Q[nv+i*6+k]=pr[i];QN[nv+i*6+k]=dr[k];}
 pthread_t t[8];int nth=c>3?atoi(av[3]):2;for(int i=0;i<nth;i++)pthread_create(t+i,0,work,0);for(int i=0;i<nth;i++)pthread_join(t[i],0);
 for(int it=0;it<6;it++){V*sm=calloc(nv,12);float*w=calloc(nv,4);for(int i=0;i<nt;i++)for(int k=0;k<3;k++)for(int h=1;h<3;h++){int a=I[i*3+k],b=I[i*3+(k+h)%3];if(inn[a]&&!inn[b]&&dot(N[a],N[b])>.95f){sm[a]=add(sm[a],out[b]);w[a]++;}}for(int i=0;i<nv;i++)if(w[i]>0){out[i]=mul(sm[i],.8f/w[i]);inn[i]=0;}free(sm);free(w);}
 // となり合う頂点でならして、ざらつきを減らす（同じ向きの面だけ）
 for(int it=0;it<1;it++){V*o2=malloc(12*nv);float*w=calloc(nv,4);for(int i=0;i<nv;i++){o2[i]=mul(out[i],3);w[i]=3;}for(int i=0;i<nt;i++)for(int k=0;k<3;k++){int a=I[i*3+k],b=I[i*3+(k+1)%3];if(dot(N[a],N[b])>.95f){V d=sub(P[a],P[b]);if(dot(d,d)<.25f){o2[a]=add(o2[a],mul(out[b],.5f));w[a]+=.5f;o2[b]=add(o2[b],mul(out[a],.5f));w[b]+=.5f;}}}for(int i=0;i<nv;i++)out[i]=mul(o2[i],1/w[i]);free(o2);free(w);}
 f=fopen(av[2],"wb");for(int i=0;i<nq;i++){float q[3]={out[i].x,out[i].y,out[i].z};unsigned char b[3];for(int k=0;k<3;k++){float r=sqrtf(fmaxf(0,q[k])*s[15]/4.f)*255.f+.5f;b[k]=r>255?255:r;}fwrite(b,1,3,f);}fclose(f);return 0;}
