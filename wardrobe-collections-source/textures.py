import numpy as np
from PIL import Image
S=1024;rng=np.random.default_rng(5);fy,fx=np.meshgrid(np.fft.fftfreq(S),np.fft.fftfreq(S),indexing='ij')
def noise(sx,sy): # seamless anisotropic noise, sigma in pixels
    n=np.fft.ifft2(np.fft.fft2(rng.standard_normal((S,S)))*np.exp(-19.7*((fx*sx)**2+(fy*sy)**2))).real
    return n/n.std()
y,x=np.mgrid[0:S,0:S]/S
rgb=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
def mix(a,b,t): return rgb(a)+(rgb(b)-rgb(a))*np.clip(t,0,1)[...,None]
def save(name,col,height,strength):
    Image.fromarray(np.clip(col,0,255).astype(np.uint8)).save(f'src/tex/{name}.jpg',quality=88)
    dx=(np.roll(height,-1,1)-np.roll(height,1,1))*strength;dy=(np.roll(height,1,0)-np.roll(height,-1,0))*strength
    n=np.dstack([-dx,-dy,np.ones_like(dx)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save(f'src/tex/{name}_n.jpg',quality=90)
def wood(name,light,dark):
    warp=noise(45,260)*.55+noise(12,90)*.12
    ring=((x*11+warp)%1);late=np.exp(-((ring-.75)/.14)**2)
    fibre=noise(1,28);pore=np.clip(noise(.8,7)-1.3,0,1.5)*(.35+late)
    t=.22+.38*late+.09*fibre+.22*pore+.06*noise(30,200)+.03*noise(3,120)
    save(name,mix(light,dark,t)+noise(.6,.6)[...,None]*2,-pore*.8+fibre*.12,.9)
def marble(name,base,vein):
    w=noise(55,55)*.16+noise(14,14)*.04+noise(3,3)*.008
    a=(1-np.abs(np.sin(np.pi*(2*x+y+w*2.2))))**18;b=(1-np.abs(np.sin(np.pi*(x*3-2*y+w*4))))**40
    t=a*np.clip(.6+noise(40,40)*.35,0,1)+b*.45+noise(70,70)*.05
    save(name,mix(base,vein,t)+noise(1,1)[...,None]*1.5,t*0,.1)
wood('oak','#d3b890','#9c7a54');wood('walnut','#8a664d','#3a271b')
marble('calacatta','#efece6','#77706a');marble('nero','#1c1d1f','#c9c2b4')
c=noise(60,60)*.5+noise(14,14)*.3+noise(3,3)*.15
save('cement',mix('#aca79f','#8b857d',.45+c*.35)+noise(.7,.7)[...,None]*4,c*.3+noise(1.5,1.5)*.15,.5)
for name,a,b,tw in(('linen','#d8d0c0','#b4a891',0),('denim','#5a6e8a','#27374c',1)):
    if tw: h=np.sin(2*np.pi*(x+y)*170)+noise(1,6)*.6
    else: h=np.sin(2*np.pi*x*190)*np.clip(noise(1,30)+.7,0,2)+np.sin(2*np.pi*y*190)*np.clip(noise(30,1)+.7,0,2)
    save(name,mix(a,b,.45-h*(.16 if tw else .06)+noise(4,4)*.05),h,.45 if tw else .2)
