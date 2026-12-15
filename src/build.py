#!/usr/bin/env python3
"""把 src/ 下的源码与 Three.js 引擎、封面图打包成单文件 HTML。

用法：
    cd src && npm install && python3 build.py
可选环境变量：
    THREE_MODULE  指定 three.module.min.js 路径（覆盖 node_modules 里的默认位置）
    OUT           指定输出路径（默认 ../黄未宝梦幻王国.html）
"""
import base64
import os
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent

three_path = Path(os.environ.get(
    "THREE_MODULE", HERE / "node_modules" / "three" / "build" / "three.module.min.js"))
if not three_path.exists():
    raise SystemExit(
        f"找不到 Three.js 引擎：{three_path}\n请先在 src 目录执行 npm install（或设置 THREE_MODULE）")

raw = three_path.read_text(encoding="utf-8")
m = re.search(r"export\s*\{([^{}]*)\};?\s*$", raw)
if not m:
    raise SystemExit("Three.js 构建文件里找不到 export 语句，请确认版本为 0.160.x")

body = raw[:m.start()]
exp = m.group(1)
pairs = []
for it in exp.split(","):
    it = it.strip()
    if not it:
        continue
    if " as " in it:
        a, b = [x.strip() for x in it.split(" as ", 1)]
        pairs.append(f"{b}:{a}")
    else:
        pairs.append(f"{it}:{it}")

engine = "const THREE_OFFLINE=(()=>{\n" + body + "\nreturn {" + ",".join(pairs) + "};})();\n"

head = (HERE / "grand_head.html").read_text(encoding="utf-8")
rides = (HERE / "grand_rides.js").read_text(encoding="utf-8")
tail = (HERE / "grand_tail.js").read_text(encoding="utf-8")
cover = base64.b64encode((HERE / "dusk.jpg").read_bytes()).decode()

out = (head + "\n" + rides + "\n" + tail).replace("__THREE__", engine).replace("__COVER__", cover)

out_path = Path(os.environ.get("OUT", ROOT / "黄未宝梦幻王国.html"))
out_path.write_text(out, encoding="utf-8")
print("written", out_path, out_path.stat().st_size, "bytes")
