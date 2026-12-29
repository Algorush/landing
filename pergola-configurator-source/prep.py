import json,struct,io,base64,numpy as np
from PIL import Image
f=open('/mnt/user-data/uploads/pergola-set-edited.glb','rb').read()
L=struct.unpack('<I',f[12:16])[0];g=json.loads(f[20:20+L]);B=f[28+L:]
def view(i):v=g['bufferViews'][i];o=v.get('byteOffset',0);return B[o:o+v['byteLength']]
keys={'golden oak':'oak','warm ivory':'linen','Solar mesh':'mesh','red cedar':'cedar'}
for im in g['images']:
    k=next(v for a,v in keys.items() if a in im['name'])+('_n' if 'Normal' in im['name'] else '')
    p=Image.open(io.BytesIO(view(im['bufferView']))).convert('RGB');p.thumbnail((1024,1024));p.save(f'src/tex/{k}.jpg',quality=86);print(k,p.size)
def acc(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8}[a['componentType']];n={'SCALAR':1,'VEC3':3}[a['type']]
    return np.frombuffer(B,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
def mat(d):
    if 'matrix' in d: return np.array(d['matrix']).reshape(4,4).T
    x,y,z,w=d.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M=np.eye(4);M[:3,:3]=R@np.diag(d.get('scale',[1,1,1]));M[:3,3]=d.get('translation',[0,0,0]);return M
out=[]
def walk(i,P):
    d=g['nodes'][i];M=P@mat(d)
    if 'mesh' in d and d['name'].startswith(('06 Leaf canopy','06 Winding')):
        for p in g['meshes'][d['mesh']]['primitives']:
            m=g['materials'][p['material']]
            out.append((acc(p['attributes']['POSITION'])@M[:3,:3].T+M[:3,3],acc(p['indices']).ravel(),m['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1])[:3]))
    for c in d.get('children',[]):walk(c,M)
walk(g['scenes'][0]['nodes'][0],np.eye(4))
a=np.concatenate([o[0] for o in out]);lo,hi=a.min(0),a.max(0);print(len(out),len(a),lo,hi)
b64=lambda x:base64.b64encode(x.tobytes()).decode()
# positions normalised: x,z in -0.5..0.5, y in model units relative to the top
json.dump([{'c':c,'p':b64((((v-[(lo[0]+hi[0])/2,hi[1],(lo[2]+hi[2])/2])/[hi[0]-lo[0],.59,hi[2]-lo[2]])*30000).astype(np.int16)),'i':b64(i.astype(np.uint32))} for v,i,c in out],open('src/wisteria.json','w'))
