#version 330
uniform float T;
uniform int mode;
uniform sampler2D tex;
uniform vec3 eye;
uniform mat3 M;
out vec4 frag;
float sat(float v){return clamp(v,0.,1.);}
float n2(vec2 x){
 vec2 f=fract(x);return textureLod(tex,(floor(x)+f*f*(3.-2.*f)+.5)/1024.,0.).x;
}
float noise(vec3 p){
 vec3 i=floor(p);vec3 f=fract(p);f=f*f*(3.-2.*f);
 vec2 v=textureLod(tex,(i.xy+vec2(37.,199.)*i.z+f.xy+.5)/1024.,0.).yz;
 vec2 w=textureLod(tex,(i.xy+vec2(37.,199.)*(i.z+1.)+f.xy+.5)/1024.,0.).yz;
 return mix(v.x,w.x,f.z);
}
float fbm(vec2 p){
 float n=0.,a=.5;
 for(int i=0;i<7;i++){n+=a*n2(p);p=mat2(1.58,-1.29,1.29,1.58)*p+14.28;a*=.51;}return n;
}
float geo(vec3 p){
 float a=0.,w=.55;
 for(int i=0;i<5;i++){a+=w*noise(p);p=p.zxy*2.12+.492;w*=.5;}return a;
}
vec3 red=vec3(1.,.018,.045);
vec3 silver=vec3(.88,.92,1.);
vec3 amber=vec3(1.,.29,.035);

