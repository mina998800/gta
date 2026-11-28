import numpy as np, wave
SR=22050; N=SR*20; rs=np.random.RandomState(3)
n=rs.randn(N); k=np.ones(60)/60; low=np.convolve(n,k,'same'); rum=np.convolve(rs.randn(N),np.ones(400)/400,'same')
out=0.5*low+3*rum
t=np.arange(N)/SR
out*= (0.8+0.2*np.sin(2*np.pi*t/20*3))
def horn(start,f,d):
    s=int(start*SR); tt=np.arange(int(SR*d))/SR; w=(np.sign(np.sin(2*np.pi*f*tt))+np.sign(np.sin(2*np.pi*f*1.26*tt)))*0.25*np.minimum(1,tt*60)*np.minimum(1,(d-tt)*60)
    out[s:s+len(w)]+=w*0.35
for st,f in [(3,410),(3.4,410),(9,350),(14.2,430),(14.45,430),(17.5,380)]: horn(st,f,0.22 if st%1 else 0.35)
out=out/np.max(np.abs(out))*0.8
w=wave.open('/tmp/amb.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
