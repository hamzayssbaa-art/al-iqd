"""Feed the same xoshiro128** generator used in model.js into the UNCHANGED run() from necklace_model.py,
and print results for a few seeds so they can be compared with the JavaScript port."""
import sys, math, json
import numpy as np
src = open(sys.argv[1]).read()
code = src.split("\nfor nm,kw in")[0]          # the model's code, without the printing loop at the end
M32 = 0xFFFFFFFF
class Xo:
    def __init__(self, seed):
        self.x = seed & M32
        self.s = [self.sm() for _ in range(4)]
    def sm(self):
        self.x = (self.x + 0x9e3779b9) & M32
        z = self.x
        z = ((z ^ (z >> 16)) * 0x85ebca6b) & M32
        z = ((z ^ (z >> 13)) * 0xc2b2ae35) & M32
        return (z ^ (z >> 16)) & M32
    @staticmethod
    def rotl(v, k): return ((v << k) | (v >> (32 - k))) & M32
    def next(self):
        a, b, c, d = self.s
        r = (self.rotl((b * 5) & M32, 7) * 9) & M32
        t = (b << 9) & M32
        c ^= a; d ^= b; b ^= c; a ^= d; c ^= t; d = self.rotl(d, 11)
        self.s = [a, b, c, d]
        return r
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
ns = {}
exec(code, ns)
ns["np"].random.default_rng = Gen      # only the generator is swapped
cases = [("normal", {}), ("crisis", dict(world=True)), ("vault", dict(loot=True)), ("vaultcrisis", dict(world=True, loot=True)),
         ("nosurplus", dict(over=1.0)), ("rep3", dict(rep=3)), ("vaultcrisis3", dict(world=True, loot=True, rep=3))]
seeds = [int(x) for x in sys.argv[2].split(",")]
out = {}
for sid, kw in cases:
    for mode in ("none", "own", "hub", "web"):
        for s in seeds:
            out[f"{sid}|{mode}|{s}"] = [float(x) for x in ns["run"](mode, s, **kw)]
print(json.dumps(out))
