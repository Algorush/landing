import json,struct,io,base64,numpy as np
from PIL import Image
f=open('/mnt/user-data/uploads/kitchen-modular-detailed.glb','rb').read()
L=struct.unpack('<I',f[12:16])[0];g=json.loads(f[20:20+L]);B=f[28+L:];N=g['nodes'];S=1.83
im=g['images'][g['textures'][g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
v=g['bufferViews'][im['bufferView']];Image.open(io.BytesIO(B[v.get('byteOffset',0):][:v['byteLength']])).convert('RGB').resize((2048,2048)).save('src/tex/atlas.jpg',quality=82)
def acc(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    return np.frombuffer(B,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
def mat(d):
    if 'matrix' in d: return np.array(d['matrix']).reshape(4,4).T
    x,y,z,w=d.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M=np.eye(4);M[:3,:3]=R@np.diag(d.get('scale',[1,1,1]));M[:3,3]=d.get('translation',[0,0,0]);return M
def collect(i,P,o,take=False,skip=None,want=None):
    d=N[i];M=P@mat(d);take=take or d.get('name')==want
    if take and 'mesh' in d and not (skip and skip in d['name']):
        for p in g['meshes'][d['mesh']]['primitives']:
            A=p['attributes'];v=acc(A['POSITION'])@M[:3,:3].T+M[:3,3];n=acc(A['NORMAL'])@np.linalg.inv(M[:3,:3]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
            o.append((v*S,n,acc(A['TEXCOORD_0']),acc(p['indices']).ravel()))
    for c in d.get('children',[]):collect(c,M,o,take,skip,want)
b64=lambda a,t:base64.b64encode(np.ascontiguousarray(a,t).tobytes()).decode()
out={}
def prop(key,group,skip=None,turn=0):
    o=[]
    for r in g['scenes'][0]['nodes']:collect(r,np.eye(4),o,skip=skip,want=group)
    v=np.concatenate([x[0] for x in o]);nn=np.concatenate([x[1] for x in o]);uv=np.concatenate([x[2] for x in o]);idx=[];base=0
    for x in o:idx+=list(x[3]+base);base+=len(x[0])
    c,s=np.cos(turn),np.sin(turn);R=np.array([[c,0,s],[0,1,0],[-s,0,c]]);v=v@R.T;nn=nn@R.T
    lo,hi=v.min(0),v.max(0);v=v-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
    out[key]={'y':round(float(lo[1]),3),'p':b64(v,np.float32),'n':b64(nn,np.float32),'u':b64(uv,np.float32),'i':b64(idx,np.uint32),'size':(hi-lo).round(3).tolist()};print(key,out[key]['size'],len(v))
prop('hob','Hob_Group');prop('tap','Top_Sink_Group',skip='Sink slab',turn=-np.pi/2)
for k in ['OliveVase','Herbs','Cocotte','Cruets','Citrus_01','CornerHerb','Prep']:prop(k,k+'_Group')
json.dump(out,open('src/props.json','w'))
