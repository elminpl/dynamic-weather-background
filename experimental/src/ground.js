/* MIT: elminpl, Fabio Scarparo (2026). Materiały CC0: assets/ground/README.md. */
// Dekodowanie raz na moduł; odtworzenie kontekstu ponownie tworzy tylko tekstury GL.
const groundImages=typeof createImageBitmap==='function'?await Promise.all([
  '@GROUND_COLOR@','@GROUND_PROPS@'
].map(async data=>{
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  return createImageBitmap(new Blob([bytes],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
})).catch(error=>{console.warn('DWB: materiały podłoża niedostępne',error);return null}):null;
const groundGLSL=`
uniform sampler2D uGroundColor,uGroundProps;
vec2 groundUV(vec2 p,float tile){
  return (vec2(mod(tile,2.0),floor(tile*.5))+.0625+.875*fract(p))*.5;
}
float groundCover(vec2 p){
  return smoothstep(.44,.67,noise3(vec3(p*2.7+vec2(12.,7.),6.4))+.15*noise3(vec3(p*11.,18.)));
}
vec3 groundMaterial(vec2 p,float far,float pixel,vec3 n,inout float forest,inout float direct){
  float woods=groundCover(p),soil=smoothstep(.57,.76,noise3(vec3(p*17.,4.7)))*(1.-woods);
  float herbs=smoothstep(.36,.68,noise3(vec3(p*8.+3.,12.)));
  // Dwie skale zakotwiczone w świecie; makro nie znika wraz z mipmapami trawy.
  forest=woods;
  float tile=step(.5,herbs);
  vec2 uv=groundUV(p*80.,tile),macro=groundUV(p*7.1+vec2(.31,.67),tile);
  vec3 meadow=mix(texture2D(uGroundColor,uv).rgb,texture2D(uGroundColor,macro).rgb,.36);
  vec3 litter=texture2D(uGroundColor,groundUV(p*65.,3.)).rgb;
  vec3 earth=texture2D(uGroundColor,groundUV(p*70.,2.)).rgb;
  vec3 albedo=pow(mix(mix(meadow,earth,soil*.65),litter,woods),vec3(2.2));
  // Jesień, wyschnięcie i wilgoć zmieniają materiał, zachowując jego strukturę.
  vec3 dry=vec3(dot(albedo,vec3(.30,.59,.11)))*vec3(1.16,.94,.62);
  albedo=mix(dry,albedo,.35+.65*uLand.x);
  albedo=mix(albedo,albedo*vec3(1.16,.88,.64),uLand.y*.4);
  vec3 props=mix(texture2D(uGroundProps,uv).rgb,texture2D(uGroundProps,groundUV(p*65.,3.)).rgb,woods);
  float detail=1.-smoothstep(.004,.045,far*pixel);
  vec2 bump=(props.rg*2.-1.)*.35*detail;
  vec3 normal=normalize(n+vec3(bump.x,0.,bump.y));
  vec2 light=worldXZ(uLightDir.xz);
  direct=max(0.,dot(normal,normalize(vec3(light.x,uLightDir.y,light.y))));
  // Zwarta roślinność zacienia ściółkę; wilgotny materiał ciemnieje.
  albedo*=mix(1.,.52,woods)*(1.-uRain*.24);
  float rough=max(.3,props.b),wet=uRain*(1.-woods)*detail;
  vec3 halfVector=normalize(normalize(vec3(light.x,uLightDir.y,light.y))+normalize(vec3(-p.x,.0022,-p.y)));
  albedo+=uLightCol*pow(max(0.,dot(normal,halfVector)),mix(48.,12.,rough))*wet*.035;
  return albedo;
}
`;
if(groundImages)globalThis.DWBPhysicalGround=renderer=>{
  const gl=renderer.gl;
  const textures=groundImages.map(image=>{
    const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return texture;
  });
  return {
    textures,
    cover(x,z){
      const a=terrainNoise(renderer.landNoise,x*2.7+12,z*2.7+7,6.4)+.15*terrainNoise(renderer.landNoise,x*11,z*11,18);
      const t=Math.max(0,Math.min(1,(a-.44)/.23));return t*t*(3-2*t);
    },
    shader(source){
      return source.replace('landHeight(vec2(0.0),center,origin)+.035','landHeight(vec2(0.0),center,origin)+mix(.0022,.035,mountain)')
        .replace('float near=0.0,far=.035;','float near=0.0,far=mix(.003,.035,mountain);')
        .replace('vec3 naturalLand(',groundGLSL+'\nvec3 naturalLand(')
        .replace('float snowMask=smoothstep','if(mountain<.5)albedo=groundMaterial(p,far,pxh,normal,forest,direct);\n  float snowMask=smoothstep');
    },
    bind(u){
      for(const [i,name] of ['uGroundColor','uGroundProps'].entries())if(u[name]){
        gl.activeTexture(gl.TEXTURE0+1+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.uniform1i(u[name],1+i);
      }
    },
    dispose(){for(const t of textures)gl.deleteTexture(t);textures.length=0}
  };
};
