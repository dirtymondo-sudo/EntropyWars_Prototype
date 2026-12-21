#include <math.h>
#include <stdlib.h>
// ortho/any screen-space raster: P = n*3 (x px, y px, z bigger = nearer). out: tri id, bary, z
void rast(const double*P,const int*F,int nf,int w,int h,int*id,float*ba,double*zb){
 for(int f=0;f<nf;f++){const double*a=P+3*F[3*f],*b=P+3*F[3*f+1],*c=P+3*F[3*f+2];
  double d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); if(fabs(d)<1e-12)continue;
  int x0=floor(fmin(a[0],fmin(b[0],c[0]))),x1=ceil(fmax(a[0],fmax(b[0],c[0]))),y0=floor(fmin(a[1],fmin(b[1],c[1]))),y1=ceil(fmax(a[1],fmax(b[1],c[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=w)x1=w-1;if(y1>=h)y1=h-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){double px=x+.5,py=y+.5;
   double v=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))/d,u2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))/d,u=1-v-u2;
   if(u<-1e-6||v<-1e-6||u2<-1e-6)continue; double z=u*a[2]+v*b[2]+u2*c[2]; int k=y*w+x;
   if(z>zb[k]){zb[k]=z;id[k]=f;ba[3*k]=u;ba[3*k+1]=v;ba[3*k+2]=u2;}}}}
