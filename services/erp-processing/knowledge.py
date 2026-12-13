import hashlib, math, os, re, asyncio, unicodedata
import httpx
from pydantic import Field
from finance import Contract

class Document(Contract):
    text: str = Field(min_length=1,max_length=20000)

class Query(Contract):
    text: str = Field(min_length=1,max_length=800)

def normalize(text):
    return ' '.join(unicodedata.normalize('NFKC',text).split())

def chunks(text):
    words=normalize(text).split()
    if not words: raise ValueError('EMPTY_DOCUMENT')
    return [" ".join(words[i:i+100]) for i in range(0,len(words),80)]

def fixture(text):
    v=[0.0]*32
    for word in re.findall(r'[^\W_]+',text.lower(),re.UNICODE):
        h=hashlib.sha256(word.encode()).digest();v[h[0]%32]+=1 if h[1]%2 else -1
    if not any(v):v[0]=1
    return v

class Embedder:
    def __init__(self):
        self.provider=os.getenv('EMBED_PROVIDER','mock')
        self.model=os.getenv('EMBED_MODEL','')
        self.key=os.getenv('EMBED_API_KEY','')
        if self.provider not in ('mock','gemini'): raise ValueError('INVALID_PROVIDER')
        if self.provider=='gemini' and (not self.key or not re.fullmatch(r'[A-Za-z0-9_.-]+',self.model)): raise ValueError('MISSING_PROVIDER_CONFIGURATION')
        self.version='fixture-hash-v1' if self.provider=='mock' else 'gemini:'+self.model+':768:v1'
        self.limit=asyncio.Semaphore(3)
    async def embed(self,text,task):
        if self.provider=='mock':return fixture(text)
        async with self.limit:
            async with httpx.AsyncClient(timeout=8,follow_redirects=False) as client:
                for attempt in range(2):
                    try:
                        response=await client.post(f'https://generativelanguage.googleapis.com/v1beta/models/{self.model}:embedContent',headers={'x-goog-api-key':self.key},json={'model':'models/'+self.model,'content':{'parts':[{'text':text}]},'taskType':task,'outputDimensionality':768})
                        if response.status_code in (429,500,502,503,504) and attempt==0:
                            await asyncio.sleep(.3);continue
                        response.raise_for_status()
                        v=response.json()['embedding']['values']
                        if len(v)!=768 or not all(isinstance(n,(int,float)) and math.isfinite(n) for n in v) or not any(v):raise ValueError('INVALID_VECTOR')
                        return v
                    except (httpx.TimeoutException,httpx.NetworkError):
                        if attempt:raise
                        await asyncio.sleep(.3)
        raise ValueError('EMBEDDING_FAILED')
    async def prepare(self,text):
        normalized=normalize(text)
        result=[]
        for i,c in enumerate(chunks(normalized)):
            result.append({'ordinal':i,'content':c,'embedding':await self.embed(c,'RETRIEVAL_DOCUMENT')})
        return {'version':self.version,'digest':hashlib.sha256(normalized.encode()).hexdigest(),'chunks':result}
