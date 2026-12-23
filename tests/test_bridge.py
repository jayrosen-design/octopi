"""The provider bridge, as the public function (api/index.py) and as the local server. Run: python3 -m unittest tests/test_bridge.py"""
import http.client, json, os, sys, threading, unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest import mock

sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
import server
from api import index

LOCAL='127.0.0.1:8765'
KEYS={'UF_NAVIGATOR_API_KEY':'owner-nav','TAVILY_API_KEY':'owner-tav'}

class Reply:
    def __init__(self,raw): self.raw=raw
    def __enter__(self): return self
    def __exit__(self,*a): pass
    def read(self,limit): return self.raw[:limit]

class Bridge(unittest.TestCase):
    def setUp(self):
        self.sent=[];self.reply=json.dumps({'data':[{'id':'a-model'}],'choices':[{'message':{'content':'An answer'}}],'results':[]}).encode()
        def provider(request,timeout):
            self.sent.append((request.full_url,request.get_header('Authorization')));return Reply(self.reply)
        for patch in (mock.patch.object(index,'urlopen',provider),mock.patch.dict(os.environ,KEYS)):
            patch.start();self.addCleanup(patch.stop)
    def ask(self,handler,path,body=None,host='octopi.example',origin=None,method=None):
        running=ThreadingHTTPServer(('127.0.0.1',0),handler);threading.Thread(target=running.serve_forever,args=(.01,),daemon=True).start()
        try:
            call=http.client.HTTPConnection('127.0.0.1',running.server_port,timeout=10)
            headers={'Host':host,'Content-Type':'application/json',**({'Origin':origin} if origin else {})}
            call.request(method or ('GET' if body is None else 'POST'),path,None if body is None else json.dumps(body),headers)
            reply=call.getresponse();raw=reply.read()
            return reply.status,json.loads(raw) if reply.getheader('Content-Type')=='application/json' else raw
        finally:running.shutdown();running.server_close()
    def public(self,path,body=None,origin='https://octopi.example'): return self.ask(index.handler,path,body,origin=origin)
    def local(self,path,body=None,host=LOCAL,origin=None,method=None): return self.ask(server.Handler,path,body,host,origin,method)

    def test_public_site_never_lends_the_owners_keys(self):
        self.assertEqual(self.public('/api/status'),(200,{'navigator':False,'tavily':False}))
        for name,body in (('models',{}),('chat',{'model':'m','messages':[{'role':'user','content':'Hi'}]}),('search',{'query':'Hi'}),('extract',{'urls':['https://example.com']}),('speech',{'text':'Hi'})):
            self.assertEqual(self.public('/api/'+name,body)[0],400,name)
        self.assertEqual(self.sent,[])
    def test_public_site_uses_the_visitors_own_keys(self):
        mine={'navigatorKey':'my-nav','tavilyKey':'my-tav'}
        self.assertEqual(self.public('/api/models',mine),(200,{'models':['a-model']}))
        self.assertEqual(self.public('/api/chat',{**mine,'model':'m','messages':[{'role':'user','content':'Hi'}]}),(200,{'text':'An answer'}))
        self.assertEqual(self.public('/api/search',{**mine,'query':'Hi'})[0],200)
        self.assertEqual(self.public('/api/extract',{**mine,'urls':['https://example.com']})[0],200)
        self.assertEqual(self.sent,[('https://api.ai.it.ufl.edu/v1/models','Bearer my-nav'),('https://api.ai.it.ufl.edu/v1/chat/completions','Bearer my-nav'),('https://api.tavily.com/search','Bearer my-tav'),('https://api.tavily.com/extract','Bearer my-tav')])
    def test_public_site_answers_either_form_of_a_rewritten_address(self):
        for path in ('/api/models?action=models','/api/index?action=models'):
            self.assertEqual(self.public(path,{'navigatorKey':'my-nav'})[0],200,path)
        self.assertEqual(self.public('/api/index?action=status')[0],200)
        self.assertEqual(self.public('/api/other',{})[0],404)
    def test_public_site_refuses_other_sites(self):
        for origin in ('https://elsewhere.example','http://octopi.example','null'):
            self.assertEqual(self.public('/api/models',{'navigatorKey':'my-nav'},origin)[0],403,origin)
        self.assertEqual(self.sent,[])
    def test_public_speech_stays_under_the_hosting_limit(self):
        self.reply=b'x'*4_400_001
        status,answer=self.public('/api/speech',{'navigatorKey':'my-nav','text':'Hi'})
        self.assertEqual(status,413);self.assertIn('too long',answer['error'])
        self.assertEqual(self.local('/api/speech',{'text':'Hi'}),(200,self.reply))

    def test_local_server_lends_its_keys_to_this_computer_only(self):
        self.assertEqual(self.local('/api/status'),(200,{'navigator':True,'tavily':True}))
        self.assertEqual(self.local('/api/models',{},origin='http://'+LOCAL)[0],200)
        self.assertEqual(self.sent,[('https://api.ai.it.ufl.edu/v1/models','Bearer owner-nav')])
        self.assertEqual(self.local('/api/models',{},host='octopi.example')[0],403)
        self.assertEqual(self.local('/api/models',{},origin='https://octopi.example')[0],403)
        self.assertEqual(self.local('/',host='octopi.example')[0],403)
    def test_local_server_serves_pages_but_not_code_or_secrets(self):
        self.assertIn(b'<!doctype html>',self.local('/')[1][:200].lower())
        for path in ('/server.py','/api/index.py','/SERVER%2EPY','/.env','/%2Eenv','/.git/config'):
            self.assertEqual(self.local(path)[0],404,path)
            self.assertEqual(self.local(path,method='HEAD')[0],404,path)

if __name__=='__main__':unittest.main()
