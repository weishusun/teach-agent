"""Provider configuration and Windows user-bound credentials."""
import json
from urllib.parse import urlsplit
import requests
import win32crypt

DEFAULTS = {
    "本地演示": ("", ""),
    "OpenAI": ("https://api.openai.com/v1", "gpt-4.1-mini"),
    "DeepSeek": ("https://api.deepseek.com", "deepseek-flash"),
}

def configure(db, data):
    provider = data["provider"]
    if provider not in DEFAULTS:
        raise ValueError("请选择支持的厂商。")
    base = data.get("base", "").strip().rstrip("/")
    model = data.get("model", "").strip()
    key = data.get("key", "").strip()
    old = db.execute("select * from profiles where provider=?", (provider,)).fetchone()
    if provider != "本地演示":
        url = urlsplit(base)
        if url.scheme != "https" or not url.hostname or url.username or url.password or url.query or url.fragment or not model:
            raise ValueError("请填写 HTTPS API 地址和模型名。")
        if not key and old and old["base"] != base:
            raise ValueError("变更 API 地址时，请重新输入对应密钥。")
    secret = win32crypt.CryptProtectData(key.encode(), "知遇", None, None, None, 1) if key else old["secret"] if old else None
    db.execute("insert or replace into profiles values(?,?,?,?)", (provider, base, model, secret))
    db.execute("update settings set provider=?", (provider,))

def complete(profile, messages):
    if not profile or not profile["secret"]:
        raise ValueError("请在设置中保存 API Key。")
    key = win32crypt.CryptUnprotectData(profile["secret"], None, None, None, 1)[1].decode()
    try:
        r = requests.post(profile["base"] + "/chat/completions",
            headers={"Authorization": "Bearer " + key},
            json={"model": profile["model"], "messages": messages},
            timeout=(12, 150), allow_redirects=False)
        if r.status_code != 200:
            raise ValueError(f"模型服务返回 HTTP {r.status_code}。请检查地址、模型、密钥和额度。")
        content = r.json()["choices"][0]["message"]["content"].strip()
        if not content:
            raise KeyError()
        return content.replace(key, "〔密钥已隐藏〕")
    except requests.RequestException:
        raise ValueError("连接失败或等待超时，请检查网络后重试。") from None
    except (KeyError, IndexError, AttributeError, json.JSONDecodeError):
        raise ValueError("服务未返回可读取的回答，请检查模型设置。") from None

