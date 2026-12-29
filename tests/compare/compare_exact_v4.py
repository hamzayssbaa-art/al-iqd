"""Feed the generator used in model.js into the UNCHANGED run() of necklace_model.py v4 and print results,
so they can be compared number for number with model.js. Usage: python3 -I compare_exact_v4.py necklace_model.py 0,1"""
import sys, math, json
import numpy as np
src = open(sys.argv[1]).read()
code = src.split("\nC=dict(world=True)")[0]
M32 = 0xFFFFFFFF
class Xo:
    def __init__(self, seed):
        self.x = seed & M32; self.s = [self.sm() for _ in range(4)]
    def sm(self):
        self.x = (self.x + 0x9e3779b9) & M32; z = self.x
        z = ((z ^ (z >> 16)) * 0x85ebca6b) & M32; z = ((z ^ (z >> 13)) * 0xc2b2ae35) & M32
        return (z ^ (z >> 16)) & M32
    @staticmethod
    def rotl(v, k): return ((v << k) | (v >> (32 - k))) & M32
    def next(self):
        a, b, c, d = self.s
        r = (self.rotl((b * 5) & M32, 7) * 9) & M32; t = (b << 9) & M32
        c ^= a; d ^= b; b ^= c; a ^= d; c ^= t; d = self.rotl(d, 11)
        self.s = [a, b, c, d]; return r
    def u(self):
        hi = self.next() >> 5; lo = self.next() >> 6
        return (hi * 67108864 + lo) / 9007199254740992
class Gen:
    def __init__(self, seed): self.g = Xo(seed)
    def random(self, size=None):
        if size is None: return self.g.u()
        n = int(np.prod(size)); return np.array([self.g.u() for _ in range(n)]).reshape(size)
    def integers(self, lo, hi=None):
        if hi is None: lo, hi = 0, lo
        return lo + math.floor(self.g.u() * (hi - lo))
    def normal(self, loc, scale, size):
        n = int(np.prod(size)); v = []
        for _ in range(n):
            u1 = self.g.u(); u2 = self.g.u()
            v.append(loc + scale * (math.sqrt(-2 * math.log(1 - u1)) * math.cos(2 * math.pi * u2)))
        return np.array(v).reshape(size)
    def permutation(self, n):
        p = list(range(n))
        for i in range(n - 1, 0, -1):
            j = self.integers(i + 1); p[i], p[j] = p[j], p[i]
        return np.array(p)
ns = {}
exec(code, ns)
ns["np"].random.default_rng = Gen      # only the generators are swapped
C = dict(world=True)
cases = [("normal", {}), ("crisis + centre AND 3 vaults down", dict(C, hubfail=True, vaults_down=True)),
         ("one region loses everything once + crisis", dict(C, loot_once=True)),
         ("3-month reserves: crisis + centre down", dict(C, hubfail=True, rep=3)),
         ("crisis, surplus 5%", dict(C, over=1.05)), ("crisis, surplus 0%", dict(C, over=1.0))]
out = {}
for name, kw in cases:
    for mode in ("none", "own", "hub", "web", "hybrid"):
        for s in [int(x) for x in sys.argv[2].split(",")]:
            out[f"{name}|{mode}|{s}"] = float(ns["run"](mode, s, **kw))
print(json.dumps(out))
