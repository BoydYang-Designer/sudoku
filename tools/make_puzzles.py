"""解謎樂園題庫產生器。雙擊「產生題庫.bat」開啟視窗，按「產生」後自動存進 data/puzzles.js。

規則和 js/solver.js 相同（tests 會用 solver.js 重新檢查每一題）：
  簡單 easy = 只需 T1～T3，普通 medium = 需要 T4～T6，困難 hard = 需要 T7～T9。
新題目一律接在該主題最後面，不會更動已有的關卡。

指令用法：
  python make_puzzles.py --theme police --size 6 --level medium --count 10
  python make_puzzles.py --plan          把每個主題補到 PLAN 的關卡數
  python make_puzzles.py --lessons       重新產生技巧練習的 90 題（data/lessons.js，會換掉舊題）
"""
import argparse
import json
import os
import random
import re
import sys
import threading
import time
from itertools import combinations
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
BANK = DATA / "puzzles.js"
LESSONS = DATA / "lessons.js"
LEVELS = ["easy", "medium", "hard"]
LEVEL_NAMES = {"easy": "簡單", "medium": "普通", "hard": "困難"}
SIZES = [5, 6, 7, 8]
# 預設 60 關：（盤面, 難度, 題數），難度慢慢上升
PLAN = [(5, "easy", 5), (5, "medium", 5), (6, "easy", 4), (6, "medium", 11),
        (7, "medium", 8), (7, "hard", 7), (8, "medium", 10), (8, "hard", 10)]

# 技巧練習每個技巧的題數：{技巧編號: [(盤面, 題數)]}
LESSON_PLAN = {1: [(5, 10)], 2: [(5, 4), (6, 6)], 3: [(5, 5), (6, 5)], 4: [(5, 4), (6, 6)], 5: [(5, 4), (6, 6)],
               6: [(5, 4), (6, 6)], 7: [(6, 6), (7, 4)], 8: [(6, 6), (7, 4)], 9: [(6, 4), (7, 6)]}


# ---------- 解題 ----------
def bits(mask):
    while mask:
        low = mask & -mask
        yield low.bit_length() - 1
        mask ^= low


