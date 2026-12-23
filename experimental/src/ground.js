/* MIT: elminpl, Fabio Scarparo (2026). Materiały CC0: assets/ground/README.md. */
// Dekodowanie raz na moduł; odtworzenie kontekstu ponownie tworzy tylko tekstury GL.
const groundImages=typeof createImageBitmap==='function'?await Promise.all([
  '@GROUND_COLOR@','@GROUND_PROPS@'
].map(async data=>{
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  return createImageBitmap(new Blob([bytes],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
})).catch(error=>{console.warn('DWB: materiały podłoża niedostępne',error);return null}):null;
const groundGLSL=`
uniform sampler2D uGroundColor,uGroundProps,uCanopy;
uniform float uCanopyActive,uCanopyOrigin,uCanopySpan;
vec2 groundUV(vec2 p,float tile){
  return (vec2(mod(tile,2.0),floor(tile*.5))+.0625+.875*fract(p))*.5;
}
float groundCover(vec2 p){
  return smoothstep(.44,.67,noise3(vec3(p*2.7+vec2(12.,7.),6.4))+.15*noise3(vec3(p*11.,18.)));
}
float mountainHabitat(float height,float ny){
  return (1.-smoothstep(1.3,1.7,height))*smoothstep(.72,.94,ny);
}
// Kierunkowy cień objętości koron; bez zaciemniania rozproszonego światła nieba.
float canopyShadow(vec2 p,float height,vec3 light){
  if(uCanopyActive<.5||light.y<.01)return 1.;
  if(uScenery<1.5)height-=uCanopyOrigin;
  float base=height+.0006;
  float visibility=1.,d=.003;
  for(int i=0;i<15;i++){
    vec2 uv=(p+light.xz*d)/3.6+.5;
    if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
    vec3 canopy=texture2D(uCanopy,uv).rgb;
    float cover=canopy.b,top=canopy.r*.5/max(cover,.001),bottom=canopy.g*.5/max(cover,.001);
    if(uScenery<1.5){top=canopy.r*uCanopySpan/max(cover,.001);bottom=canopy.g*uCanopySpan/max(cover,.001);}
    float ray=base+light.y*d,penumbra=.001+d*.012;
    float hit=smoothstep(bottom-penumbra,bottom+penumbra,ray)*(1.-smoothstep(top-penumbra,top+penumbra,ray));
    visibility=min(visibility,1.-hit*cover*.85);
    d*=1.34;
  }
  return visibility;
}
vec3 groundMaterial(vec2 p,float far,float pixel,float height,vec3 n,inout float forest,inout float direct){
  float woods=groundCover(p),soil=smoothstep(.57,.76,noise3(vec3(p*17.,4.7)))*(1.-woods);
  if(uScenery<1.5)woods*=mountainHabitat(height,n.y);
  float herbs=smoothstep(.36,.68,noise3(vec3(p*8.+3.,12.)));
  // Dwie skale zakotwiczone w świecie; makro nie znika wraz z mipmapami trawy.
  forest=woods;
  vec2 uv=groundUV(p*80.,0.),uvHerbs=groundUV(p*80.,1.);
  vec2 macro=p*7.1+vec2(.31,.67);
  vec3 fine=mix(texture2D(uGroundColor,uv).rgb,texture2D(uGroundColor,uvHerbs).rgb,herbs);
  vec3 broad=mix(texture2D(uGroundColor,groundUV(macro,0.)).rgb,texture2D(uGroundColor,groundUV(macro,1.)).rgb,herbs);
  vec3 meadow=mix(fine,broad,.36);
  vec3 litter=texture2D(uGroundColor,groundUV(p*65.,3.)).rgb;
  vec3 earth=texture2D(uGroundColor,groundUV(p*70.,2.)).rgb;
  vec3 albedo=pow(mix(mix(meadow,earth,soil*.65),litter,woods),vec3(2.2));
  // Jesień, wyschnięcie i wilgoć zmieniają materiał, zachowując jego strukturę.
  vec3 dry=vec3(dot(albedo,vec3(.30,.59,.11)))*vec3(1.16,.94,.62);
  albedo=mix(dry,albedo,.35+.65*uLand.x);
  albedo=mix(albedo,albedo*vec3(1.16,.88,.64),uLand.y*.4);
  vec3 props=mix(mix(texture2D(uGroundProps,uv).rgb,texture2D(uGroundProps,uvHerbs).rgb,herbs),texture2D(uGroundProps,groundUV(p*65.,3.)).rgb,woods);
  float detail=1.-smoothstep(.004,.045,far*pixel);
  vec2 bump=(props.rg*2.-1.)*.35*detail;
  vec3 normal=normalize(n+vec3(bump.x,0.,bump.y));
  vec2 light=worldXZ(uLightDir.xz);
  vec3 sun=normalize(vec3(light.x,uLightDir.y,light.y));
  float shade=1.;
  if(uScenery<1.5){float raw=max(0.,dot(n,sun));shade=raw>.00001?direct/raw:0.;}
  float canopy=canopyShadow(p,height,sun);
  direct=max(0.,dot(normal,sun))*canopy*shade;
  // Zwarta roślinność zacienia ściółkę; wilgotny materiał ciemnieje.
  albedo*=mix(1.,.52,woods)*(1.-uRain*.24);
  float rough=max(.3,props.b),wet=uRain*(1.-woods)*detail;
  vec3 halfVector=normalize(normalize(vec3(light.x,uLightDir.y,light.y))+normalize(vec3(-p.x,.0022,-p.y)));
  float wetShade=uScenery<1.5?shade*canopy:1.;
  albedo+=wetShade*uLightCol*pow(max(0.,dot(normal,halfVector)),mix(48.,12.,rough))*wet*.035*movingCloudShadow(vec3(p.x,height,p.y));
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
  const canopyTexture=gl.createTexture();textures.push(canopyTexture);
  gl.bindTexture(gl.TEXTURE_2D,canopyTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return {
    textures,
    canopy(groups,mountain=false){
      this.canopyOrigin=0;this.canopySpan=.5;
      if(mountain){
        let low=Infinity,high=-Infinity;
        for(const group of [groups[0],groups[1],groups[3]])for(let k=0;k<group.length;k+=8){low=Math.min(low,group[k+1]);high=Math.max(high,group[k+1]+group[k+3]*1.1)}
        if(Number.isFinite(low)){this.canopyOrigin=low-.01;this.canopySpan=Math.max(.5,high-this.canopyOrigin+.01)}
      }
      const origin=this.canopyOrigin,span=this.canopySpan;
      // Elipsoidalne obwiednie koron na mapie świata ±1,8 km, niezależnej od kamery.
      const size=1024,metres=3.6/size,data=new Uint8Array(size*size*4),field=new Float32Array(size*size*3);
      for(const group of [groups[0],groups[1],groups[3]])for(let k=0;k<group.length;k+=8){
        const [x,y,z,h]=group.slice(k,k+4),radius=h*.58;
        const x0=Math.max(0,Math.floor((x-radius+1.8)/metres)),x1=Math.min(size-1,Math.ceil((x+radius+1.8)/metres));
        const z0=Math.max(0,Math.floor((z-radius+1.8)/metres)),z1=Math.min(size-1,Math.ceil((z+radius+1.8)/metres));
        for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){
          const q=((ix+.5)*metres-1.8-x)**2+((iz+.5)*metres-1.8-z)**2,r=q/(radius*radius);
          if(r>=1)continue;
          const coverage=Math.min(1,(1-r)*4),vertical=Math.sqrt(1-r),i=(iz*size+ix)*3;
          const top=(y-origin+h*(.62+.42*vertical))/span,bottom=(y-origin+h*(.62-.38*vertical))/span;
          const old=field[i+2];
          field[i]=Math.max(top,field[i]);
          field[i+1]=old?Math.min(bottom,field[i+1]):bottom;
          field[i+2]=Math.max(old,coverage);
        }
      }
      // Pakowanie po połączeniu koron: bez wzmacniania błędu kwantyzacji w nakładkach.
      for(let pixel=0;pixel<size*size;pixel++){
        const f=pixel*3,i=pixel*4,coverage=field[f+2];
        data[i]=Math.round(field[f]*coverage*255);
        data[i+1]=Math.round(field[f+1]*coverage*255);
        data[i+2]=Math.round(coverage*255);data[i+3]=255;
      }
      gl.bindTexture(gl.TEXTURE_2D,canopyTexture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
      this.canopyReady=true;
    },
    cover(x,z){
      const a=terrainNoise(renderer.landNoise,x*2.7+12,z*2.7+7,6.4)+.15*terrainNoise(renderer.landNoise,x*11,z*11,18);
      const t=Math.max(0,Math.min(1,(a-.44)/.23));return t*t*(3-2*t);
    },
    shader(source){
      return source.replace('landHeight(vec2(0.0),center,origin)+.035','landHeight(vec2(0.0),center,origin)+.0022')
        .replace('float near=0.0,far=.035;','float near=0.0,far=mix(.003,.035,mountain);')
        .replace('vec3 naturalLand(',groundGLSL+'\nvec3 naturalLand(')
        .replace('float snowMask=smoothstep','if(mountain<.5)albedo=groundMaterial(p,far,pxh,h,normal,forest,direct);else{float habitat=mountainHabitat(h,normal.y);if(habitat>0.){vec3 old=albedo;float light=direct,woods=forest;vec3 photo=groundMaterial(p,far,pxh,h,normal,forest,direct);albedo=mix(old,photo,habitat);direct=mix(light,direct,habitat);forest=mix(woods,forest,habitat);}}\n  float snowMask=smoothstep');
    },
    bind(u,s,v){
      if(u.uCanopy){gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,canopyTexture);gl.uniform1i(u.uCanopy,5)}
      if(u.uCanopyOrigin)gl.uniform1f(u.uCanopyOrigin,this.canopyOrigin||0);
      if(u.uCanopySpan)gl.uniform1f(u.uCanopySpan,this.canopySpan||.5);
      if(u.uCanopyActive)gl.uniform1f(u.uCanopyActive,this.canopyReady&&v.plants!==false?1:0);
      for(const [i,name] of ['uGroundColor','uGroundProps'].entries())if(u[name]){
        gl.activeTexture(gl.TEXTURE0+1+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.uniform1i(u[name],1+i);
      }
    },
    dispose(){for(const t of textures)gl.deleteTexture(t);textures.length=0}
  };
};
