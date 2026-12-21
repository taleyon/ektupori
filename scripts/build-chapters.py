import json,os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import chapter_rules as rules
E_DIR=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","exams")
I=json.load(open(f'{E_DIR}/index.json'))
comp={s:[(cid,bn,en,re.compile(rx)) for cid,bn,en,rx in L] for s,L in rules.R.items()}
sets=re.compile(rules.SETS)
seen=set(); out={s:{} for s in rules.R}
for xi,x in enumerate(I['x']):
    for qi,q in enumerate(json.load(open(f"{E_DIR}/{x['id']}.json"))):
        text,opts,ans,sub=q[0],q[1],q[2],q[3]
        if sub not in rules.R or len(opts)!=4 or q[4]==2 or 'uttoron.academy/media' in text or any('uttoron.academy' in o for o in opts): continue
        k=re.sub(r'[^\w]','',text)+'|'+opts[ans]
        if k in seen: continue
        seen.add(k)
        hay=text+' '+opts[ans]
        cid=None
        if sub==7:
            cid='ma-set' if sets.search(hay) else next((c for c,_,_,r in comp[7][:3] if r.search(hay)),'ma-arith')
        else:
            cid=next(c for c,_,_,r in comp[sub] if r.search(hay))
        out[sub].setdefault(cid,[]).append([text,opts,ans,q[5],xi])
index=[]
for s,L in rules.R.items():
    chs=[[cid,bn,en,len(out[s].get(cid,[]))] for cid,bn,en,_ in L]
    index.append([s,chs])
    json.dump({c:out[s].get(c,[]) for c,_,_,_ in L},open(f'{E_DIR}/ch-{s}.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(index,open(f'{E_DIR}/chapters.json','w'),ensure_ascii=False,separators=(',',':'))
for s,chs in index: print(I['s'][s][0], [(c[1],c[3]) for c in chs])
