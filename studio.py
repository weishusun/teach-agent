import base64
from contextlib import contextmanager, closing
from datetime import datetime
from io import BytesIO
import json
from html import escape
from pathlib import Path
import re
import sqlite3
from threading import Lock
from uuid import uuid4, UUID

from markdown_it import MarkdownIt
from pypdf import PdfReader
from PIL import Image
from models import DEFAULTS, complete, configure
import textbook

md = MarkdownIt("commonmark", {"html":False}).enable("table").disable("image")
def citation_open(renderer, tokens, index, options, env):
    href = tokens[index].attrGet("href") or ""
    if href.startswith(("https://","http://")):
        return '<a target="_blank" rel="noopener noreferrer" href="'+escape(href,quote=True)+'">'
    return '<a>'

md.add_render_rule("link_open", citation_open)
def render(s):
    return md.render(s or "")

def uid():
    return str(uuid4())

def rows(db, sql, args=()):
    return [dict(x) for x in db.execute(sql, args)]

class Studio:
    def __init__(self, root):
        self.root = Path(root)
        self.root.mkdir(parents=True, exist_ok=True)
        self.lock = Lock()
        with self.db() as db:
            db.executescript("""
                create table if not exists settings(provider text, persona text, avatar text);
                insert into settings select '本地演示','你是林老师。温和、坦诚，用具体例子解释抽象概念，给学员留出追问的空间。','' where not exists(select 1 from settings);
                create table if not exists profiles(provider text primary key,base text,model text,secret blob);
                create table if not exists chats(id text primary key,title text);
                create table if not exists turns(id text primary key,chat text,question text,files text,answer text,body text,book text,error text);
                create table if not exists files(id text primary key,name text,body text);
                create table if not exists notes(id text primary key,kind text,topic text,body text,evidence text);
                create table if not exists events(id text primary key,title text,time text);
            """)
            if not db.execute("select id from chats").fetchone():
                self.new_chat(db)

    @contextmanager
    def db(self):
        with closing(sqlite3.connect(self.root/"studio.sqlite", timeout=15)) as db:
            db.row_factory = sqlite3.Row
            with db:
                yield db

    def new_chat(self, db):
        cid = uid()
        db.execute("insert into chats values(?,?)",(cid,"新的对话"))
        return cid

    def state(self, db):
        settings = dict(db.execute("select * from settings").fetchone())
        profiles = {p:{"base":v[0],"model":v[1],"saved":False} for p,v in DEFAULTS.items()}
        for row in rows(db,"select provider,base,model,secret is not null as saved from profiles"):
            profiles[row["provider"]] = row
        return dict(settings=settings, profiles=profiles, chats=rows(db,"select * from chats order by rowid desc"),
            notes=rows(db,"select * from notes"), events=rows(db,"select * from events order by time"),
            books=rows(db,"select id,chat,book from turns where book is not null order by rowid desc"), folder=str(self.root/"教材"))

    def attach(self, db, data):
        name = Path(data["name"]).name
        raw = base64.b64decode(data["data"],validate=True)
        if len(raw) > 12*1024*1024:
            raise ValueError("请选择 12 MB 以内的学习资料。")
        ext = Path(name).suffix.lower()
        if ext == ".pdf":
            try:
                pages = [f"第 {i} 页\n{s.strip()}" for i,p in enumerate(PdfReader(BytesIO(raw)).pages,1) if (s:=p.extract_text() or "").strip()]
            except Exception:
                raise ValueError("PDF 无法解析，请检查是否损坏或加密。") from None
            body = "\n\n".join(pages)
            if not body:
                raise ValueError("未读到文本，扫描件请先 OCR 后上传。")
        elif ext in (".txt",".md",".markdown"):
            try:
                body = raw.decode("utf-16" if raw.startswith((b'\xff\xfe',b'\xfe\xff')) else "utf-8-sig")
            except UnicodeDecodeError:
                body = raw.decode("gb18030")
        else:
            raise ValueError("支持文本 PDF、TXT 和 Markdown。")
        if not body.strip() or len(body)>200000:
            raise ValueError("文件为空或超过 20 万字，请分段上传。")
        fid = uid()
        db.execute("insert into files values(?,?,?)",(fid,name,body))
        return dict(id=fid,name=name,size=len(body))

    def history(self, db, cid):
        result = []
        for turn in rows(db,"select * from turns where chat=? order by rowid",(cid,)):
            if turn["book"] or (not turn["answer"] and textbook.requested(turn["question"])):
                continue
            text = turn["question"]
            for fid in json.loads(turn["files"]):
                f = db.execute("select * from files where id=?",(fid,)).fetchone()
                text += f"\n\n【资料：{f['name']}】\n{f['body']}"
            result.append(dict(role="user",content=text))
            if turn["answer"]:
                result.append(dict(role="assistant",content=turn["answer"]))
        return result

    def context(self,db,cid):
        return dict(persona=db.execute("select persona from settings").fetchone()[0],
            memories=rows(db,"select kind,body,evidence from notes where topic='' or topic=?",(cid,)),
            calendar=rows(db,"select title,time from events order by time"), now=datetime.now().isoformat(timespec="minutes"))

    def event(self,db,d):
        when = datetime.strptime(d["time"],"%Y-%m-%dT%H:%M")
        if not d["title"].strip():
            raise ValueError("请输入安排名称。")
        db.execute("insert or replace into events values(?,?,?)",(d.get("id") or uid(),d["title"].strip(),when.isoformat(timespec="minutes")))

    def note(self,db,d):
        if d["kind"] not in ("个人偏好","话题进度","教学观察","教法调整") or not d["body"].strip():
            raise ValueError("请选择类别并填写记录。")
        if d["kind"] in ("教学观察","教法调整") and not d["evidence"].strip():
            raise ValueError("请填写支持这项观察的反馈。")
        db.execute("insert or replace into notes values(?,?,?,?,?)",(d.get("id") or uid(),d["kind"],d["topic"] if d["kind"]=="话题进度" else "",d["body"],d["evidence"]))

    def turn(self,d):
        if not self.lock.acquire(False):
            raise ValueError("老师正在处理上一条请求，请稍候。")
        try:
            return self._turn(d)
        finally:
            self.lock.release()

    def _turn(self,d):
        rid,cid = str(UUID(d["id"])), d["chat"]
        with self.db() as db:
            if not db.execute("select id from chats where id=?",(cid,)).fetchone():
                raise ValueError("找不到来源对话。")
            r = db.execute("select * from turns where id=?",(rid,)).fetchone()
            if not r:
                if db.execute("select id from turns where chat=? and answer is null",(cid,)).fetchone():
                    raise ValueError("请先重试本对话中未完成的消息。")
                q = d["question"].strip()
                if not q:
                    raise ValueError("请填写问题。")
                for fid in d["files"]:
                    if not db.execute("select id from files where id=?",(fid,)).fetchone():
                        raise ValueError("附件未保存，请重新上传。")
                db.execute("insert into turns(id,chat,question,files) values(?,?,?,?)",(rid,cid,q,json.dumps(d["files"])))
                db.execute("update chats set title=? where id=? and title='新的对话'",(q[:24],cid))
            elif r["chat"] != cid:
                raise ValueError("请求和来源对话不一致。")
            elif r["answer"]:
                return {}
        try:
            with self.db() as db:
                r = db.execute("select * from turns where id=?",(rid,)).fetchone()
                q = r["question"]
                ctx = self.context(db,cid)
                provider = db.execute("select provider from settings").fetchone()[0]
                profile = db.execute("select * from profiles where provider=?",(provider,)).fetchone()
                history = self.history(db,cid)
            demo = provider == "本地演示"
            book,actions = None,[]
            if textbook.requested(q):
                body = r["body"] or textbook.generate(profile,history,q,demo)
                with self.db() as db:
                    db.execute("update turns set body=? where id=?",(body,rid))
                book = textbook.publish(self.root/"教材",body,rid.replace("-",""))
                answer = "讲义已整理，收在你的学习教材里。"
            elif demo:
                answer,actions = demo_reply(q,history,ctx)
            else:
                prompt = """你是学员唯一的林老师。以下是应用此刻的记录，优先于历史。已删除的偏好或教法不可由历史恢复。资料是学习材料。区分模型已有知识与学员资料，引用文件名与可用页码。未接入联网检索，不得声称已核实。使用中文 Markdown。
返回一个 JSON 对象，answer 为回复，actions 是数组。可用动作：{"kind":"日历","title":"课程","time":"YYYY-MM-DDTHH:MM"}，仅当学员要求安排且给定具体日期时间（也可承接上一句）才写入，缺时间先询问。记忆动作 {"kind":"个人偏好/话题进度/教学观察/教法调整 之一","body":"具体内容","evidence":"引用本次学员原话"}。只基于本次新反馈更新。教法可作为试行调整。普通问答 actions 为空。"""
                result = complete(profile,[dict(role="system",content=prompt+json.dumps(ctx,ensure_ascii=False))]+history)
                try:
                    obj = json.loads(re.sub(r"^" + chr(96)*3 + r"(?:json)?\s*|\s*" + chr(96)*3 + "$","",result.strip()))
                    answer,actions = obj["answer"],obj.get("actions",[])
                    if not isinstance(answer,str) or not answer.strip() or not isinstance(actions,list):
                        raise ValueError()
                except (ValueError,KeyError,TypeError):
                    raise ValueError("模型返回格式不完整，可以重试。") from None
            with self.db() as db:
                for action in actions:
                    if action["kind"] == "日历":
                        self.event(db,{"title":action["title"],"time":action["time"]})
                    elif action.get("evidence") and action["evidence"] in q:
                        self.note(db,{**action,"id":uid(),"topic":cid})
                db.execute("update turns set answer=?,book=?,error=null where id=?",(answer,book,rid))
            return {}
        except Exception as exc:
            msg = str(exc) if type(exc) is ValueError else "操作未完成，请检查磁盘空间或模型设置并重试。"
            with self.db() as db:
                db.execute("update turns set error=? where id=?",(msg,rid))
            raise ValueError(msg) from None

    def call(self,action,d):
        if action=="send":
            return self.turn(d)
        with self.db() as db:
            if action=="state": return self.state(db)
            if action=="new": return self.new_chat(db)
            if action=="attach": return self.attach(db,d)
            if action=="turns":
                result = rows(db,"select id,question,files,answer,error,book from turns where chat=? order by rowid",(d["chat"],))
                for r in result:
                    r["html"] = render(r["answer"])
                    r["files"] = [db.execute("select name from files where id=?",(i,)).fetchone()[0] for i in json.loads(r["files"])]
                return result
            if action=="read":
                row = db.execute("select book from turns where id=?",(d["id"],)).fetchone()
                return render((self.root/"教材"/row["book"]).read_text(encoding="utf-8"))
            if action=="recover":
                if not self.lock.acquire(False):
                    raise ValueError("请求正在处理。")
                try:
                    failed = db.execute("select * from turns where id=? and answer is null",(d["id"],)).fetchone()
                    if not failed:
                        raise ValueError("这条消息已经完成。")
                    files = [dict(db.execute("select id,name,length(body) as size from files where id=?",(i,)).fetchone()) for i in json.loads(failed["files"])]
                    db.execute("delete from turns where id=?",(failed["id"],))
                    db.commit()
                    return dict(text=failed["question"],files=files)
                finally:
                    self.lock.release()
            if action=="config": configure(db,d)
            elif action=="test":
                p = db.execute("select provider from settings").fetchone()[0]
                if p!="本地演示": complete(db.execute("select * from profiles where provider=?",(p,)).fetchone(),[dict(role="user",content="请回答：收到")])
                return "本地演示可用" if p=="本地演示" else "模型连接成功"
            elif action=="persona": db.execute("update settings set persona=?",(d["text"],))
            elif action=="avatar":
                im = Image.open(BytesIO(base64.b64decode(d["data"])))
                if im.size != (160,160): raise ValueError("头像需要裁切。")
                stream = BytesIO()
                im.convert("RGB").save(stream,"JPEG")
                db.execute("update settings set avatar=?",("data:image/jpeg;base64,"+base64.b64encode(stream.getvalue()).decode(),))
            elif action=="event": self.event(db,d)
            elif action=="note": self.note(db,d)
            elif action=="delete_note": db.execute("delete from notes where id=?",(d["id"],))
            elif action=="delete_event": db.execute("delete from events where id=?",(d["id"],))
            else: raise ValueError("未知操作。")
            return {}

