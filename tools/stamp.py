# SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
# static/index.html 의 css/js 주소 뒤에 ?v=파일내용해시 를 붙입니다.
# 파일을 고친 뒤 GitHub에 올리기 전에 실행: python tools/stamp.py
# (브라우저가 예전 js/css를 기억해서 새 화면과 섞이는 것을 막음)
import hashlib, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent / "static"
idx = root / "index.html"
html = idx.read_text(encoding="utf8")
def rep(m):
    f = m.group(2)
    h = hashlib.md5((root / f).read_bytes()).hexdigest()[:8]
    return f'{m.group(1)}{f}?v={h}"'
new = re.sub(r'((?:src|href)=")((?:js|css)/[\w.-]+\.(?:js|css))(?:\?v=\w+)?"', rep, html)
if new != html: idx.write_text(new, encoding="utf8"); print("stamp: 버전 갱신")
else: print("stamp: 바뀐 파일 없음")
