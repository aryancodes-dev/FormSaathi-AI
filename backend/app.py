import os, re, time, logging
from collections import defaultdict, deque
from urllib.parse import urlparse
import httpx
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

OLLAMA_URL=os.getenv('OLLAMA_URL','http://ollama:11434').rstrip('/')
MODEL=os.getenv('OLLAMA_MODEL','gemma3:4b')
SEARCH_TIMEOUT=float(os.getenv('SEARCH_TIMEOUT','12'))
app=FastAPI(title='FormSaathi AI',version='1.1.0',description='Local AI civic guidance with live source discovery')
# This API is intended for local use behind the included Nginx. Do not expose it publicly without auth/rate limiting.
app.add_middleware(CORSMiddleware,allow_origins=['http://localhost:8080','http://127.0.0.1:8080'],allow_methods=['GET','POST'],allow_headers=['Content-Type'])
log=logging.getLogger('formsaathi')

class ChatIn(BaseModel):
    message:str=Field(min_length=1,max_length=5000)
    language:str=Field(default='English',max_length=40)
    history:list[dict]=Field(default_factory=list,max_length=16)
    use_web:bool=True
class SearchIn(BaseModel):
    query:str=Field(min_length=2,max_length=300)

GOV_SUFFIXES=('.gov.in','.nic.in')
GOV_HOSTS={'india.gov.in','mygov.in'}
def is_official(host:str)->bool:
    host=host.lower().removeprefix('www.')
    return host in GOV_HOSTS or any(host.endswith(s) for s in GOV_SUFFIXES)

async def search_web(q:str):
    results=[]
    try:
        async with httpx.AsyncClient(timeout=SEARCH_TIMEOUT,headers={'User-Agent':'Mozilla/5.0 (compatible; FormSaathiAI/1.1; civic research)'},follow_redirects=True) as client:
            response=await client.get('https://html.duckduckgo.com/html/',params={'q':q+' India government scheme official'})
            response.raise_for_status()
        soup=BeautifulSoup(response.text,'html.parser')
        for node in soup.select('.result')[:10]:
            a=node.select_one('.result__a'); snippet=node.select_one('.result__snippet')
            if not a: continue
            href=a.get('href','').strip()
            if href.startswith('//'): href='https:'+href
            parsed=urlparse(href)
            if parsed.scheme not in ('http','https') or not parsed.netloc: continue
            host=parsed.hostname or ''
            title=a.get_text(' ',strip())
            if not title: continue
            results.append({'title':title[:300],'url':href,'snippet':snippet.get_text(' ',strip())[:700] if snippet else '', 'official_domain':is_official(host)})
        # deduplicate URLs, rank official sources first, but never call them verified/endorsed.
        unique={}
        for item in results: unique.setdefault(item['url'],item)
        results=list(unique.values())
        results.sort(key=lambda x:(not x['official_domain']))
        return results[:6]
    except Exception as e:
        log.warning('Search failed: %s',type(e).__name__)
        return []

@app.get('/health')
async def health():
    ai='unavailable'; models=[]
    try:
        async with httpx.AsyncClient(timeout=4) as client:
            r=await client.get(f'{OLLAMA_URL}/api/tags'); r.raise_for_status()
            models=[m.get('name','') for m in r.json().get('models',[]) if m.get('name')]
            ai='ready' if any(n==MODEL or n.startswith(MODEL.split(':')[0]+':') for n in models) else 'model_missing'
    except Exception: pass
    return {'status':'ok','ai':ai,'model':MODEL,'live_search':'best_effort','models_present':models}

@app.post('/search')
async def search(inp:SearchIn):
    hits=await search_web(inp.query)
    return {'query':inp.query,'results':hits,'search_success':bool(hits),'message':'Search results are not independently verified. Confirm scheme details on official government portals.'}

@app.post('/chat')
async def chat(inp:ChatIn):
    sources=await search_web(inp.message) if inp.use_web else []
    source_text='\n'.join([f"[{i+1}] {s['title']} | {s['url']} | Official-domain classification: {s['official_domain']} | {s['snippet']}" for i,s in enumerate(sources)]) or 'No search results returned. Do not imply web research succeeded.'
    system=f'''You are FormSaathi AI, a careful civic services assistant for people in India. Reply in {inp.language}; use plain, accessible language, short sections and practical steps. You are NOT a government official and must not claim affiliation.

Truth and evidence rules:
- Never invent schemes, deadlines, amounts, eligibility criteria, application portals, document requirements, or source citations.
- Search results are discovery snippets only. Official-domain classification is automated by hostname and does NOT mean the page or content is verified, current, or trustworthy.
- If search results are absent, say web search did not return evidence. You may provide general guidance, clearly label it as general and avoid exact/current claims.
- Cite retrieved results as [1], [2] only when the result actually supports the claim. The UI shows source links.
- Eligibility is a preliminary comparison only. State criteria found, user's provided information, unknowns, and the official authority makes the decision. Ask only for non-sensitive details.
- Do not ask for Aadhaar number, OTP, password, PIN, bank account number, or unnecessary identity data. Warn users not to share these.
- You cannot submit applications, authenticate, approve benefits, or track status. Do not claim you did these actions.
- For application steps, give guidance and official link if available, and suggest the user open/confirm the portal themselves.
- Be careful with translated terms; do not silently alter names or legal details.
Format: Direct answer; steps/requirements if evidence exists; what remains uncertain; source references.

LIVE SEARCH RESULTS:
{source_text}'''
    messages=[{'role':'system','content':system}]
    for item in inp.history[-8:]:
        role=item.get('role'); content=item.get('content','')
        if role in ('user','assistant') and isinstance(content,str): messages.append({'role':role,'content':content[:2500]})
    messages.append({'role':'user','content':inp.message})
    try:
        async with httpx.AsyncClient(timeout=150) as client:
            r=await client.post(f'{OLLAMA_URL}/api/chat',json={'model':MODEL,'messages':messages,'stream':False,'options':{'temperature':0.2}})
            r.raise_for_status(); data=r.json(); answer=data.get('message',{}).get('content','').strip()
        if not answer: raise RuntimeError('Model returned an empty answer')
    except Exception as e:
        log.error('Local AI request failed: %s',type(e).__name__)
        raise HTTPException(status_code=503,detail='Local AI is unavailable. Check Docker, wait for the model download, and try again. No demo answer will be substituted.')
    return {'answer':answer,'sources':sources,'ai_model':MODEL,'live_search_attempted':inp.use_web,'search_success':bool(sources),'demo_mode':False}
