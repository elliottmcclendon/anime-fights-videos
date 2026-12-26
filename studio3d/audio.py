"""Original synthesised soundtrack from the animation's timings. usage: audio.py meta.json out.wav"""
import json,sys,wave,numpy as np
m=json.load(open(sys.argv[1]));SR=44100;clk=np.array(m['clock']);fps=m['fps'];L=len(clk)/fps;N=int(L*SR);rng=np.random.default_rng(11)
dry=np.zeros((N+SR*4,2));wet=np.zeros(N+SR*4);duck=np.ones(N+SR*4);mus=np.zeros(N+SR*4)
vt=lambda a:np.argmax(clk>=a-1e-6)/fps;T=lambda d:np.arange(int(d*SR))/SR
def put(s,t,g=1,r=.25,pan=0):
    i=int(max(t,0)*SR);s=s[:len(dry)-i]*g;dry[i:i+len(s),0]+=s*(1-max(0,pan)*.6);dry[i:i+len(s),1]+=s*(1+min(0,pan)*.6);wet[i:i+len(s)]+=s*r
def muz(s,t,g=1,r=.3):
    i=int(max(t,0)*SR);s=s[:len(mus)-i]*g;mus[i:i+len(s)]+=s;wet[i:i+len(s)]+=s*r*.6
def band(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(F/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4),len(x))
def noise(d,lo,hi):
    x=band(rng.standard_normal(int(d*SR)),lo,hi);return x/np.abs(x).max()
def drum(f=60,d=.5):
    t=T(d);return np.sin(2*np.pi*(f*t+f*.056*(1-np.exp(-t/.035))))*np.exp(-t/(d*.28))+.2*noise(d,300,3000)*np.exp(-t/.012)
def boom(d=2):
    t=T(d);return np.tanh(2.2*np.sin(2*np.pi*(33*t+4.5*(1-np.exp(-t/.07))))*np.exp(-t/.5))+.7*noise(d,40,700)*np.exp(-t/.3)
def punch():
    t=T(.35);return 1.1*np.sin(2*np.pi*(58*t+6*(1-np.exp(-t/.025))))*np.exp(-t/.08)+noise(.35,200,2600)*np.exp(-t/.03)+.4*noise(.35,2500,9000)*np.exp(-t/.008)
def whoosh(d=.26,lo=400,hi=4200):
    t=T(d);return noise(d,lo,hi)*np.sin(np.pi*t/d)**3
def rubble(d=2.6,n=60):
    o=np.zeros(int(d*SR));
    for _ in range(n):
        a=rng.random()**1.7*(d-.2);i=int(a*SR);q=.05+rng.random()*.1;s=noise(q,90+rng.random()*300,800+rng.random()*3000)*np.exp(-T(q)/(.012+rng.random()*.025))*(rng.random()*.8+.2);o[i:i+len(s)]+=s[:len(o)-i]
    return o+.5*noise(d,40,500)*np.exp(-T(d)/.7)
def glass(d=.9):
    t=T(d);return sum(np.sin(2*np.pi*rng.uniform(2200,8500)*t)*np.exp(-t/rng.uniform(.04,.22))*(t>q)*rng.uniform(.3,1) for q in rng.random(9)*.12)/6+.5*noise(d,4000,13000)*np.exp(-t/.04)