class Board:
    """用整數的位元表示一組格子，格子編號 = 橫排*n + 直排。"""

    def __init__(self, reg):
        n = self.n = len(reg)
        self.area = [g for row in reg for g in row]
        self.line = [self.area, [i // n for i in range(n * n)], [i % n for i in range(n * n)]]
        self.units = [[0] * n for _ in range(3)]
        for i in range(n * n):
            for t in range(3):
                self.units[t][self.line[t][i]] |= 1 << i
        self.hits = []
        for i in range(n * n):
            m = 0
            for t in range(3):
                m |= self.units[t][self.line[t][i]]
            r, c = divmod(i, n)
            for a in range(max(0, r - 1), min(n, r + 2)):
                for b in range(max(0, c - 1), min(n, c + 2)):
                    m |= 1 << (a * n + b)
            self.hits.append(m & ~(1 << i))


def next_step(b, open_, left, cap=9):
    """回傳 (技巧編號, 要放的格子或 None, 要排除的格子)；順序與 solver.js 的 nextStep 相同。只用到 T{cap} 為止。"""
    units, line = b.units, b.line
    for t in range(3 if cap > 2 else 1):
        for k in left[t]:
            c = open_ & units[t][k]
            if c and not c & (c - 1):
                return (3 if t else 2), c.bit_length() - 1, 0
    if cap < 4:
        return None
    for g in left[0]:  # T4
        c = open_ & units[0][g]
        for t in (1, 2):
            ks = {line[t][i] for i in bits(c)}
            if len(ks) == 1:
                kill = open_ & units[t][ks.pop()] & ~units[0][g]
                if kill:
                    return 4, None, kill
    if cap < 5:
        return None
    for t in (1, 2):  # T5
        for k in left[t]:
            gs = {b.area[i] for i in bits(open_ & units[t][k])}
            if len(gs) == 1:
                kill = open_ & units[0][gs.pop()] & ~units[t][k]
                if kill:
                    return 5, None, kill
    if cap < 6:
        return None
    for t in range(3):  # T6
        for k in left[t]:
            c = open_ & units[t][k]
            if c:
                kill = open_ & ~units[t][k]
                for i in bits(c):
                    kill &= b.hits[i]
                if kill:
                    return 6, None, kill
    for k in range(2, len(left[0])):  # T7～T9
        for t in (1, 2):
            for a, z in ((0, t), (t, 0)):
                if (9 if k > 2 else 8 if a else 7) > cap:
                    continue
                for pick in combinations(sorted(left[a]), k):
                    own = 0
                    for x in pick:
                        own |= units[a][x]
                    ks = {line[z][i] for i in bits(open_ & own)}
                    if len(ks) == k:
                        kill = 0
                        for x in ks:
                            kill |= units[z][x]
                        kill &= open_ & ~own
                        if kill:
                            return (9 if k > 2 else 8 if a else 7), None, kill
    return None


def grade(reg):
    """回傳 (難度, 費力程度, 最高技巧)；需要假設推理時難度為 None。"""
    b = Board(reg)
    n = b.n
    open_, left = (1 << n * n) - 1, [set(range(n)) for _ in range(3)]
    top, effort = 2, 0
    while left[0]:
        step = next_step(b, open_, left)
        if step is None:
            return None, 0, None
        tech, place, kill = step
        top = max(top, tech)
        effort += (1, 3, 8)[(tech - 1) // 3]
        if place is None:
            open_ &= ~kill
        else:
            open_ &= ~(b.hits[place] | 1 << place)
            for t in range(3):
                left[t].discard(b.line[t][place])
    return LEVELS[(top - 1) // 3], effort, f"T{top}"


def effort_with(reg, cap):
    """只用 T1～T{cap} 解題：回傳費力程度，解不完為 0。旋轉、鏡射後結果相同。"""
    b, n = Board(reg), len(reg)
    open_, left, effort = (1 << n * n) - 1, [set(range(n)) for _ in range(3)], 0
    while left[0]:
        step = next_step(b, open_, left, cap)
        if step is None:
            return 0
        tech, place, kill = step
        effort += (1, 3, 8)[(tech - 1) // 3]
        if place is None:
            open_ &= ~kill
        else:
            open_ &= ~(b.hits[place] | 1 << place)
            for t in range(3):
                left[t].discard(b.line[t][place])
    return effort


def solutions(reg, limit=2):
    n, found = len(reg), []

    def go(r, prev, cols, areas, path):
        if r == n:
            found.append(path)
            return
        for c in range(n):
            g = reg[r][c]
            if cols >> c & 1 or areas >> g & 1 or abs(c - prev) < 2:
                continue
            go(r + 1, c, cols | 1 << c, areas | 1 << g, path + [c])
            if len(found) >= limit:
                return
    go(0, -9, 0, 0, [])
    return found


# ---------- 出題 ----------
def around(n, r, c):
    return [(a, b) for a, b in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)) if 0 <= a < n and 0 <= b < n]


def connected(reg, g):
    n = len(reg)
    cells = {(r, c) for r in range(n) for c in range(n) if reg[r][c] == g}
    todo = [next(iter(cells))]
    seen = set(todo)
    while todo:
        for p in around(n, *todo.pop()):
            if p in cells and p not in seen:
                seen.add(p)
                todo.append(p)
    return seen == cells


def random_solution(n):
    while True:
        s = random.sample(range(n), n)
        if all(abs(a - b) > 1 for a, b in zip(s, s[1:])):
            return s


def make_unique(n):
    """長出區域；有別的解就把那個解用到的一格改給隔壁區，直到只剩唯一解。"""
    while True:
        sol = random_solution(n)
        reg = [[-1] * n for _ in range(n)]
        for r, c in enumerate(sol):
            reg[r][c] = r
        edge = [(p, r) for r, c in enumerate(sol) for p in around(n, r, c)]
        while edge:
            k = random.randrange(len(edge))
            edge[k], edge[-1] = edge[-1], edge[k]
            (r, c), g = edge.pop()
            if reg[r][c] < 0:
                reg[r][c] = g
                edge += [(p, g) for p in around(n, r, c) if reg[p[0]][p[1]] < 0]
        for _ in range(40):
            other = [s for s in solutions(reg) if s != sol]
            if not other:
                return reg, sol
            moves = [(r, c, reg[a][b]) for r, c in enumerate(other[0]) if c != sol[r]
                     for a, b in around(n, r, c) if reg[a][b] != reg[r][c]]
            random.shuffle(moves)
            for r, c, h in moves:
                g = reg[r][c]
                reg[r][c] = h
                if connected(reg, g):
                    break
                reg[r][c] = g
            else:
                break


def signature(reg):
    """旋轉、鏡射後相同的題目視為同一題。"""
    out, g = [], [list(r) for r in reg]
    for _ in range(4):
        g = [list(r) for r in zip(*g[::-1])]
        for v in (g, [r[::-1] for r in g]):
            names = {}
            out.append("".join(str(names.setdefault(x, len(names))) for r in v for x in r))
    return min(out)


def generate(n, level, count, seen, on_step=None, stop=None):
    """產生 count 題，由易到難排好。stop 有設定時提早結束，回傳已完成的題目。"""
    made = []
    while len(made) < count and not (stop and stop.is_set()):
        reg, sol = make_unique(n)
        lv, effort, tech = grade(reg)
        if lv != level:
            continue
        sig = signature(reg)
        if sig in seen:
            continue
        seen.add(sig)
        made.append((effort, {"size": n, "level": level, "tech": tech, "regions": ["".join(map(str, r)) for r in reg], "solution": sol}))
        if on_step:
            on_step(len(made))
    return [p for _, p in sorted(made, key=lambda x: x[0])]


# ---------- 存檔 ----------
def themes():
    text = (DATA / "themes.js").read_text(encoding="utf-8")
    return dict(re.findall(r"dir:'(\w+)'.*?title:'([^']+)'", text))


def load():
    text = BANK.read_text(encoding="utf-8")
    bank = json.loads(text[text.index("window.PUZZLES=") + 15:].split("; //")[0].strip().rstrip(";"))
    return {k: bank.get(k, []) for k in themes()}


def save(bank):
    parts = [json.dumps(k) + ":[\n" + ",\n".join(json.dumps(p, separators=(",", ":")) for p in v) + "\n]" for k, v in bank.items()]
    text = ("// 關卡題庫，由 tools/make_puzzles.py 或 tools/admin.html 產生。第 1 筆就是第 1 關，已上線的請勿改順序\n"
            "window.PUZZLES={\n" + ",\n".join(parts) + "\n};\n")
    tmp = BANK.with_suffix(".tmp")
    tmp.write_text(text, encoding="utf-8", newline="\n")
    os.replace(tmp, BANK)  # 全部寫好才換上，中途當掉不會弄壞舊題庫


def add(keys, n, level, count, on_step=None, stop=None):
    """每個主題各加 count 題，回傳 {主題: 實際題數}。"""
    result = {}
    for key in keys:
        seen = {signature(p["regions"]) for v in load().values() for p in v}
        new = generate(n, level, count, seen, on_step and (lambda d, k=key: on_step(k, d)), stop)
        bank = load()
        bank[key] += new
        if new:
            save(bank)
        result[key] = len(new)
    return result


def fill_plan():
    for key in themes():
        have = len(load()[key])
        for n, level, count in PLAN:
            skip = min(have, count)
            have -= skip
            if count > skip:
                t = time.time()
                add([key], n, level, count - skip)
                print(f"{key} {n}x{n} {level} +{count - skip}  {time.time() - t:.1f}s", flush=True)


def make_lessons():
    """每題從空盤面就能解完，一定要用到該技巧，也不需要更難的技巧。從 3 倍的候選題挑步驟少的，由易到難排。"""
    text = LESSONS.read_text(encoding="utf-8")
    at = text.index("window.LESSONS=") + 15
    lessons = json.loads(text[at:].strip().rstrip(";"))
    seen = {signature(p["regions"]) for v in load().values() for p in v}
    for x in lessons:
        tech, boards = int(x["tech"][1:]), []
        cap = max(tech, 2)  # T1 只是排除，要配合 T2 才能放棋子
        for n, count in LESSON_PLAN[tech]:
            pool = []
            while len(pool) < count * 3:
                reg, _ = make_unique(n)
                effort = effort_with(reg, cap)
                if not effort or cap > 2 and effort_with(reg, cap - 1) or signature(reg) in seen:
                    continue
                seen.add(signature(reg))
                pool.append((effort, ["".join(map(str, r)) for r in reg]))
            boards += [reg for _, reg in sorted(pool)[:count]]
        x["boards"] = boards
        print(x["tech"], len(boards), flush=True)
    body = ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in lessons)
    tmp = LESSONS.with_suffix(".tmp")
    tmp.write_text(text[:at] + "[\n" + body + "\n];\n", encoding="utf-8", newline="\n")
    os.replace(tmp, LESSONS)


# ---------- 視窗 ----------
def window():
    import tkinter as tk
    from tkinter import messagebox, ttk
    names = themes()
    root = tk.Tk()
    root.title("解謎樂園題庫產生器")
    box = ttk.Frame(root, padding=16)
    box.grid()
    choices = {"全部主題": list(names), **{v: [k] for k, v in names.items()}}
    fields = [("主題", list(choices), 0), ("盤面", [f"{n}×{n}" for n in SIZES], 3), ("難度", list(LEVEL_NAMES.values()), 2)]
    picks = []
    for i, (label, values, now) in enumerate(fields):
        ttk.Label(box, text=label).grid(row=i, column=0, sticky="w", pady=4)
        c = ttk.Combobox(box, values=values, state="readonly", width=16)
        c.current(now)
        c.grid(row=i, column=1, pady=4)
        picks.append(c)
    ttk.Label(box, text="每個主題加幾關").grid(row=3, column=0, sticky="w", pady=4)
    num = ttk.Spinbox(box, from_=1, to=100, width=16)
    num.set(5)
    num.grid(row=3, column=1, pady=4)
    status, total = tk.StringVar(), tk.StringVar()
    ttk.Label(box, textvariable=total, justify="left").grid(row=4, columnspan=2, sticky="w", pady=8)
    ttk.Label(box, textvariable=status, wraplength=300).grid(row=5, columnspan=2, sticky="w")
    go = ttk.Button(box, text="產生並存檔")
    halt = ttk.Button(box, text="停止", state="disabled")
    go.grid(row=6, column=0, pady=10)
    halt.grid(row=6, column=1)
    stop, messages = threading.Event(), []

    def refresh():
        total.set("目前關卡數：" + "、".join(f"{names[k]} {len(v)}" for k, v in load().items()))

    def work(keys, n, level, count):
        try:
            r = add(keys, n, level, count, lambda k, d: messages.append(f"{names[k]}：已完成 {d} / {count} 題"), stop)
            text = "已存進 data/puzzles.js：" + "、".join(f"{names[k]} +{v}" for k, v in r.items())
            messages.append(("done", text + "。請用 GitHub Desktop Commit 再 Push，手機才會更新。"))
        except Exception as e:  # 顯示給使用者，題庫檔保持原樣
            messages.append(("done", f"失敗，題庫沒有更動：{e}"))

    def poll():
        while messages:
            m = messages.pop(0)
            if isinstance(m, tuple):
                go["state"], halt["state"] = "normal", "disabled"
                refresh()
                m = m[1]
            status.set(m)
        root.after(150, poll)

    def begin():
        try:
            count = int(num.get())
            assert 1 <= count <= 100
        except (ValueError, AssertionError):
            messagebox.showerror("題數不對", "請輸入 1 到 100")
            return
        stop.clear()
        go["state"], halt["state"] = "disabled", "normal"
        status.set("出題中…")
        args = (choices[picks[0].get()], SIZES[picks[1].current()], LEVELS[picks[2].current()], count)
        threading.Thread(target=work, args=args, daemon=True).start()

    go["command"], halt["command"] = begin, stop.set
    refresh()
    poll()
    root.mainloop()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--theme", choices=list(themes()))
    ap.add_argument("--size", type=int, choices=SIZES)
    ap.add_argument("--level", choices=LEVELS)
    ap.add_argument("--count", type=int, default=1)
    ap.add_argument("--plan", action="store_true")
    ap.add_argument("--lessons", action="store_true")
    a = ap.parse_args()
    if a.lessons:
        make_lessons()
    elif a.plan:
        fill_plan()
    elif a.size and a.level:
        print(add([a.theme] if a.theme else list(themes()), a.size, a.level, a.count))
    else:
        window()
