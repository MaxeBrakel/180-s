#!/usr/bin/env python3
"""Macht eine MP3 lauter oder leiser, ohne sie neu zu packen (Schritte von 1,5 dB, der Klang bleibt gleich).
Aufruf: python3 tools/mp3laut.py <schritte> datei.mp3 ...   z. B. 1 oder -2
Geändert wird nur das Feld global_gain je Block, wie bei mp3gain.
"""
import sys
BR={3:[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320],2:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160]}
SR={3:[44100,48000,32000],2:[22050,24000,16000],0:[11025,12000,8000]}
def lauter(b,n):
    b=bytearray(b);p=0;z=0
    if b[:3]==b'ID3':p=10+(b[6]<<21|b[7]<<14|b[8]<<7|b[9])
    def bits(o,l):return int.from_bytes(b[o//8:o//8+4],'big')>>(32-o%8-l)&(1<<l)-1
    def setz(o,l,v):
        i=o//8;s=32-o%8-l;w=int.from_bytes(b[i:i+4],'big');m=(1<<l)-1;b[i:i+4]=(w&~(m<<s)|v<<s).to_bytes(4,'big')
    while p+4<len(b):
        if b[p]!=255 or b[p+1]&0xE6!=0xE2:p+=1;continue   # nur Layer III
        v=b[p+1]>>3&3;br=b[p+2]>>4;sr=b[p+2]>>2&3
        if v==1 or br in(0,15) or sr==3:p+=1;continue
        crc=not b[p+1]&1;mono=b[p+3]>>6==3;L=(144 if v==3 else 72)*BR[3 if v==3 else 2][br]*1000//SR[v][sr]+(b[p+2]>>1&1)
        if crc:raise SystemExit('Datei hat Prüfsummen, die passen danach nicht mehr')
        o=(p+4)*8;ch=1 if mono else 2;si=17 if v==3 and mono else 32 if v==3 else 9 if mono else 17
        if b[p+4+si:p+8+si] not in(b'Xing',b'Info'):
            o+=((9+5+4) if mono else (9+3+8)) if v==3 else (8+1 if mono else 8+2)
            for _ in range((2 if v==3 else 1)*ch):
                g=bits(o+21,8)
                if g:setz(o+21,8,max(1,min(255,g+n)))
                o+=59 if v==3 else 63
            z+=1
        p+=L
    return bytes(b),z
if __name__=='__main__':
    n=int(sys.argv[1])
    for f in sys.argv[2:]:
        d,z=lauter(open(f,'rb').read(),n);open(f,'wb').write(d);print(f,z,'Blöcke,',n*1.5,'dB')
