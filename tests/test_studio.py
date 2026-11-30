import base64
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, Mock
from uuid import uuid4

from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject
import requests
from studio import Studio, render
from textbook import requested

def pdf(text=None):
    w=PdfWriter()
    page=w.add_blank_page(220,200)
    if text:
        def names(d):
            return DictionaryObject({NameObject(k):NameObject(v) for k,v in d.items()})
        font=names({"/Type":"/Font","/Subtype":"/Type1","/BaseFont":"/Helvetica"})
        page[NameObject("/Resources")]=DictionaryObject({NameObject("/Font"):DictionaryObject({NameObject("/F1"):font})})
        content=DecodedStreamObject()
        content.set_data(f"BT /F1 12 Tf 10 100 Td ({text}) Tj ET".encode())
        page[NameObject("/Contents")]=w._add_object(content)
    out=io.BytesIO()
    w.write(out)
    return out.getvalue()

class Acceptance(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.root=Path(t.name)
        self.app=Studio(t.name)
        self.chat=self.call("state")["chats"][0]["id"]

    def call(self,a,**d):return self.app.call(a,d)
    def send(self,q,files=(),rid=None):
        return self.call("send",id=rid or str(uuid4()),chat=self.chat,question=q,files=list(files))
    def attach(self,name,data):
        return self.call("attach",name=name,data=base64.b64encode(data).decode())["id"]

    def test_pdf_text_scan_and_markdown(self):
        f=self.attach("观察记录.pdf",pdf("seed count 37"))
        self.send("有多少？",[f])
        body=self.call("turns",chat=self.chat)[0]["answer"]
        for item in ("观察记录.pdf","第 1 页","seed count 37"): self.assertIn(item,body)
        with self.assertRaisesRegex(ValueError,"扫描件"): self.attach("扫描.pdf",pdf())
        self.attach("笔记.txt","有文本".encode("gb18030"))
        html=render("# 课\n\n> 例\n\n- 项\n\n|列|\n|---|\n|值|\n\n"+chr(96)*3+"py\nprint(1)\n"+chr(96)*3)
        for tag in ("<h1>","<blockquote>","<li>","<table>","<pre>"):self.assertIn(tag,html)

    def test_save_failure_repeat_and_restart(self):
        f=self.attach("文件.md","实验记录 42".encode())
        self.send("讲解资料",[f])
        rid=str(uuid4())
        q="把刚才的内容整理成教材"
        with patch("textbook.publish",side_effect=PermissionError()),self.assertRaises(ValueError):
            self.send(q,rid=rid)
        self.assertEqual([],self.call("state")["books"])
        self.app=Studio(self.root)
        with patch("textbook.generate",side_effect=AssertionError("应复用正文")):
            self.send(q,rid=rid)
            self.send(q,rid=rid)
        self.send(q)
        self.assertEqual(2,len(list((self.root/"教材").glob("*.md"))))
        self.assertIn("实验记录 42",self.call("read",id=rid))

    def test_intent(self):
        for text in ["上传教材","简短概括一下","不要生成教材","如何写一份讲义？","整理一下教材中的术语"]:
            self.assertFalse(requested(text),text)
        for text in ["把当前对话整理成教材","把刚才讲的内容写成一份讲义","只把光合作用整理成教材"]:
            self.assertTrue(requested(text),text)

    @patch("models.requests.post")
    def test_providers_context_and_disconnect(self,post):
        reply=Mock(status_code=200)
        reply.json.return_value={"choices":[{"message":{"content":json.dumps({"answer":"练习","actions":[]})}}]}
        post.return_value=reply
        key="test-value-123456789"
        for p,url in [("OpenAI","https://api.openai.com/v1"),("DeepSeek","https://api.deepseek.com")]:
            self.call("config",provider=p,base=url,model="test",key=key)
            self.call("test")
            self.assertEqual(post.call_args.args[0],url+"/chat/completions")
            self.assertEqual(post.call_args.kwargs["headers"]["Authorization"],"Bearer "+key)
            self.assertNotIn(key,json.dumps(self.call("state")))
        with self.app.db() as db:
            self.assertNotIn(key.encode(),db.execute("select secret from profiles limit 1").fetchone()[0])
        for kind,text in [("个人偏好","喜欢图示"),("教法调整","试行例子")]:
            self.call("note",kind=kind,body=text,evidence="我的反馈",topic="")
        self.send("第一问")
        before=post.call_args.kwargs["json"]["messages"][0]["content"]
        self.assertIn("喜欢图示",before)
        self.assertIn("试行例子",before)
        for n in self.call("state")["notes"]:self.call("delete_note",id=n["id"])
        self.call("persona",text="请先提问")
        self.send("第二问")
        after=post.call_args.kwargs["json"]["messages"][0]["content"]
        self.assertIn("请先提问",after)
        self.assertNotIn("喜欢图示",after)
        self.assertNotIn("试行例子",after)
        rid=str(uuid4())
        with patch("models.requests.post",side_effect=requests.ConnectionError(key)),self.assertRaisesRegex(ValueError,"连接失败"):
            self.send("第三问",rid=rid)
        self.assertNotIn(key,self.call("turns",chat=self.chat)[-1]["error"])
        self.send("第三问",rid=rid)
        self.assertEqual(3,len(self.call("turns",chat=self.chat)))

if __name__=="__main__":unittest.main()

