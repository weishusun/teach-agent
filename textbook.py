"""Explicit user intent, full-history synthesis and crash-recoverable file publication."""
import os
import re
import sys
import uuid
from pathlib import Path
from models import complete

SKILL = (Path(getattr(sys, "_MEIPASS", Path(__file__).parent)) / "skills/conversation-to-textbook/SKILL.md").read_text(encoding="utf-8-sig")

def requested(text):
    if re.search(r"(不(?:要|用|必)|别|暂缓|取消).{0,32}(整理|生成|写|保存|教材|讲义)", text):
        return False
    if re.search(r"(怎么|如何|为什么|怎样).{0,18}(编|整理|生成|写|做|使用|阅读).{0,16}(教材|讲义)", text):
        return False
    return bool(re.search(r"(?:整理|写|做|编|保存|转|汇总)(?:成|为|出|作|一份|一本|个|份).{0,20}(教材|讲义)|(?:生成|制作|编写|整理)(?:一[份本篇]|本次|当前|这次|新的)?(?:学习|教学)?(?:教材|讲义)|(?:教材|讲义).{0,6}(整理出来|保存下来)", text, re.S))

def generate(profile, history, request, demo):
    if not history:
        raise ValueError("当前对话还没有教学内容，请先和老师聊几句。")
    material = "\n\n".join(m["content"] for m in history)
    if demo:
        return "# " + history[0]["content"].splitlines()[0][:32] + "\n\n> 本地演示 · 对话摘录\n\n" + "\n\n".join(
            ("## 学员的问题\n\n" if m["role"] == "user" else "## 老师的讲解\n\n") + m["content"] for m in history)
    system = SKILL + "\n仅输出 Markdown 正文。整理范围以最后的学员要求为准。"
    # Bound each request while retaining evidence from the beginning of long lessons.
    while len(material) > 36000:
        parts = []
        for start in range(0, len(material), 20000):
            notes = complete(profile, [{"role":"system","content":system},
                {"role":"user","content":f"整理要求：{request}\n提炼本段相关教学材料，保留出处和更正，限 2500 字：\n{material[start:start+20000]}"}])
            parts.append(notes)
        reduced = "\n\n".join(parts)
        if len(reduced) >= len(material):
            raise ValueError("模型未能压缩长对话，请换用其他模型重试。")
        material = reduced
    return complete(profile, [{"role":"system","content":system},{"role":"user","content":material + "\n\n学员的教材要求：" + request}])

def publish(folder, body, rid):
    title = next((x[2:].strip() for x in body.splitlines() if x.startswith("# ")), "学习讲义")
    stem = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", title)[:54].strip(" .") or "学习讲义"
    if stem.split(".")[0].upper() in {"CON","PRN","AUX","NUL",*(f"COM{i}" for i in range(10)),*(f"LPT{i}" for i in range(10))}:
        stem = "_" + stem
    data = body.encode("utf-8")
    folder.mkdir(parents=True, exist_ok=True)
    temp = folder / (uuid.uuid4().hex + ".tmp")
    try:
        with temp.open("xb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        for n in range(10000):
            suffix = f" ({n})" if n else ""
            target = folder / f"{stem} · {rid[:12]}{suffix}.md"
            try:
                os.rename(temp, target)  # Windows refuses to replace an existing destination.
                return target.name
            except FileExistsError:
                if target.read_bytes() == data:
                    return target.name
    finally:
        temp.unlink(missing_ok=True)
    raise ValueError("同名文件过多，请检查教材目录。")