def zap(d):
    s=noise(d,900,9000)*(rng.random(int(d*60)+1).repeat(SR//60+1)[:int(d*SR)]>.62);return s*np.sin(np.pi*T(d)/d)**.4+.25*np.sign(np.sin(2*np.pi*110*T(d)))*.3
def saw(f,d,a=.01,q=1):
    t=T(d);return sum(np.sin(2*np.pi*f*(1+dt)*n*t+n)/n for n in range(1,9) for dt in(-.004,.004))*np.minimum(1,t/a)*np.exp(-t*q)*np.minimum(1,(d-t)/.03)*.4
R=T(L);put(noise(L,900,9000)*.075+noise(L,120,600)*.06,0,1,0)
for i,(t0,fr,p,pw,*k) in enumerate(m['hits']):
    t=vt(t0);put(whoosh(),t-.17,.5);put(punch(),t,.75*pw**.6,.35);duck[int(t*SR):int((t+.14)*SR)]=.55
    if k and not k[0] : put(glass(),t,.3,.5)
    if pw>1.2: put(boom(),t,.7,.4)
seen=set()
for e in m['events']:
    t=vt(e[0]);k=e[1]
    if k=='crater': put(boom(),t,.32*e[5],.35);put(rubble(2.2,45),t+.05,.35*e[5],.3)
    if k=='crater' and len(e)>6: put(glass(),t,.35,.4);put(whoosh(.3,900,7000),t-.25,.35)
    if k=='col' and round(t,1) not in seen: seen.add(round(t,1));put(boom(2.4),t,.6,.4);put(rubble(3,110),t,.6,.35);put(rubble(2.5,60),t+.5,.45,.35,.4)
    if k=='flash': th=noise(3,30,420)*np.exp(-T(3)/.9)*(.6+.4*np.sin(T(3)*23));put(th,t+.05,.5,.3)
    if k=='thud': put(drum(52,.5),t,.5)
for a,b,g in((3.4,4.9,.10),(13,15.7,.13),(16,17,.13),(21.4,23.1,.2)): put(zap(vt(b)-vt(a)),vt(a),g,.2)
# score: D minor, 150bpm, sections cut to the story beats
b=60/150;ch=[[146.83,174.61,220],[116.54,146.83,174.61],[130.81,164.81,196],[110,138.59,164.81]]
def pad(t0,t1,c,g):
    d=t1-t0;[muz(saw(f/2,d,.5,.05),t0,g/3,.8) for f in ch[c]]
pad(0,vt(5.05),0,.16);[muz(drum(46,1),q,.6,.6) for q in(.05,.9,1.7,2.6,3.45,4.1,4.55)]
def drive(t0,t1,lv=1):
    n=0;t=t0
    while t<t1-.05:
        s=n%16;c=(n//16)%4;root=ch[c][0]/2
        if s in(0,3,6,10,12): muz(drum(56,.4),t,.75*lv,.1)
        if s in(4,12): muz(noise(.22,900,7000)*np.exp(-T(.22)/.06),t,.42*lv,.35)
        muz(noise(.05,7000,14000)*np.exp(-T(.05)/.012),t,.13*lv,0)
        muz(np.tanh(2.5*saw(root,b/2,.004,5)),t,.20*lv,.05)
        if s in(0,3,6,8,11,14): 
            f=ch[c][[0,1,2,1,2,0][[0,3,6,8,11,14].index(s)]]*(4 if s==11 else 2);muz(saw(f,.42,.005,5),t,.12*lv,.6)
        n+=1;t+=b/2
drive(vt(5.05),vt(7.22));pad(vt(8.4),vt(13.0),1,.15);[muz(drum(44,1.1),q,.5,.6) for q in np.arange(vt(9),vt(12.9),1.0)]
drive(vt(13.0),vt(18.46),1.05);pad(vt(19.3),vt(21.4),3,.15)
d=vt(23.02)-vt(21.4);x=T(d)/d;muz((noise(d,300,7000)*.5+np.sin(2*np.pi*(55*T(d)+60*T(d)*x)))*x**2,vt(21.4),.45);q=vt(21.4);n=0
while q<vt(22.95): muz(drum(50,.3),q,.75);q+=max(.1,.36-.03*n);n+=1
f0=vt(23.03);put(boom(3),f0,.9,.6);pad(f0+.3,L,0,.2);[muz(saw(f,3,.01,1.1),f0+.35,.14,1) for f in(146.83,220,293.66,440)]
ir=rng.standard_normal(int(2*SR))*np.exp(-T(2)/.45);ir=band(ir,180,6000);ir/=np.sqrt((ir**2).sum());n=2**int(np.ceil(np.log2(len(wet)+len(ir))));W=np.fft.rfft(wet,n)
rev=lambda s:np.fft.irfft(W*np.fft.rfft(np.roll(ir,s),n),n)[:N];o=np.stack([dry[:N,c]+mus[:N]*duck[:N]*.8+.55*rev(c*613) for c in(0,1)],1)
o=np.tanh(o*.95);o*=.88/np.abs(o).max();o*=np.minimum(1,np.arange(N)[::-1]/(SR*.4))[:,None]
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*32767).astype('<i2').tobytes())
