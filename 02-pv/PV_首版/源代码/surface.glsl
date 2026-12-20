in vec3 P;
in vec3 localP;
in vec3 bc;
flat in float rnd;
void main(){
 vec3 dx=dFdx(P),dy=dFdy(P),V=normalize(eye-P);
 vec3 N=normalize(cross(dx,dy));N*=sign(dot(V,N));
 vec3 p=localP;
 vec3 d=bc/(fwidth(bc)+.00001);
 float edge=1.-smoothstep(.0,1.5,min(d.x,min(d.y,d.z)));
 float f=geo(p*3.4);float m=noise(p*149.);
 vec3 noiseN=vec3(noise(p*21.),noise(p*35.),m)-.5;
 bool stone=mode==0||mode==4||mode==8||mode==9;
 N=normalize(N+(stone?.47:.033)*noiseN);
 vec3 H=reflect(-V,N);
 float z=1./gl_FragCoord.w;
 float rim=pow(1.-sat(dot(N,V)),3.);
 float lit=sat(dot(N,normalize(vec3(.28,1.,-.2))));
 float env=pow(sat(dot(H,normalize(vec3(-.35,.65,-.9)))),5.);
 float lamp=pow(sat(dot(H,normalize(vec3(-.3,.58,-.88)))),52.);
 float soft=pow(sat(dot(H,normalize(vec3(.22,1.,.73)))),16.);
 float bar=1.-smoothstep(.025,.068,abs(H.y+.235*H.x-.52));
 float l2=1.-smoothstep(.025,.2,abs(H.y-.27*H.x+.20));
 float streak=1.-smoothstep(.002,.012,abs(H.y-.55));
 vec3 base;
 vec3 col;
 if(mode==0||mode==4){
   float cap=smoothstep(-.07,.69,P.y);
   float crack=(1.-smoothstep(.005,.018,abs(f-.618)))*smoothstep(.5,.82,noise(p*1.08))*2.5;
   float grain=(.22+f*.88)*(.26+1.32*m);
   vec3 flakes=silver*(.035+.11*lit+.3*env+lamp*1.9+.09*rim+.21*soft)*grain;
   col=flakes*(.13+.87*cap);
   col+=red*(crack+.035*max(0.,noise(p*2.)-.53));
   if(P.y>.72&&rnd>.29)col=col*.32+red*(l2*.22+crack);
   float far=smoothstep(3.,15.,z);
   col+=mix(vec3(.013,.016,.025),vec3(.55,.56,.6),far*far*.66);
   if(mode==4)col=vec3(dot(col,vec3(.39,.44,.17)))*1.45;
 }else if(mode==8||mode==9){
   float rough=geo(p*4.+.1*noise(p*30.));
   float cracks=abs(rough-.445);
   float h=pow(sat(.86+sin(3.*p.x+2.*p.y-2.*p.z)*.37),3.)*(1.-smoothstep(.0,.036,cracks));
   col=(.021+.072*lit+.34*env+3.*lamp+.12*soft)*silver*(f+.35)*(.4+m);
   col+=amber*(.33+max(0.,-.52-N.y)*5.+T*.31)*(h+.42*h*h);
   col+=vec3(.23,.08,.025)*(.2+T*.55)*rim;
   if(mode==9)col=col*(.6+1.6*rnd)+vec3(.035);
 }else{
   float body=.013+.022*lit+.052*rim;
   float spec=.04*env+.56*bar+.76*lamp+.155*soft+.32*streak;
   vec3 gloss=vec3(.55,.55,.64)*body+silver*spec*mix(.12,1.23,rnd);
   float accent=smoothstep(.69,.91,rnd);
   float illumination=(.6+.4*sin(.38*P.z+P.y*1.37));
   col=gloss*(.4+illumination);
   col+=red*(l2*(.07+.8*accent)+accent*(.06+.33*lit+.06*noise(p*14.)))*illumination;
   col+=edge*(.04+.09*rnd)*(.19+lit)*silver;
   if(mode==1||mode==2){
       col+=.13*red*(1.-smoothstep(.10,.135,abs(H.x+H.y-.18)))*(.1+.9*accent);
       col+=vec3(.96,.96,1.)*pow(smoothstep(4.,42.,z),1.8);
   }
   if(mode==3){
      col=gloss*.83+red*(l2*(.35+.4*rnd)+accent*.35)*(.3+lit);
      col+=edge*silver*.038;
   }
   if(mode==5)col+=mix(red*.23,silver*.58,step(.56,rnd))*smoothstep(.41,.95,rnd+.28*N.y);
   if(mode==6)col=gloss*.9+vec3(.05)*pow(lit,4.)+.009+red*(.055*l2+.84*step(.83,rnd));
   if(mode==10){
     col=gloss+red*(.06+.29*lit+.19*noise(p*2.)+.16*bar)*(.23+sin(rnd*8.)*.37+.42);
     if(p.z>-1.48)col+=silver*(.09+.31*lit+.4*env);
   }
   col*=(.93+.04*f+.07*m);
 }
 frag=vec4(col,z);
}
