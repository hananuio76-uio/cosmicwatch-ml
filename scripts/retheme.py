#!/usr/bin/env python3
"""CosmicWatch 3.0 retheme: cyan/violet-blue -> emerald/lime on graphite."""
import glob, re, os

ROOT = "/home/z/my-project"

# hex maps (applied to all cw files EXCEPT Earth.tsx natural-planet colors)
HEX = {
    "#19ddf5": "#20c968",
    "#22d3ee": "#20c968",
    "#9474ff": "#a3e635",
    "#a78bfa": "#a3e635",
    "#6bcbff": "#4ade80",
    "#38bdf8": "#4ade80",
    "#8b5cf6": "#a3e635",
    "#fb7185": "#a3e635",
    "#fbbf24": "#a3e635",
    "#f87171": "#f1f4f0",
    "rgba(25,221,245": "rgba(32,201,104",
    "rgba(25, 221, 245": "rgba(32, 201, 104",
    "rgba(34,211,238": "rgba(32,201,104",
    "rgba(34, 211, 238": "rgba(32, 201, 104",
    "rgba(148,116,255": "rgba(163,230,53",
    "rgba(148, 116, 255": "rgba(163, 230, 53",
    "rgba(167,139,250": "rgba(163,230,53",
    "rgba(167, 139, 250": "rgba(163, 230, 53",
    "rgba(164,78,175": "rgba(163,230,53",
}

CLASS_MAP = [
    ("cyan-", "emerald-"),
    ("violet-", "lime-"),
    ("rose-", "lime-"),
    ("amber-", "lime-"),
]

def process(path):
    s = open(path).read()
    orig = s
    for a, b in HEX.items():
        s = s.replace(a, b)
    if os.path.basename(path) != "Earth.tsx":
        for a, b in CLASS_MAP:
            s = re.sub(r"\b" + a, b, s)  # word boundary: bg-cyan-, text-cyan- ...
        # scene accents -> green family
        s = s.replace('"cyan"', '"emerald"').replace('"blue"', '"lime"').replace('"violet"', '"emerald"')
        s = s.replace("'cyan'", "'emerald'").replace("'blue'", "'lime'").replace("'violet'", "'emerald'")
    if s != orig:
        open(path, "w").write(s)
        return True
    return False

changed = []
for p in glob.glob(f"{ROOT}/src/components/cw/**/*.tsx", recursive=True) + \
         glob.glob(f"{ROOT}/src/components/cw/**/*.ts", recursive=True) + \
         glob.glob(f"{ROOT}/src/lib/cw/*.ts"):
    if "Earth.tsx" in p:
        continue  # keep planet colors natural
    if process(p):
        changed.append(os.path.basename(p))
print("changed:", sorted(set(changed)))

# scene accent type needs the green names
p = f"{ROOT}/src/lib/cw/scene.ts"
s = open(p).read()
s = s.replace('export type SceneAccent = "cyan" | "blue" | "violet";',
              'export type SceneAccent = "emerald" | "lime" | "mint";')
s = s.replace('''export const ACCENT_HEX: Record<SceneAccent, string> = {
  emerald: "#20c968",
  lime: "#a3e635",
  mint: "#4ade80",
};''', '''export const ACCENT_HEX: Record<SceneAccent, string> = {
  emerald: "#20c968",
  lime: "#a3e635",
  mint: "#4ade80",
};''')
s = s.replace('const accents: SceneAccent[] = ["emerald", "lime", "emerald"];',
              'const accents: SceneAccent[] = ["emerald", "lime", "mint"];')
open(p, "w").write(s)
print("scene accents done")