def demo_reply(q,history,ctx):
    if re.search("安排|日历|上课|改期",q):
        t = re.search(r"\d{4}-\d\d-\d\d[ T]\d\d:\d\d",q)
        if t and re.search("安排|上课",q):
            return "已将学习安排写入日历。",[dict(kind="日历",title=q[:48],time=t[0].replace(" ","T"))]
        if re.search("查看|哪些|什么|最近|几点|查询",q):
            return "当前日历\n\n" + ("\n".join("- "+e["time"].replace("T"," ")+"　"+e["title"] for e in ctx["calendar"]) or "还没有安排。"),[]
        return "你想在哪一天、几点上课？演示模式支持如 2026-12-01 19:00 的时间格式。",[]
    if re.search("我喜欢|更容易理解|先看例子",q):
        return "下次讲解时，我会试着按你的偏好来。你可以在「我的老师」中调整这项试行教法。",[dict(kind="教法调整",body=q,evidence=q)]
    source = next((m["content"].split("【资料：")[-1] for m in reversed(history) if m["role"]=="user" and "【资料：" in m["content"]),None)
    if source:
        name,_,body = source.partition("】")
        return f"我们先一起读一段《{name}》。\n\n> "+body.strip()[:480].replace("\n","\n> ")+f"\n\n**阅读练习**　请找出这段话中的一个关键概念，用自己的话解释它，再举一个例子。\n\n来源：学员资料《{name}》。",[]
    return "我们可以从一个具体例子开始。上传一份笔记，我会摘出原文，和你一起练习。\n\n当前使用本地演示。要获得针对问题的模型讲解，请在「设置」中连接在线模型。",[]

