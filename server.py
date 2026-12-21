"""Two-seat multiplication rooms. Run behind a same-origin reverse proxy."""
import hashlib
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs, urlencode
from urllib.request import Request as UrlRequest, urlopen

DB = os.environ.get('MAIL_DB', 'rooms.sqlite3')
PUBLIC = Path(__file__).parent / 'public'
ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
AVATARS = {'cinnamoroll','peppa','kitty','panda','bunny','unicorn','frog','bear'}
DEFAULT_NAME = '小机长'

def profile(body):
    raw = str(body.get('name') or DEFAULT_NAME)
    name = ''.join(ch for ch in raw if ch not in '<>\\').strip()
    name = ' '.join(name.split())[:12] or DEFAULT_NAME
    avatar = body.get('avatar') if body.get('avatar') in AVATARS else 'cinnamoroll'
    return name, avatar
QUESTIONS = [10*a+b for b in range(1,10) for a in range(1,b+1)]
TTL = 48 * 3600 * 1000
WECHAT_CALLBACK = 'https://99.20200307.top/auth/wechat/callback'
WECHAT_SETUP_HASH = os.environ.get('WECHAT_SETUP_HASH','')


def clock():
    return time.time_ns() // 1000000


def require(ok, msg='请求格式有误', status=400):
    if not ok:
        raise ValueError(status, msg)


def init():
    with closing(sqlite3.connect(DB)) as db:
        db.execute('PRAGMA journal_mode=WAL')
        db.execute('CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, expires INTEGER, data TEXT)')
        db.execute('CREATE INDEX IF NOT EXISTS expiration ON rooms(expires)')
        db.execute('CREATE TABLE IF NOT EXISTS user_profiles(token TEXT PRIMARY KEY, name TEXT, avatar TEXT, updated INTEGER, games INTEGER DEFAULT 0)')
        db.execute('CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT)')
        db.execute('CREATE TABLE IF NOT EXISTS wechat_states(state_hash TEXT PRIMARY KEY, expires INTEGER)')
        db.execute('CREATE TABLE IF NOT EXISTS wechat_users(openid_hash TEXT PRIMARY KEY, name TEXT, avatar TEXT, updated INTEGER)')
        db.execute('CREATE TABLE IF NOT EXISTS wechat_sessions(session_hash TEXT PRIMARY KEY, openid_hash TEXT, expires INTEGER)')
        db.commit()


def setting(db, key):
    row=db.execute('SELECT value FROM settings WHERE key=?',(key,)).fetchone()
    return row[0] if row else ''


def json_body(handler, maximum=4096):
    require(handler.headers.get_content_type()=='application/json')
    size=int(handler.headers.get('Content-Length','0'))
    require(0<size<=maximum)
    return json.loads(handler.rfile.read(size))


def wechat_api(url, params):
    query=url+'?'+urlencode(params)
    with urlopen(query, timeout=10) as response:
        data=json.loads(response.read())
    require('errcode' not in data, '微信授权暂时不可用',502)
    return data

def count(value, maximum):
    return value if type(value) is int and 0 <= value <= maximum else 0


def seat(token, body):
    name, avatar = profile(body)
    return dict(token=token, name=name, avatar=avatar, stamps=count(body.get('stamps'),9), mail=count(body.get('mail'),45),
                ready=False, start=0, answers=[], elapsed=[], seen=clock())


