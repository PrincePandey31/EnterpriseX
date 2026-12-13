import asyncio, hmac, os, time, logging
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI, Depends, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from finance import Journal, Tax, Reconciliation, Report, journal, tax, reconcile, report
from knowledge import Document, Query, Embedder
load_dotenv()
log=logging.getLogger('uvicorn.error')

@asynccontextmanager
async def lifespan(app):
    app.state.embedder=Embedder()
    app.state.secret=os.getenv('PROCESSING_TOKEN','')
    if len(app.state.secret)<32:raise RuntimeError('Set PROCESSING_TOKEN (32+ chars)')
    yield

app=FastAPI(title='EnterpriseX processing',version='0.3.0',lifespan=lifespan)
slots=asyncio.Semaphore(4)

async def authorize(request: Request, x_service_token: str=Header(default='')):
    if not hmac.compare_digest(x_service_token,request.app.state.secret):raise HTTPException(401,'UNAUTHORIZED')

@app.middleware('http')
async def timing(request,call_next):
    start=time.monotonic()
    try:
        await asyncio.wait_for(slots.acquire(),timeout=.2)
    except TimeoutError:return JSONResponse({'detail':'BUSY'},status_code=429)
    try:
        response=await call_next(request)
        log.info('processing path=%s status=%s elapsed_ms=%d',request.url.path,response.status_code,(time.monotonic()-start)*1000)
        return response
    finally:slots.release()

@app.get('/health')
def health():return {'status':'ok'}
@app.get('/ready')
def ready(request:Request):return {'status':'ready','embedding_version':request.app.state.embedder.version,'provider_verified':False}

@app.post('/v1/finance/journal',dependencies=[Depends(authorize)])
def validate_journal(body:Journal):return journal(body)
@app.post('/v1/finance/tax',dependencies=[Depends(authorize)])
def calculate_tax(body:Tax):return tax(body)
@app.post('/v1/finance/reconcile',dependencies=[Depends(authorize)])
def reconciliation(body:Reconciliation):return reconcile(body)
@app.post('/v1/report',dependencies=[Depends(authorize)])
def business_report(body:Report):return report(body)
@app.post('/v1/knowledge/prepare',dependencies=[Depends(authorize)])
async def prepare(body:Document,request:Request):
    try:return await asyncio.wait_for(request.app.state.embedder.prepare(body.text),timeout=25)
    except Exception:raise HTTPException(503,'DOCUMENT_PROCESSING_FAILED') from None
@app.post('/v1/knowledge/query',dependencies=[Depends(authorize)])
async def query(body:Query,request:Request):
    try:
        e=request.app.state.embedder
        return {'version':e.version,'embedding':await asyncio.wait_for(e.embed(body.text,'RETRIEVAL_QUERY'),timeout=20)}
    except Exception:raise HTTPException(503,'EMBEDDING_UNAVAILABLE') from None
