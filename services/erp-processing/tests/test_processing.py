import os
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
os.environ['PROCESSING_TOKEN']='x'*32
os.environ['EMBED_PROVIDER']='mock'
from fastapi.testclient import TestClient
from main import app
from finance import Tax, tax, Journal, journal, Reconciliation, reconcile
from knowledge import fixture, chunks
import pytest

@pytest.fixture
def client():
    with TestClient(app) as c: yield c

H={'X-Service-Token':'x'*32}

def test_tax():
    assert tax(Tax(subtotal_minor=100000,rate_bps=1800))['total_minor']==118000
    assert tax(Tax(subtotal_minor=1,rate_bps=5000))['tax_minor']==1

def test_journal():
    assert journal(Journal(lines=[{'account':'A','debit':100},{'account':'B','credit':100}]))['valid']
    assert not journal(Journal(lines=[{'account':'A','debit':100},{'account':'B','credit':99}]))['valid']

def test_invalid_journal(client):
    assert client.post('/v1/finance/journal',headers=H,json={'lines':[{'account':'A','debit':1,'credit':1},{'account':'B','credit':1}]}).status_code==422

def test_reconcile():
    data=Reconciliation(expected=[{'reference':'A','amount_minor':10},{'reference':'B','amount_minor':20},{'reference':'C','amount_minor':1}],actual=[{'reference':'A','amount_minor':10},{'reference':'B','amount_minor':21},{'reference':'D','amount_minor':2},{'reference':'D','amount_minor':2}])
    assert [r['status'] for r in reconcile(data)['rows']]==['MATCHED','MISMATCH','MISSING','DUPLICATE']

def test_security(client):
    assert client.post('/v1/finance/tax',json={'subtotal_minor':1,'rate_bps':1}).status_code==401
    assert client.post('/v1/finance/tax',headers=H,json={'subtotal_minor':-1,'rate_bps':1}).status_code==422

def test_report(client):
    r=client.post('/v1/report',headers=H,json={'module':'sales','rows':[{'status':'CONFIRMED','count':2,'amount_minor':100}]}).json()
    assert r['record_count']==2 and r['amount_minor']==100

def test_knowledge(client):
    r=client.post('/v1/knowledge/prepare',headers=H,json={'text':'  purchase  approval '}).json()
    assert r['chunks'][0]['embedding']==fixture('purchase approval')
    assert r['version']=='fixture-hash-v1'
    assert client.post('/v1/knowledge/query',headers=H,json={'text':'purchase approval'}).json()['embedding']==r['chunks'][0]['embedding']
    assert client.post('/v1/knowledge/prepare',headers=H,json={'text':'   '}).status_code==503

def test_chunk_overlap():
    c=chunks(' '.join(str(i) for i in range(160)))
    assert c[0].split()[-20:]==c[1].split()[:20]

def test_provider_failure(client,monkeypatch):
    async def fail(*args):raise RuntimeError('provider failed')
    monkeypatch.setattr(app.state.embedder,'embed',fail)
    assert client.post('/v1/knowledge/query',headers=H,json={'text':'approval'}).status_code==503
    assert client.post('/v1/finance/tax',headers=H,json={'subtotal_minor':100,'rate_bps':1800}).status_code==200
