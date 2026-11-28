"""Original synthesized game soundtrack and effects, no external samples."""
from pathlib import Path
import numpy as np, wave, subprocess, tempfile
ROOT=Path(__file__).resolve().parents[1]/'assets/audio'; SR=22050
rng=np.random.default_rng(67)
def write(path,a):
    path.parent.mkdir(parents=True,exist_ok=True); a=np.asarray(a); a=np.clip(a,-.99,.99)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        with wave.open(f.name,'wb') as w:w.setnchannels(1 if a.ndim==1 else a.shape[1]);w.setsampwidth(2);w.setframerate(SR);w.writeframes((a*32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-v','error','-y','-i',f.name,'-c:a','libvorbis','-q:a','5',str(path)],check=True)
def note(n,d,kind='lead'):
    t=np.arange(int(SR*d))/SR; f=440*2**((n-69)/12); p=2*np.pi*f*t
    if kind=='lead': a=np.sin(p)+.32*np.sin(2*p)+.13*np.sin(3*p); env=np.minimum(t/.009,1)*np.exp(-t*4.4)
    elif kind=='bass': a=np.sin(p)+.24*np.sin(2*p);env=np.minimum(t/.012,1)*np.exp(-t*3.5)
    else: a=np.sin(p)+.20*np.sin(2*p)+.08*np.sin(4*p);env=np.minimum(t/.018,1)*np.exp(-t*2.2)
    return a*env*np.minimum((d-t)/.035,1)
def song(name,bpm,root,progression,melody):
    beat=60/bpm; length=32*beat; out=np.zeros((round(length*SR),2)); N=len(out)
    def add(a,b,amp,pan=0):
        j=(round(b*beat*SR)+np.arange(len(a)))%N;out[j,0]+=a*amp*np.sqrt((1-pan)/2);out[j,1]+=a*amp*np.sqrt((1+pan)/2)
    for bar in range(8):
        base=progression[bar%len(progression)]+root; minor=bar%4 in (1,2);ch=[base,base+(3 if minor else 4),base+7,base+12]
        for i in range(8):add(note(ch[[0,2,1,3,0,2,1,2][i]]+12,beat*.66,'pad'),bar*4+i*.5,.105,-.38 if i%2 else .32)
        for i in (0,1.5,2,3.5):add(note(base-12,beat*.85,'bass'),bar*4+i,.24,0)
        for i in range(8):
            t=np.arange(int(SR*.09))/SR;hat=rng.normal(0,1,len(t))*np.exp(-t*65);add(hat,bar*4+i*.5,.025,.35)
        for i in (0,2):
            t=np.arange(int(SR*.19))/SR;k=np.sin(2*np.pi*(48*t+45*(1-np.exp(-t*32))/32))*np.exp(-t*20);add(k,bar*4+i,.20)
        for i in (1,3):
            t=np.arange(int(SR*.13))/SR;s=rng.normal(0,1,len(t))*np.exp(-t*34);add(s,bar*4+i,.045,-.2)
        for i,n in enumerate(melody[bar%len(melody)]):
            if n is None:continue
            a=note(root+n,beat*.83);add(a,bar*4+i*.5,.20,.08);add(a,bar*4+i*.5+.25,.045,.65)
    out=np.tanh(out*1.35);out*=.82/max(np.max(np.abs(out)),.001);write(ROOT/'bgm'/f'{name}.ogg',out)
mel=[[19,21,24,None,23,21,19,None],[16,19,21,19,16,None,14,16],[17,19,22,None,21,19,17,None],[19,17,16,14,12,None,14,19]]
song('home',112,60,[0,9,5,7],mel)
song('battle',142,60,[0,9,5,7],[[24,19,21,23,24,None,26,24],[21,19,16,19,21,24,23,None],[22,21,19,17,19,22,24,None],[23,21,19,14,16,17,19,None]])
song('boss',128,57,[0,8,5,7],[[12,12,15,19,17,15,12,None],[20,19,15,12,15,None,17,19],[17,17,20,24,22,20,17,None],[19,17,15,14,12,14,15,None]])
# Compact and individually normalized sound effects.
spec={'click':(.09,650,1000,.1),'jump':(.20,270,850,.08),'dash':(.22,220,80,.75),'attack':(.18,650,180,.7),'skill':(.38,300,1250,.4),'hit':(.15,180,65,.65),'hurt':(.28,250,90,.35),'heal':(.38,480,1200,.02),'chest':(.38,440,1000,.03),'correct':(.38,520,1300,.02),'wrong':(.25,360,110,.05),'switch':(.12,480,800,.06),'bossWarn':(.5,240,390,.12),'bossAttack':(.55,180,50,.8),'defeat':(.28,440,850,.12),'clear':(.7,390,1450,.02),'lose':(.65,430,100,.08),'step':(.075,105,65,.45)}
for name,(d,f0,f1,noise) in spec.items():
    t=np.arange(int(SR*d))/SR; phase=2*np.pi*(f0*t+(f1-f0)*t*t/(2*d));env=np.minimum(t/.008,1)*np.exp(-t*3/d)*np.minimum((d-t)/.025,1);a=(np.sin(phase)+.25*np.sin(phase*2)+noise*rng.normal(0,1,len(t)))*env;a=a/max(np.max(np.abs(a)),.001)*(.52 if name=='step' else .86);write(ROOT/'sfx'/f'{name}.ogg',a)
