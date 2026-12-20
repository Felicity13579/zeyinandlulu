#version 330
in vec2 uv;
out vec4 color;
uniform sampler2D scene;
uniform sampler2D tex;
uniform int mode;
uniform float T,focus,blur,exposure;
void main(){
 vec2 u=vec2(uv.x,1.-uv.y),p=u-.5;
 float r=length(p*vec2(1.2,1.));
 vec4 m=textureLod(scene,u,0.);
 vec2 px=1./vec2(textureSize(scene,0));
 vec3 c=m.rgb;
 float n=textureLod(tex,u*3.+T,0.).x-.5;
 float dof=smoothstep(0.,1.,abs(m.a-focus)/max(focus,.2))*blur;
 if(dof>.11){
   vec2 a=vec2(1.,0.)*px*dof;
   for(int j=1;j<16;j++){a=mat2(-.737,.676,-.676,-.737)*a;c+=textureLod(scene,u+a*sqrt(float(j)*.067),0.).rgb;}
   c/=16.;
 }
 vec3 bloom=vec3(0.);
 for(int j=2;j<8;j++)bloom+=max(vec3(0.),textureLod(scene,u,float(j)).rgb-.19)*.126;
 c+=bloom;
 if(mode==1||mode==2||mode==9||mode==10){
    vec2 ray=p*.0026;
    vec3 zoom=vec3(0.);
    for(int i=0;i<9;i++)zoom+=textureLod(scene,u+ray*(i-4),.6).rgb;
    c=mix(c,zoom*.1111,.47);
 }
 if(mode==0)c+=vec3(.52,.46,.44)*exp(-3.3*length((p-vec2(0.,.54))*vec2(1.05,2.)));
 if(mode==1||mode==2)c+=vec3(.6,.52,.5)*exp(-5.1*length(p-vec2(0.,.13)));
 if(mode==3)c+=vec3(.058,.012,.02)*exp(-5.*length(p));
 if(mode==8)c+=vec3(.115,.049,.005)*exp(-3.*length(p+vec2(.18,.24)));
 c*=exposure*(1.-smoothstep(.075,.9,r)*.64);
 c=c*(1.93*c+.41)/(c*(1.8*c+.93)+.23);
 c=pow(max(c,vec3(0.)),vec3(.854));
 c+=n*.021;
 color=vec4(clamp(c,0.,1.),1.);
}