def snapshot(room, code, who, now):
    players = room['players']
    total = len(room['ids'])
    complete = len(players)==2 and all(len(p['answers'])==total for p in players)
    result = dict(code=code, mode=room['mode'], total=total, now=now, expires=room['expires'],
                  you=who, complete=complete, players=[])
    for i,p in enumerate(players):
        done = len(p['answers'])
        item = dict(done=done, start=p['start'], ready=p['ready'], mail=p['mail'], stamps=p['stamps'], name=p.get('name', DEFAULT_NAME), avatar=p.get('avatar','cinnamoroll'), online=now-p.get('seen',0)<=15000)
        if done==total and (complete or i==who):
            item['time'] = p['elapsed'][-1]
            item['right'] = sum(ans==(qid//10)*(qid%10) for qid,ans in zip(room['ids'], p['answers']))
        if complete:
            item['answers'] = p['answers']
            item['splits'] = [v-(p['elapsed'][k-1] if k else 0) for k,v in enumerate(p['elapsed'])]
        result['players'].append(item)
    me=players[who]
    if complete:
        result['ids']=room['ids']
    elif 0 < me['start'] <= now and len(me['answers']) < total:
        result['question']=room['ids'][len(me['answers'])]
    return result


def play(action, body):
    require(isinstance(body,dict))
    raw=body.get('player')
    require(isinstance(raw,str) and re.fullmatch('[0-9a-f]{48}',raw))
    code=body.get('code')
    with closing(sqlite3.connect(DB,timeout=5)) as db, db:
        db.execute('BEGIN IMMEDIATE')
        now=clock()
        db.execute('DELETE FROM rooms WHERE expires<=?',(now,))
        if action=='create':
            size,mode=body.get('size'),body.get('mode')
            require(type(size) is int and size in [5,10,20,45] and mode in ['live','relay'])
            require(db.execute('SELECT count(*) FROM rooms').fetchone()[0]<10000,'邮局有点忙，稍后再试',503)
            code=''.join(secrets.choice(ALPHABET) for _ in range(6))
            token=hashlib.sha256((code+raw).encode()).hexdigest()
            name, avatar = profile(body)
            db.execute('INSERT INTO user_profiles(token,name,avatar,updated,games) VALUES(?,?,?,?,1) ON CONFLICT(token) DO UPDATE SET name=excluded.name, avatar=excluded.avatar, updated=excluded.updated, games=user_profiles.games+1',(token,name,avatar,now))
            room=dict(mode=mode, ids=secrets.SystemRandom().sample(QUESTIONS,size),
                      players=[seat(token,body)],expires=now+TTL)
            db.execute('INSERT INTO rooms VALUES(?,?,?)',(code,room['expires'],json.dumps(room)))
            return snapshot(room,code,0,now)
        require(isinstance(code,str) and re.fullmatch('[A-Z2-9]{6}(?:[A-Z2-9]{6})?',code),'请填入 6 位房间码')
        row=db.execute('SELECT data FROM rooms WHERE code=?',(code,)).fetchone()
        require(row,'房间不存在或已过期',404)
        token=hashlib.sha256((code+raw).encode()).hexdigest()
        name, avatar = profile(body)
        db.execute('INSERT INTO user_profiles(token,name,avatar,updated,games) VALUES(?,?,?,?,1) ON CONFLICT(token) DO UPDATE SET name=excluded.name, avatar=excluded.avatar, updated=excluded.updated, games=user_profiles.games+1',(token,name,avatar,now))
        room=json.loads(row[0])
        players=room['players']
        who=next((i for i,p in enumerate(players) if secrets.compare_digest(p['token'],token)),None)
        if who is None:
            require(action=='join','请用原浏览器返回，或重新加入房间',403)
            require(len(players)<2,'两位飞行员已经到齐了，请另开一局',409)
            players.append(seat(token,body))
            who=1
        me=players[who]
        # Unattended live rooms must not start while a ready player is offline.
        changed=False
        for p in players:
            if not p['start'] and p['ready'] and now-p.get('seen',0)>15000:
                p['ready']=False
                changed=True
        if not me['start'] and (me['ready'] or action=='start'):
            me['seen']=now
            changed=True
        if action=='join':
            name, avatar = profile(body)
            me.update(name=name, avatar=avatar, mail=count(body.get('mail'),45), stamps=count(body.get('stamps'),9), seen=now)
        elif action=='start' and not me['start']:
            name, avatar = profile(body)
            me.update(name=name, avatar=avatar, seen=now)
            me['ready']=True
            if room['mode']=='relay':
                me['start']=now+3000
            elif len(players)==2 and all(p['ready'] for p in players):
                for p in players:
                    p['start']=now+3000
        elif action=='answer':
            me['seen']=now
            index,value=body.get('index'),body.get('answer')
            require(0<me['start']<=now,'还没有起飞',409)
            require(type(index) is int and 0<=index<len(room['ids']) and index<=len(me['answers']))
            require(value is None or (type(value) is int and 0<=value<=99))
            # A repeated request after a lost response returns the latest state.
            if index==len(me['answers']):
                me['answers'].append(value)
                me['elapsed'].append(max(now-me['start'],(me['elapsed'] or [0])[-1]))
        elif action=='cancel' and not me['start']:
            me['seen']=now
            me['ready']=False
        if action=='state': me['seen']=now
        if action!='state' or changed:
            db.execute('UPDATE rooms SET data=? WHERE code=?',(json.dumps(room),code))
        return snapshot(room,code,who,now)


def setup_wechat(body, provided):
    require(WECHAT_SETUP_HASH and secrets.compare_digest(hashlib.sha256(provided.encode()).hexdigest(), WECHAT_SETUP_HASH), '配置口令无效', 403)
    appid=str(body.get('appid') or '').strip()
    appsecret=str(body.get('appsecret') or '').strip()
    callback=str(body.get('callback') or WECHAT_CALLBACK).strip()
    require(re.fullmatch(r'[A-Za-z0-9_-]{8,64}',appid) and len(appsecret)>=16 and callback==WECHAT_CALLBACK, '微信配置格式有误')
    with closing(sqlite3.connect(DB,timeout=5)) as db, db:
        db.execute('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',('wechat_appid',appid))
        db.execute('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',('wechat_appsecret',appsecret))
        db.execute('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',('wechat_callback',callback))
    return {'ok':True,'enabled':True}


def auth_config():
    with closing(sqlite3.connect(DB)) as db:
        appid=setting(db,'wechat_appid')
        return {'enabled':bool(appid),'callback':setting(db,'wechat_callback') or WECHAT_CALLBACK}


def auth_start():
    with closing(sqlite3.connect(DB)) as db, db:
        appid=setting(db,'wechat_appid')
        callback=setting(db,'wechat_callback') or WECHAT_CALLBACK
        require(appid,'微信登录尚未配置',503)
        raw=secrets.token_urlsafe(24); digest=hashlib.sha256(raw.encode()).hexdigest(); now=clock()
        db.execute('DELETE FROM wechat_states WHERE expires<=?',(now,))
        db.execute('INSERT INTO wechat_states VALUES(?,?)',(digest,now+300000))
    # 公众号凭据使用网页授权。snsapi_login 属于开放平台网站应用，
    # 用公众号 AppID 会被微信返回“Scope 参数错误或没有 Scope 权限”。
    target='https://open.weixin.qq.com/connect/oauth2/authorize?'+urlencode({'appid':appid,'redirect_uri':callback,'response_type':'code','scope':'snsapi_userinfo','state':raw})+'#wechat_redirect'
    return target


def auth_callback(query, cookie):
    code=(query.get('code') or [''])[0]; state=(query.get('state') or [''])[0]
    require(code and state,'微信授权参数不完整',400)
    with closing(sqlite3.connect(DB,timeout=5)) as db, db:
        digest=hashlib.sha256(state.encode()).hexdigest(); row=db.execute('SELECT expires FROM wechat_states WHERE state_hash=?',(digest,)).fetchone()
        require(row and row[0]>clock(),'微信授权已过期，请重新登录',400)
        db.execute('DELETE FROM wechat_states WHERE state_hash=?',(digest,))
        appid=setting(db,'wechat_appid'); secret=setting(db,'wechat_appsecret')
    token=wechat_api('https://api.weixin.qq.com/sns/oauth2/access_token',{'appid':appid,'secret':secret,'code':code,'grant_type':'authorization_code'})
    info=wechat_api('https://api.weixin.qq.com/sns/userinfo',{'access_token':token['access_token'],'openid':token['openid'],'lang':'zh_CN'})
    openid_hash=hashlib.sha256((appid+token['openid']).encode()).hexdigest()
    name=' '.join(str(info.get('nickname') or '微信小机长').replace('<','').replace('>','').split())[:12] or '微信小机长'
    avatar=str(info.get('headimgurl') or '')[:500]
    session=secrets.token_urlsafe(32); session_hash=hashlib.sha256(session.encode()).hexdigest()
    with closing(sqlite3.connect(DB,timeout=5)) as db, db:
        db.execute('INSERT INTO wechat_users VALUES(?,?,?) ON CONFLICT(openid_hash) DO UPDATE SET name=excluded.name,avatar=excluded.avatar,updated=excluded.updated',(openid_hash,name,avatar,clock()))
        db.execute('INSERT INTO wechat_sessions VALUES(?,?,?)',(session_hash,openid_hash,clock()+30*86400000))
    return session, name, avatar


def current_wechat(cookie):
    if not cookie:return None
    token=re.search(r'(?:^|;\\s*)wx_session=([^;]+)',cookie)
    if not token:return None
    digest=hashlib.sha256(token.group(1).encode()).hexdigest()
    with closing(sqlite3.connect(DB)) as db:
        row=db.execute('SELECT u.name,u.avatar FROM wechat_sessions s JOIN wechat_users u ON u.openid_hash=s.openid_hash WHERE s.session_hash=? AND s.expires>?',(digest,clock())).fetchone()
    return {'authenticated':True,'name':row[0],'avatar':row[1]} if row else None


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def reply(self,status,obj):
        data=json.dumps(obj,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        origin=self.headers.get('Origin')
        if self.path=='/api/setup/wechat' and origin in {'http://127.0.0.1:18802','http://localhost:18802'}:
            self.send_header('Access-Control-Allow-Origin',origin)
            self.send_header('Access-Control-Allow-Headers','Content-Type, X-Setup-Token')
            self.send_header('Access-Control-Allow-Methods','POST, OPTIONS')
            self.send_header('Vary','Origin')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        try:
            path=urlsplit(self.path)
            if path.path=='/api/auth/config': return self.reply(200,auth_config())
            if path.path=='/api/auth/me': return self.reply(200,current_wechat(self.headers.get('Cookie')) or {'authenticated':False})
            if path.path=='/api/auth/url': return self.reply(200,{'url':auth_start()})
            if path.path=='/auth/wechat/start':
                target=auth_start(); self.send_response(302); self.send_header('Location',target); self.end_headers(); return
            if path.path=='/auth/wechat/callback':
                session,_,_=auth_callback(parse_qs(path.query),self.headers.get('Cookie'))
                self.send_response(302); self.send_header('Set-Cookie',f'wx_session={session}; Max-Age=2592000; Path=/; Secure; HttpOnly; SameSite=Lax'); self.send_header('Location','/'); self.end_headers(); return
        except ValueError as e:
            if len(e.args)==2 and isinstance(e.args[0],int): return self.reply(e.args[0],{'error':e.args[1]})
            return self.reply(400,{'error':'请求格式有误'})
        if self.path=='/api/health':
            with closing(sqlite3.connect(DB)) as db:
                db.execute('SELECT code FROM rooms LIMIT 1')
            return self.reply(200,{'ok':True,'version':1})
        if self.path not in ('/','/index.html'):
            return self.reply(404,{})
        data=(PUBLIC/'index.html').read_bytes()
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        if self.path=='/api/setup/wechat':
            self.send_response(204)
            origin=self.headers.get('Origin')
            if origin in {'http://127.0.0.1:18802','http://localhost:18802'}:
                self.send_header('Access-Control-Allow-Origin',origin)
                self.send_header('Access-Control-Allow-Headers','Content-Type, X-Setup-Token')
                self.send_header('Access-Control-Allow-Methods','POST, OPTIONS')
                self.send_header('Vary','Origin')
            self.end_headers(); return
        self.send_error(404)

    def do_POST(self):
        try:
            if self.path=='/api/setup/wechat':
                body=json_body(self)
                return self.reply(200,setup_wechat(body,self.headers.get('X-Setup-Token','')))
            origin=self.headers.get('Origin')
            require(not origin or urlsplit(origin).netloc==self.headers.get('Host'),'请从游戏页面进入',403)
            require(self.headers.get_content_type()=='application/json')
            action=self.path.removeprefix('/api/')
            require(self.path.startswith('/api/') and action in ('create','state','join','start','answer','cancel'))
            size=int(self.headers.get('Content-Length','0'))
            require(0<size<=1500)
            self.reply(200,play(action,json.loads(self.rfile.read(size))))
        except ValueError as e:
            if len(e.args)==2 and isinstance(e.args[0],int):
                self.reply(e.args[0],{'error':e.args[1]})
            else:
                self.reply(400,{'error':'请求格式有误'})
        except sqlite3.Error:
            self.reply(503,{'error':'邮局有点忙，稍后再试'})


class Server(ThreadingHTTPServer):
    request_queue_size=64
    def service_actions(self):
        if time.monotonic()>=getattr(self,'sweep',0):
            self.sweep=time.monotonic()+600
            try:
                with closing(sqlite3.connect(DB)) as db, db:
                    db.execute('DELETE FROM rooms WHERE expires<=?',(clock(),))
            except sqlite3.Error:
                pass


if __name__=='__main__':
    init()
    Server(('127.0.0.1',int(os.environ.get('PORT',18799))),Handler).serve_forever()
