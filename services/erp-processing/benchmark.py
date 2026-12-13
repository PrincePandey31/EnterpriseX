from time import perf_counter
from finance import Tax, tax
start=perf_counter()
for i in range(10000):
    assert tax(Tax(subtotal_minor=100000,rate_bps=1800))['total_minor']==118000
print(f'10000 deterministic tax cases passed in {perf_counter()-start:.3f}s')
