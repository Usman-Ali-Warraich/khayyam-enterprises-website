const {chromium}=require('playwright-core'),fs=require('fs');
const [,,scene,out,W,H,SPP,turns,cam,look,fov,ground]=process.argv;
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage();p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log(''+e));await p.goto('about:blank');
const frag=['common.glsl',scene+'.glsl','tail.glsl'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
let i=0;for(const t of turns.split(',')){const t0=Date.now();const u=await p.evaluate(async({frag,W,H,SPP,t,cam,look,fov,ground})=>{
 if(!window.S){const c=new OffscreenCanvas(W,H),gl=c.getContext('webgl2',{powerPreference:'high-performance'});const e=gl.getExtension('WEBGL_debug_renderer_info');console.log(gl.getParameter(e.UNMASKED_RENDERER_WEBGL));gl.getExtension('EXT_color_buffer_float');
 const P=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`],[gl.FRAGMENT_SHADER,frag]]){const s1=gl.createShader(k);gl.shaderSource(s1,s);gl.compileShader(s1);if(!gl.getShaderParameter(s1,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s1);gl.attachShader(P,s1);}gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw gl.getProgramInfoLog(P);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);for(let i=0;i<2;i++){const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,W,H);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0);}gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.getExtension('EXT_float_blend');window.S={gl,P};}
 const {gl,P}=S;gl.useProgram(P);const U=n=>gl.getUniformLocation(P,n);gl.viewport(0,0,W,H);gl.uniform2f(U('uRes'),W,H);gl.uniform1f(U('uTurn'),t);gl.uniform3f(U('uCam'),...cam);gl.uniform3f(U('uLook'),...look);gl.uniform1f(U('uFov'),fov);gl.uniform3f(U('uGround'),...ground);
 gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.enable(gl.SCISSOR_TEST);const T=256;const px=new Float32Array(4);
 for(let s=0;s<SPP;s++){gl.uniform1i(U('uSeed'),s);for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){gl.scissor(x,y,T,T);gl.drawArrays(gl.TRIANGLES,0,3);}if(s%2==1){gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);await 0;}}
 const A=new Float32Array(W*H*4),B=new Float32Array(W*H*4);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,A);gl.readBuffer(gl.COLOR_ATTACHMENT1);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,B);
 const O=new Uint8ClampedArray(W*H*4),film=x=>{x*=.80;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return Math.pow(Math.max(0,Math.min(1,x)),1/2.2)*255};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,o=((H-1-y)*W+x)*4,a=A[i+3]/SPP,sf=B[i+2]/SPP;let sh=sf>0&&B[i+1]>0?(1-B[i]/B[i+1])*sf*.62:0;const al=a+sh;if(al<=0)continue;for(let k=0;k<3;k++){const c=a>0?film(A[i+k]/A[i+3]):0,s=[70,30,14][k];O[o+k]=(c*a+s*sh)/al;}O[o+3]=al*255;}
 const c2=new OffscreenCanvas(W,H);c2.getContext('2d').putImageData(new ImageData(O,W,H),0,0);const bl=await c2.convertToBlob({type:'image/png'});const bu=new Uint8Array(await bl.arrayBuffer());let s='';for(let i=0;i<bu.length;i+=32768)s+=String.fromCharCode.apply(null,bu.subarray(i,i+32768));return btoa(s);
},{frag,W:+W,H:+H,SPP:+SPP,t:+t,cam:cam.split(',').map(Number),look:look.split(',').map(Number),fov:+fov,ground:ground.split(',').map(Number)});
fs.writeFileSync(turns.includes(',')?out.replace('.png','-'+String(i++).padStart(2,'0')+'.png'):out,Buffer.from(u,'base64'));console.log(t,(Date.now()-t0)/1000+'s');}
await b.close()})().catch(e=>{console.log(String(e).slice(0,1500));process.exit(1)});
