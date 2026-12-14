"""ヒントページの HTML を組み立てる。

figures は図版名ごとの {"w", "h", "v", "vm"}（表示幅・高さと、キャッシュ避けの番号）。
"""
from html import escape

CSS_V = "6"
JS_V = "4"


def render_body(item, figures):
    if "p" in item:
        return f"<p>{escape(item['p'])}</p>"
    if "ul" in item:
        lis = "".join(f"<li>{escape(t)}</li>" for t in item["ul"])
        return f'<ul class="points">{lis}</ul>'
    if "answer" in item:
        return f'<p>正解は<span class="answer-word">{escape(item["answer"])}</span></p>'
    m = figures[item["fig"]]
    cls = "fig-link narrow" if item["narrow"] else "fig-link"
    return (
        f'<figure><a class="{cls}" href="img/{item["fig"]}.webp?v={m["v"]}">'
        f'<img src="img/{item["fig"]}-m.webp?v={m["vm"]}" width="{m["w"]}" height="{m["h"]}" '
        f'alt="{escape(item["alt"])}" loading="lazy"></a>'
        f"<figcaption>タップで拡大</figcaption></figure>"
    )


def render_step(step, figures):
    cls = "step answer" if step["answer"] else "step"
    confirm = f' data-confirm="{escape(step["confirm"])}"' if step["confirm"] else ""
    body = "\n        ".join(render_body(b, figures) for b in step["body"])
    return (
        f'    <li class="{cls}" data-label="{escape(step["label"])}"{confirm}>\n'
        f'      <h3>{escape(step["label"])}</h3>\n'
        f'      <div class="step-body">\n        {body}\n      </div>\n'
        f"    </li>"
    )


def render_puzzle(p, figures):
    lead = f'\n  <p class="puzzle-lead">{escape(p["lead"])}</p>' if p.get("lead") else ""
    steps = "\n".join(render_step(s, figures) for s in p["steps"])
    return f"""<section class="puzzle" id="{p['id']}" data-group="{p['group']}" aria-labelledby="{p['id']}-title">
  <a class="back" href="#list">← 一覧へ戻る</a>
  <h2 id="{p['id']}-title">{escape(p['name'])}</h2>{lead}
  <ol class="steps">
{steps}
  </ol>
  <button class="next" type="button" hidden></button>
  <p class="end-note" hidden>この項目のヒントは以上です</p>
</section>"""


def is_inline(p):
    """ヒントが1段階だけで確認もない項目は、一覧の中でその場で開く。"""
    return len(p["steps"]) == 1 and not p["steps"][0]["confirm"]


def render_inline_pick(p, figures):
    step = p["steps"][0]
    wide = ' class="wide"' if p.get("wide") else ""
    mark = f'<span class="pick-mark" aria-hidden="true">{escape(p["mark"])}</span>' if p.get("mark") else ""
    body = "\n        ".join(render_body(b, figures) for b in step["body"])
    return (
        f'    <li{wide}><details class="pick-details" id="{p["id"]}" data-label="{escape(step["label"])}">\n'
        f'      <summary class="pick">{mark}'
        f'<span class="pick-text"><span class="pick-name">{escape(p["name"])}</span>'
        f'<span class="pick-state"></span></span><span class="pick-toggle" aria-hidden="true"></span></summary>\n'
        f'      <div class="step-body inline-hint">\n        {body}\n      </div>\n'
        f"    </details></li>"
    )


def render_pick(p):
    wide = ' class="wide"' if p.get("wide") else ""
    mark = f'<span class="pick-mark" aria-hidden="true">{escape(p["mark"])}</span>' if p.get("mark") else ""
    return (
        f'    <li{wide}><a class="pick" href="#{p["id"]}">{mark}'
        f'<span class="pick-text"><span class="pick-name">{escape(p["name"])}</span>'
        f'<span class="pick-state"></span></span></a></li>'
    )


def render_tab(index, group):
    gid, label, lock = group
    pressed = "true" if index == 0 else "false"
    lock_attr = f' data-lock="{escape(lock)}"' if lock else ""
    after = '<small>配布後</small>' if lock else ""
    return (
        f'    <button type="button" class="tab" data-group="{gid}" aria-controls="group-{gid}" '
        f'aria-pressed="{pressed}"{lock_attr}><span>{escape(label)}</span>{after}</button>'
    )


NEXT_PICK_BUTTON = (
    '  <button type="button" class="next-pick" hidden>'
    "<span>次の質問が届いたら押す</span><small>ヒントの項目が1つ増えます</small></button>\n"
)


def render_group(index, group, puzzles, grid, sequential, figures):
    gid, label, lock = group
    members = [p for p in puzzles if p["group"] == gid]
    picks = "\n".join(render_inline_pick(p, figures) if is_inline(p) else render_pick(p) for p in members)
    grid_cls = "picks grid" if grid else "picks"
    is_sequential = gid in sequential
    seq_attr = " data-sequential" if is_sequential else ""
    next_button = NEXT_PICK_BUTTON if is_sequential else ""
    return (
        f'  <div class="group" id="group-{gid}" data-group="{gid}"{seq_attr}>\n'
        f'  <h2 class="group-title">{escape(label)}のヒント</h2>\n'
        f'  <ul class="{grid_cls}">\n{picks}\n  </ul>\n{next_button}  </div>'
    )


def render_page(lead, groups, puzzles, grid, figures, sequential):
    tabs = "\n".join(render_tab(i, g) for i, g in enumerate(groups))
    panels = "\n".join(render_group(i, g, puzzles, grid, sequential, figures) for i, g in enumerate(groups))
    sections = "\n".join(render_puzzle(p, figures) for p in puzzles if not is_inline(p))
    return f"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="theme-color" content="#10261b">
<title>ヒント｜謎解きディナー『口にできない真実』</title>
<script>document.documentElement.classList.add("js");</script>
<link rel="stylesheet" href="../hint.css?v={CSS_V}">
<script src="../hint.js?v={JS_V}" defer></script>
</head>
<body>
<a class="skip" href="#main">本文へ移動</a>
<header class="page-head">
  <p class="event-name">謎解きディナー『口にできない真実』</p>
  <h1>ヒント</h1>
</header>
<main id="main">
<section id="list" aria-label="ヒント一覧">
  <p class="lead">{lead}</p>
  <p class="tabs-label" id="tabs-label">配られた資料</p>
  <div class="tabs" role="group" aria-labelledby="tabs-label">
{tabs}
  </div>
{panels}
</section>
{sections}
</main>
<dialog class="ask" id="ask" aria-labelledby="ask-message">
  <form method="dialog">
    <p class="ask-message" id="ask-message"></p>
    <p class="ask-note" id="ask-note"></p>
    <div class="ask-actions">
      <button class="ask-cancel" value="cancel">やめる</button>
      <button class="ask-ok" value="ok">表示する</button>
    </div>
  </form>
</dialog>
<dialog class="zoom" id="zoom" aria-labelledby="zoom-title">
  <div class="zoom-bar">
    <p class="zoom-title" id="zoom-title"></p>
    <button type="button" data-zoom-out aria-label="縮小">−</button>
    <span class="zoom-level" aria-live="polite"></span>
    <button type="button" data-zoom-in aria-label="拡大">＋</button>
    <button type="button" data-zoom-close>閉じる</button>
  </div>
  <div class="zoom-stage"><img alt=""></div>
</dialog>
</body>
</html>
"""
