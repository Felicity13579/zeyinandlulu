#version 330
in vec3 pos;
in float seed;
in vec3 bary;
out vec3 P;
out vec3 localP;
out vec3 bc;
flat out float rnd;
uniform vec3 eye;
uniform mat3 M,R;
uniform float T;
uniform int mode;
void main(){
    vec3 x=pos;
    if(mode==9) x*=.21+T;
    if(mode==10){
        float a=(T*1.35+.10*x.z)*sign(seed-.42);
        if(seed==.5)a=T*.88;
        x.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*x.xy;
    }
    localP=x;
    P=R*x;
    vec3 d=M*(P-eye);
    gl_Position=vec4(d.xy,d.z*1.00033-.100016,d.z);
    rnd=seed;bc=bary;
}
