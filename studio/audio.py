"""Synthesises the soundtrack (all original) from the animation's hit timings. usage: audio.py meta.json out.wav"""
import json,sys,wave,numpy as np
m=json.load(open(sys.argv[1]));SR=44100;clk=np.array(m['clock']);fps=m['fps'];L=len(clk)/fps
N=int(L*SR);rng=np.random.default_rng(7);dry=np.zeros(N+SR*3);wet=np.zeros(N+SR*3)
vt=lambda a:np.argmax(clk>=a-1e-6)/fps
def put(s,t,g=1,r=.25):
    i=int(max(t,0)*SR);s=s[:len(dry)-i]*g;dry[i:i+len(s)]+=s;wet[i:i+len(s)]+=s*r
T=lambda d:np.arange(int(d*SR))/SR
def band(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4);return np.fft.irfft(F,len(x))
def noise(d,lo,hi):
    x=band(rng.standard_normal(int(d*SR)),lo,hi);return x/np.abs(x).max()
def drum(f=62,d=.5):
    t=T(d);return np.sin(2*np.pi*(f*t+f*1.6*.035*(1-np.exp(-t/.035))))*np.exp(-t/(d*.28))+.25*noise(d,300,3000)*np.exp(-t/.012)
def boom(d=1.4):
    t=T(d);return np.tanh(2*np.sin(2*np.pi*(36*t+70*.06*(1-np.exp(-t/.06))))*np.exp(-t/.35))+.6*noise(d,40,900)*np.exp(-t/.18)
def clang(p=1,d=1.1):
    t=T(d);s=sum(a*np.sin(2*np.pi*f*p*t+i)*np.exp(-t/(q)) for i,(f,a,q) in enumerate([(1130,.5,.3),(1874,.6,.24),(2711,.7,.2),(3560,.5,.15),(4983,.4,.1),(6420,.3,.07)]))
    return s*.5+noise(d,2500,11000)*np.exp(-t/.02)
def thud():
    t=T(.4);return np.sin(2*np.pi*(55*t+5*(1-np.exp(-t/.03))))*np.exp(-t/.1)+.8*noise(.4,150,2200)*np.exp(-t/.035)
def whoosh(d=.28,lo=500,hi=4500):
    t=T(d);return noise(d,lo,hi)*np.sin(np.pi*t/d)**3
for i,h in enumerate(m['hits']):
    t=vt(h[0]);k=h[5] if len(h)>5 else 0;p=h[3]
    put(whoosh(),t-.17,.4)
    if k==0: put(clang(.88+.09*(i%4)),t,.42*p**.5,.5);put(thud(),t,.4*p)
    else: put(thud(),t,.95,.3)
    if p>=1: put(boom(),t,.55*p,.35)
put(whoosh(.5,300,3000),vt(1.9)-.1,.6);put(whoosh(.6,200,2000),vt(5.12)-.1,.4)
# wind bed
t=T(L);put(noise(L,150,900)*(.6+.4*np.sin(t*1.3)),0,.09)
pv=vt(m['pass'])
# taiko pattern: sparse in the standoff, driving in the fight, silent around the final cut
bt=60/152/2;s0=vt(2.05);k=0
for q in (0.05,.75,1.3): put(drum(50,.9),q,.8,.5)
while s0+k*bt<vt(8.24)-.05:
    if [1,0,0,1,0,0,1,0,1,0,1,0,1,0,1,1][k%16]: put(drum(58 if k%4 else 48),s0+k*bt,.55 if k%8 else .8,.2)
    put(whoosh(.05,6000,12000),s0+k*bt,.10 if k%2 else .18,0);k+=1
# bass + minor-pentatonic plucks
def pluck(f,d=.5):
    t=T(d);return sum(np.sin(2*np.pi*f*n*t)/n*np.exp(-t*(5+n*3)) for n in range(1,8))
sc=[0,3,5,7,10,12];mel=[0,5,4,3,4,2,1,0,3,4,5,4,3,2,1,2]
for j in range(k//2):
    q=s0+j*2*bt;put(pluck(293.66*2**(sc[mel[j%16]]/12)),q,.15,.6)
    f=73.4*[1,1,1.189,.891][(j//4)%4];b=T(2*bt);put(np.tanh(3*np.sin(2*np.pi*f*b))*np.exp(-b/.2),q,.17,.05)
# charge-up riser + heartbeat, cut to near silence, then one ringing note
a=vt(8.9);d=pv-a;t=T(d);x=t/d;put((noise(d,400,6000)*.5+np.sin(2*np.pi*(60*t+75*t*x))*.6)*x**2.2,a,.42,.3)
n=0;q=a
while q<pv-.1: put(drum(46,.35),q,.75);q+=max(.13,.5-.034*n);n+=1
put(clang(1.5,2.4)*np.exp(-T(2.4)/.9),pv,.42,1.1);put(whoosh(.2,2000,12000),pv-.08,.8,.8)
put(boom(),pv+.5,.8,.5);put(clang(1.9,.8),pv+1.55,.18,.6)
put(thud(),vt(12.5),.5,.4);put(thud(),vt(13.45),.8,.5);put(drum(44,1.4),vt(13.6)+.1,1,.7)
for j,s in enumerate([0,7,12]): put(pluck(146.83*2**(s/12),2.2),vt(13.6)+.1+j*.05,.22,.9)
ir=rng.standard_normal(int(1.8*SR))*np.exp(-T(1.8)/.38);ir=band(ir,200,6000);ir/=np.sqrt((ir**2).sum())
n=2**int(np.ceil(np.log2(len(wet)+len(ir))));rev=lambda s:np.fft.irfft(np.fft.rfft(wet,n)*np.fft.rfft(np.roll(ir,s),n),n)[:N]
out=np.stack([dry[:N]+.8*rev(0),dry[:N]+.8*rev(611)],1);out=np.tanh(out*1.15);out*=.89/np.abs(out).max()
f=np.minimum(1,np.arange(N)[::-1]/(SR*.25));out*=f[:,None]
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes())
