"""Windows desktop host. A capability token protects the loopback RPC interface."""
import ctypes
import hmac
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import secrets
import subprocess
import sys
import threading
import time
from urllib.parse import parse_qs, urlsplit
from studio import Studio

BASE = Path(getattr(sys, "_MEIPASS", Path(__file__).parent))
ASSETS = BASE / "ui"


def create_host(folder):
    studio = Studio(folder)
    token = secrets.token_urlsafe(32)
    lifecycle = {"seen": False, "last": time.monotonic(), "bye_at": None}

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def touch(self):
            lifecycle["seen"] = True
            lifecycle["last"] = time.monotonic()
            lifecycle["bye_at"] = None

        def reply(self, status, body, mime):
            self.send_response(status)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header(
                "Content-Security-Policy",
                "default-src 'self'; img-src 'self' data: blob:; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
            )
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            name = self.path.split("?")[0].lstrip("/") or "index.html"
            if name not in {"index.html", "app.js", "style.css", "leaf.svg", "teacher.svg"}:
                return self.reply(404, b"", "text/plain")
            self.touch()
            self.reply(200, (ASSETS / name).read_bytes(), mimetypes.guess_type(name)[0] or "application/octet-stream")

        def do_POST(self):
            parsed = urlsplit(self.path)
            action = parsed.path.removeprefix("/rpc/")
            header_tok = self.headers.get("X-Studio", "")
            query_tok = parse_qs(parsed.query).get("t", [""])[0]
            if action == "bye" and hmac.compare_digest(header_tok or query_tok, token):
                lifecycle["bye_at"] = time.monotonic()
                return self.reply(200, b'{"value":true}', "application/json")
            if not hmac.compare_digest(header_tok, token):
                return self.reply(403, b"{}", "application/json")
            self.touch()
            if action == "ping":
                return self.reply(200, b'{"value":true}', "application/json")
            try:
                n = int(self.headers["Content-Length"])
                if not 0 < n < 18 * 1024 * 1024:
                    raise ValueError("文件过大。")
                result = studio.call(action, json.loads(self.rfile.read(n)))
                status, obj = 200, dict(value=result)
            except Exception as exc:
                status, obj = 400, dict(error=str(exc) if type(exc) is ValueError else "操作失败，请检查输入或文件是否可读。")
            self.reply(status, json.dumps(obj, ensure_ascii=False).encode(), "application/json")

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    server.lifecycle = lifecycle
    url = f"http://127.0.0.1:{server.server_port}/#{token}"
    return server, url


def edge_path():
    for env in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
        exe = Path(os.environ.get(env, ".")) / "Microsoft/Edge/Application/msedge.exe"
        if exe.is_file():
            return str(exe)
    raise RuntimeError("请先安装 Microsoft Edge。")


def wait_until_closed(proc, lifecycle):
    """兼容 Edge 复用后台进程秒退场景：结合进程状态与前端心跳控制宿主生命周期。"""
    started = time.monotonic()
    while True:
        time.sleep(0.25)
        now = time.monotonic()
        # 若窗口发送了关闭信号且 1.5 秒内无新页面重连（排除 F5 刷新），立即退出
        if lifecycle["bye_at"] is not None and now - lifecycle["bye_at"] > 1.5:
            return
        if proc.poll() is not None:
            # 正常情况下窗口已连上过：心跳超过 5 秒未续期即视为已关闭
            if lifecycle["seen"] and now - lifecycle["last"] > 5.0:
                return
            # 极端情况：窗口长时间未加载成功，20 秒后自动回收进程
            if not lifecycle["seen"] and now - started > 20.0:
                return


def main():
    mutex = ctypes.windll.kernel32.CreateMutexW(None, False, "Local\\ZhiyuPersonalStudio")
    if ctypes.windll.kernel32.GetLastError() == 183:
        ctypes.windll.user32.MessageBoxW(None, "知遇已在运行，请切换到已打开的窗口。", "知遇", 64)
        return
    root = Path(os.environ["LOCALAPPDATA"]) / "Zhiyu"
    host, url = create_host(root)
    threading.Thread(target=host.serve_forever, daemon=True).start()
    try:
        proc = subprocess.Popen([
            edge_path(),
            "--app=" + url,
            "--user-data-dir=" + str(root / "窗口"),
            "--no-first-run",
            "--disable-background-mode",
            "--new-window",
            "--window-size=1280,840",
        ])
        wait_until_closed(proc, host.lifecycle)
    finally:
        host.shutdown()
        host.server_close()
        ctypes.windll.kernel32.CloseHandle(mutex)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        ctypes.windll.user32.MessageBoxW(None, "启动失败，请确认 Microsoft Edge 已安装，并检查本地应用数据目录。", "知遇", 16)
