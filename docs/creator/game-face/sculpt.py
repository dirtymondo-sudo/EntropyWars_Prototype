from fit import *
from collections import defaultdict
SC=.38e-3
# components
par=list(range(len(hd)))
def fnd(a):
    while par[a]!=a: par[a]=par[par[a]]; a=par[a]
    return a
for a,b_ in E: par[fnd(a)]=fnd(b_)
# weld by base idx
bh=BI[hd]; first={}
for i,b_ in enumerate(bh):
    if b_ in first: par[fnd(i)]=fnd(first[b_])
    else: first[b_]=i
comp=defaultdict(list)
for i in range(len(hd)): comp[fnd(i)].append(i)
Q,o=build(DEF)
if __name__=='__main__':
    for c,v in sorted(comp.items(),key=lambda x:-len(x[1])):
        q=Q[v]; print(len(v),(q.min(0)*1e3).round(),(q.max(0)*1e3).round(),UV[hd[v]].min(0).round(2),UV[hd[v]].max(0).round(2))
    print('top',top,'YC',YC,'Z0',Z0, 'headbottom',Q[:,1].min())
    for u in range(924,940,2):
        t,w=uvpt(u,529); print(u,(w@Q[t]*1e3).round(1),w.round(2))
