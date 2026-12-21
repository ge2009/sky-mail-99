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
from urllib.parse import urlsplit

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
        db.commit()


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


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def reply(self,status,obj):
        data=json.dumps(obj,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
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

    def do_POST(self):
        try:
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
