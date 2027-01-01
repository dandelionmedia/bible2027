# 오늘 본문 퀴즈: tools/quiz/ 의 원고를 성경 본문(krv)과 대조하고 quiz.json 을 만듦.  실행: python3 tools/build-quiz.py
# 원고: #책 다음 줄마다 장:절|문제|정답|오답|오답 (근거 절이 이어지면 6-7처럼). 장마다 한 문제, 1장부터 차례로
# ANSWER 로 나오는 줄은 정답의 낱말이 근거 절에 그대로 없는 것이니 눈으로 확인할 것
# quiz.json = {책: [[첫 절, 끝 절, 문제, [보기 셋], 정답 번호]]}
import json,re,glob,os,random
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
out={};cur=None
def done():
  if cur: assert len(out[cur])==len(B),(cur,len(out[cur]),len(B))
for f in sorted(glob.glob(R+'tools/quiz/[0-9]*.txt')):
  for l in open(f,encoding='utf-8'):
    l=l.rstrip('\n')
    if not l: continue
    if l[0]=='#': done(); cur=l[1:]; assert cur not in out,cur; out[cur]=[]; B=json.load(open(R+f'krv/{cur}.json',encoding='utf-8')); continue
    r,q,*o=l.split('|'); assert len(o)==3 and len(set(o))==3 and q.endswith('?'),l
    c,v=r.split(':'); a,b=(int(x) for x in (v.split('-')*2)[:2]); assert int(c)==len(out[cur])+1 and a<=b,l
    # 절이 '10~11'처럼 묶인 곳도 있음
    t=[x[1] for x in B[int(c)-1] if int(x[0].split('~')[0])<=b and int(x[0].split('~')[-1])>=a]; assert t,l
    t=' '.join(t).replace(' ','')
    if [w for w in re.findall('[가-힣]+',o[0]) if w[:2] not in t]: print('ANSWER',cur,l)
    s=o[:]; random.Random(cur+c).shuffle(s); out[cur].append([a,b,q,s,s.index(o[0])])
done(); assert len(out)==66
n=[x[4] for c in out.values() for x in c]; print(len(n),'문제, 정답 자리',[n.count(i) for i in range(3)])
json.dump(out,open(R+'quiz.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
