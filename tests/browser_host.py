"""Serve two successive fresh desktop hosts for the isolated Edge acceptance test."""
from pathlib import Path
import sys
import threading
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from app import create_host

server,url=create_host(Path(sys.argv[1]))
threading.Thread(target=server.serve_forever,daemon=True).start()
print(url,flush=True)
sys.stdin.readline()
server.shutdown()
server.server_close()

