# 본문 길잡이: tools/guide/ 의 원고를 성경 본문(krv)과 대조하고 guide.json 을 만듦.  실행: python3 tools/build-guide.py
# 원고: 책소개.txt(책|제목|배경|읽는 요령), 낱말.txt(낱말|찾는 식|뜻, *는 신약에서만), 숫자로 시작하는 파일(#책, 장|제목|줄거리)
# NAME, QUOTE 로 나오는 줄은 그 장 본문에 없는 이름이나 인용이니 눈으로 확인할 것
import json,re,glob,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
P=json.load(open(R+'people.json'))
C="GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split()
n=lambda t:re.sub(r'[^가-힣]','',t)
B={c:json.load(open(R+f'krv/{c}.json')) for c in C}
S=R+'tools/guide/'
books={}
for l in open(S+'책소개.txt'):
  c,*r=l.rstrip('\n').split('|'); assert len(r)==3 and c in C and c not in books,l; books[c]=r
assert len(books)==66
names={x[0] for x in P if len(x[0])>=2}
ch={};cur=None
for f in sorted(glob.glob(S+'[0-9]*.txt')):
  for l in open(f):
    l=l.rstrip('\n')
    if not l: continue
    if l[0]=='#': cur=l[1:]; assert cur in C and cur not in ch,cur; ch[cur]=[]; continue
    a=l.split('|'); assert len(a)==3 and int(a[0])==len(ch[cur])+1,l
    ch[cur].append(a[1:]); i=int(a[0]); T=n(''.join(t for _,t in B[cur][i-1]))
    s=a[1]+' '+a[2]
    if len(a[1])>22 or not 45<=len(a[2])<=170: print('LEN',cur,i,len(a[1]),len(a[2]))
    if re.search('[—→]',s): print('CH',l)
    bad=[]
    for w in re.findall('[가-힣]+',s):
      m=max((x for x in names if w.startswith(x)),key=len,default=None)
      if m and m not in T: bad.append(m+'('+w+')')
    if bad: print('NAME',cur,i,*bad)
    for q in re.findall("'([^']+)'",s):
      if n(q) not in T: print('QUOTE',cur,i,q)
for c in ch: assert len(ch[c])==len(B[c]),(c,len(ch[c]),len(B[c]))
print(sum(map(len,ch.values())),'장')
# 오늘의 묵상 질문: tools/questions/*.txt (#책, 그다음 한 줄에 한 장씩. 한 장에 둘 이상이면 | 로 나눔)
ask={};cur=None
for f in sorted(glob.glob(R+'tools/questions/*.txt')):
  for l in open(f):
    l=l.strip()
    if not l: continue
    if l[0]=='#': cur=l[1:]; assert cur in C and cur not in ask,cur; ask[cur]=[]; continue
    q=l.split('|'); ask[cur].append(q); i=len(ask[cur]); assert i<=len(B[cur]),(cur,i); T=n(''.join(t for _,t in B[cur][i-1]))
    for x in q:
      if not 10<=len(x)<=60 or x[-1]!='?' or re.search('[—→]',x): print('ASK',cur,i,x)
      for y in re.findall("'([^']+)'",x):
        if n(y) not in T: print('ASKQ',cur,i,x)
for c in C: assert len(ask[c])==len(B[c]),(c,len(ask[c]),len(B[c]))
SKIP={('바알','1CH')}   # 사람 이름
words=[];wd=[]
for l in open(S+'낱말.txt'):
  w,x=l.rstrip('\n').split('|',1); r,d=x.rsplit('|',1); wd.append((w.rstrip('*'),re.compile(r),w[-1]=='*')); words.append([w.rstrip('*'),d])
# 그 장에 나오는 주요 인물(많이 나오는 순서로 6명)과 어려운 낱말(드문 낱말부터 5개)
# 이스라엘은 대부분 나라 이름이므로 야곱은 창세기이거나 그 장에 '야곱'이 있을 때만 넣음. 예수님은 넣지 않음
JESUS,JACOB=2374,2683; assert P[JESUS][0]=='예수' and P[JACOB][0]=='이스라엘'
who={}
for i,p in enumerate(P):
  if not p[11] or not p[9] or i==JESUS: continue
  for b in p[9].split(';'):
    k,l=b.split(':')
    for r in l.split(','): who.setdefault((int(k),int(r.split('.')[0])),{}).setdefault(i,0); who[(int(k),int(r.split('.')[0]))][i]+=1
cnt=[sum(1 for c in C for vs in B[c] if r.search(" ".join(t for _,t in vs))) for w,r,nt in wd]
out={"b":[books[c] for c in C],"w":words,"c":{}}
for bi,c in enumerate(C):
  out["c"][c]=[]
  for j,vs in enumerate(B[c]):
    T=' '.join(t for _,t in vs); f=[]
    for k,(w,r,nt) in enumerate(wd):
      m=r.search(T)
      if m and not (nt and bi<39) and (w,c) not in SKIP: f.append((m.start(),k))
    ps=sorted(who.get((bi,j+1),{}).items(),key=lambda x:-x[1]); ps=[x for x in ps if x[0]!=JACOB or bi==0 or '야곱' in T][:6]
    out["c"][c].append([*(ch[c][j] if c in ch else ["",""]),[[i,'야곱' if i==JACOB else P[i][0]] for i,_ in ps],[k for _,k in sorted(sorted(f,key=lambda x:cnt[x[1]])[:5])],ask[c][j]])
json.dump(out,open(R+'guide.json','w'),ensure_ascii=False,separators=(',',':'))
