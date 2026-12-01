# Soundtrack & SFX film Joseph Stalin (9:16, 30 fps, TOTAL = 2306 frame = 76.87 s).
# Disintesis sendiri dengan numpy/scipy (dsp.py, instruments.py, sfx_gen.py).
# Mix: VO tanpa diubah gainnya, musik ~8 LU di bawah VO (+ ducking -3 dB saat berbicara dari voice/words.json),
# SFX ~14 LU di bawah VO, limiter -1.2 dBTP -> audio/out/mix.wav.
import os
import json
import numpy as np
from scipy import signal
from dsp import (SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, true_peak, lp, hp, bp, st, read_wav, write_wav)
import instruments as I
import sfx_gen as X

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)

FPS, TOTAL = 30, 2306
DUR = TOTAL / FPS
N = ns(DUR)
F = I.m2f
R0 = rng(1878)
def R():
    return rng(int(R0.integers(1 << 30)))

# ---------------- konstanta gambar (sinkron dengan story.ts) ----------------
FLASH = 344 / FPS
HAMMER_HITS = [16.55, 17.25, 17.95]
MANIFESTO_T = 23.1
CLIMB_T0, CLIMB_T1 = 29.9, 33.05
PURGE_T = [36.05, 36.75, 37.45]
WALL_FLIP_T = 46.8
GULAG_LABOR, GULAG_EXILE, GULAG_PURGE = 49.27, 50.33, 51.2
CANNON_T = [53.65, 54.45, 55.2]
VICTORY_T = 55.73
DEATH_1953 = 57.67
CUTS = [158, 304, 344, 484, 554, 636, 850, 896, 1074, 1146, 1290, 1404, 1478, 1510, 1536, 1672, 1824, 1888, 1986]

cues = []
def cue(t, what):
    cues.append((t, what))

# =====================================================================================================================
# MUSIK: tema orisinal 8 birama dalam D minor (100 bpm, Q = 0.6 s) — dari kotak musik masa kecil Georgia,
# ledakan brass diktator, ketegangan seminari & revolusi, mars industri, dinginnya Gulag, hingga penutup haru.
# =====================================================================================================================
class Band:
    def __init__(self):
        self.tr = {}
    def add(self, name, x, t, p=0.0, g=1.0):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
        place(self.tr[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)

B = Band()
def TR(hz, depth=0.3):
    return lambda t: 1 - depth * (0.5 + 0.5 * np.sin(2 * np.pi * hz * t))

Q = 0.6
# Tema D minor (offset ketukan, panjang, midi)
THEME = [
    (0, 1, 62), (1, 1, 65), (2, 1.5, 69), (3.5, 0.5, 67),
    (4, 1, 65), (5, 1, 64), (6, 2, 62),
    (8, 1, 67), (9, 1, 70), (10, 1.5, 69), (11.5, 0.5, 67),
    (12, 1.5, 65), (13.5, 0.5, 64), (14, 2, 64),
    (16, 1, 70), (17, 1, 69), (18, 1, 67), (19, 1, 65),
    (20, 1, 64), (21, 1, 65), (22, 2, 67),
    (24, 1, 69), (25, 1, 67), (26, 1, 65), (27, 1, 64),
    (28, 4, 62),
]
CHORDS = ["Dm", "Dm", "Gm", "A", "Bb", "Gm", "A7", "Dm"]
CH = {
    "Dm": [50, 57, 62, 65], "Gm": [43, 55, 58, 62], "A": [45, 57, 61, 64],
    "A7": [45, 55, 61, 64], "Bb": [46, 53, 58, 62], "F": [41, 53, 57, 60],
}

def play_theme(t0, bars, vel=0.75, q=Q, mode="brass", glock=False):
    lo, hi = min(bars), max(bars)
    for (b, d, m) in THEME:
        bar = int(b // 4) + 1
        if bar < lo or bar > hi:
            continue
        t = t0 + (b - (lo - 1) * 4) * q
        if mode == "musicbox":
            B.add("box", I.musicbox(F(m + 12), vel * 0.85, R(), dur=1.2), t, 0.15)
            B.add("pizz", I.pluck(F(m - 12), vel * 0.55, R(), dur=0.7, bright=0.4), t, -0.15)
        else:
            B.add("lead", I.brass(F(m), d * q * 0.9, vel, R(), kind="horn"), t, 0.05)
            if glock:
                B.add("glock", I.glock(F(m + 12), 0.45, R(), dur=1.1), t, 0.25)
    if mode == "brass":
        for bar in bars:
            c = CH[CHORDS[bar - 1]]
            tb = t0 + (bar - lo) * 4 * q
            for k in range(4):
                if k % 2 == 0:
                    B.add("low", I.brass(F(c[0] - 12 if c[0] > 45 else c[0]), q * 0.85, 0.72 * vel, R(), kind="tuba"), tb + k * q, -0.1)
                else:
                    for m in c[1:]:
                        B.add("horns", I.brass(F(m), q * 0.48, 0.45 * vel, R(), kind="horn"), tb + k * q, 0.22)
            B.add("perc", I.timpani(F(c[0] - 12 if c[0] > 45 else c[0]), 0.6 * vel, R(), dur=1.4), tb, 0.0)
            for k in range(8):
                B.add("perc", I.snare(0.24 + 0.14 * (k % 2 == 0), R(), dur=0.22), tb + k * q / 2, 0.15)

# 1. Hook (0.0 - 5.27): kotak musik masa kecil Georgia, lalu 5.27 ledakan brass diktator sampai FLASH (11.47)
play_theme(0.15, range(1, 3), vel=0.72, q=0.64, mode="musicbox")
B.add("pad", I.pad([F(50), F(57), F(65)], 4.8, 0.35, R(), att=0.4, rel=0.6), 0.15)
play_theme(5.27, range(5, 8), vel=0.88, q=0.58, mode="brass", glock=False)
B.add("perc", I.cymbal(0.75, R(), 2.8), FLASH, 0.0)
B.add("low", I.brass(F(38), 1.4, 0.85, R(), kind="tuba", fall=-1.0), 10.3, 0.0)
cue(0.15, "music: Georgia musicbox hook -> Stalin brass reveal at 5.27 -> flash cymbal at 11.47")

# 2. Masa kecil 1878 & seminari (11.67 - 25.9)
B.add("pad", I.pad([F(50), F(53), F(57)], 6.5, 0.38, R(), att=0.5, rel=0.8), 11.8)
for k, m in enumerate([62, 65, 64, 62, 69, 65, 64, 62]):
    B.add("pizz", I.pluck(F(m), 0.55, R(), dur=0.7, bright=0.35), 12.0 + k * 0.72, -0.2 if k % 2 else 0.2)
B.add("pad", I.pad([F(53), F(57), F(60)], 2.6, 0.42, R(), att=0.3, rel=0.6), 18.6)
for k, m in enumerate([74, 77, 81, 86]):
    B.add("glock", I.glock(F(m), 0.5, R(), dur=1.2), 18.75 + k * 0.48, 0.25)
# Seminari: pizzicato mengendap lalu kilau glock saat pamflet merah muncul (23.1)
for k in range(12):
    m = [50, 57, 58, 57, 55, 53][k % 6]
    B.add("pizz", I.pluck(F(m), 0.62, R(), dur=0.55, bright=0.5), 21.3 + k * 0.36, 0.15 if k % 2 else -0.15)
for k, m in enumerate([74, 77, 81, 86]):
    B.add("glock", I.glock(F(m + 12), 0.6, R(), dur=0.8), MANIFESTO_T + k * 0.09, 0.25)
B.add("lead", I.brass(F(62), 0.7, 0.65, R(), kind="stab"), MANIFESTO_T + 0.35, 0.0)
cue(11.8, "music: childhood pluck -> mother warmth -> sneaky seminary & manifesto glock 23.1")

# 3. Bolshevik & mendaki tangga kekuasaan (25.9 - 33.9)
for k in range(16):
    tk = 26.2 + k * 0.46
    if tk > CLIMB_T1:
        break
    step_up = max(0, k - 7)
    B.add("perc", I.snare(0.32 + 0.03 * k, R(), dur=0.25), tk, 0.1)
    B.add("low", I.brass(F(45 + step_up), 0.36, 0.55 + 0.02 * k, R(), kind="tuba"), tk, -0.1)
    if k % 2 == 0:
        B.add("perc", I.timpani(F(38 + (step_up % 5)), 0.5 + 0.03 * k, R(), dur=0.8), tk, 0.0)
B.add("lead", I.brass(F(69), 0.9, 0.8, R(), kind="horn"), CLIMB_T1 - 0.1, 0.0)
B.add("perc", I.cymbal(0.6, R(), 1.6), CLIMB_T1, 0.0)
cue(26.2, "music: Bolshevik march & ascending climb timpani to summit 33.05")

# 4. Lenin meninggal & pembersihan pesaing (33.9 - 40.1)
B.add("glock", I.glock(F(62), 0.65, R(), dur=2.4), 34.4, 0.0)
B.add("pad", I.pad([F(38), F(45), F(53)], 2.2, 0.45, R(), att=0.4, rel=0.4), 34.4)
for k, tp in enumerate(PURGE_T):
    B.add("lead", I.brass(F(58 - k * 2), 0.24, 0.85, R(), kind="stab"), tp, 0.0)
    B.add("perc", I.timpani(F(38), 0.78, R(), dur=0.9), tp, 0.0)
B.add("low", I.brass(F(38), 1.6, 0.85, R(), kind="tuba"), 38.3, 0.0)
B.add("horns", I.brass(F(50), 1.6, 0.65, R(), kind="horn"), 38.3, 0.1)
cue(34.4, "music: death bell -> 3 purge brass stabs -> Stalin solo power chord")

# 5. Negara industri & parade militer (40.1 - 45.4)
play_theme(40.25, range(1, 3), vel=0.84, q=0.56, mode="brass", glock=True)
play_theme(42.9, range(5, 7), vel=0.9, q=0.55, mode="brass", glock=False)
cue(40.25, "music: industrial & military parade brass march")

# 6. Di balik kemajuan -> kelaparan, kerja paksa, pengusiran, pembersihan (45.4 - 52.7)
# Hening musik sejenak di 45.4-46.7 saat "Tapi di balik kemajuan itu"
B.add("pad", I.pad([F(46), F(50), F(53)], 5.6, 0.45, R(), att=0.4, rel=0.5, warm=650, trem=TR(7.5)), 46.8)
for k, tm in enumerate([47.2, 48.0, 48.8, 49.6, 50.4, 51.2, 52.0]):
    B.add("pizz", I.pluck(F(50 - (k % 3)), 0.55, R(), dur=0.7, bright=0.25), tm, -0.25 if k % 2 else 0.25)
cue(46.8, "music: stark tremolo pad & low pizzicato under famine/gulag")

# 7. PD II Perang & Kemenangan (52.7 - 57.7)
for (tt_, v) in I.snare_roll(52.8, 55.6, 0.25, 0.85, R(), rate=24.0):
    B.add("perc", I.snare(v * 0.65, R(), dur=0.18), tt_, 0.1)
for tc in CANNON_T:
    B.add("perc", I.timpani(F(38), 0.9, R(), dur=1.5), tc, 0.0)
B.add("perc", I.cymbal(0.8, R(), 2.6), VICTORY_T, 0.0)
for m in [62, 66, 69, 74]:  # akord D mayor kemenangan!
    B.add("horns", I.brass(F(m), 1.8, 0.72, R(), kind="horn"), VICTORY_T, 0.05)
cue(52.8, "music: WWII snare roll & cannon timpani -> D major victory fanfare 55.73")

# 8. Kematian 1953 (hening 57.6 - 58.6) & Warisan Kontroversial (57.6 - 70.3)
B.add("vibes", I.vibes(F(62), 0.6, R(), dur=2.2), 58.6, 0.0)
B.add("pad", I.pad([F(50), F(57), F(62)], 4.0, 0.42, R(), att=0.6, rel=0.6), 58.6)
# Superpower (62.9 - 66.2): cerah & megah
play_theme(62.95, [1, 2], vel=0.78, q=0.58, mode="brass", glock=True)
# Penderitaan (66.2 - 70.3): dingin & kelam
B.add("pad", I.pad([F(46), F(50), F(53)], 3.8, 0.45, R(), att=0.4, rel=0.6, warm=600, trem=TR(5.5)), 66.2)
for k, m in enumerate([65, 64, 62, 58]):
    B.add("vibes", I.vibes(F(m), 0.55, R(), dur=1.4), 66.5 + k * 0.8, -0.2)
cue(58.6, "music: 1953 silence & vibes -> superpower brass -> sorrowful pad")

# 9. Penutup reflektif (70.3 - 76.87)
play_theme(70.4, [7, 8], vel=0.72, q=0.66, mode="brass", glock=True)
B.add("pad", I.pad([F(50), F(57), F(62), F(65)], 4.8, 0.45, R(), att=0.5, rel=1.0), 71.2)
B.add("vibes", I.vibes(F(74), 0.55, R(), dur=2.2), 75.5, 0.0)
cue(70.4, "music: reflective D minor finale cadence")

# =====================================================================================================================
# SFX
# =====================================================================================================================
S = {}
def sfx(name, x, t, p=0.0, g=1.0):
    if name not in S:
        S[name] = np.zeros((2, N))
    place(S[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)

def env_cut(x, fin=0.3, fout=0.5):
    x = np.array(x, float)
    n = x.shape[-1]
    e = np.ones(n)
    a, b = min(n, ns(fin)), min(n, ns(fout))
    e[:a] = np.linspace(0, 1, a)
    e[n - b:] *= np.linspace(1, 0, b)
    return x * e

def cannon(r):
    d = 2.2
    t = np.arange(ns(d)) / SR
    thump = np.sin(2 * np.pi * np.cumsum(32 + 52 * np.exp(-t / 0.08)) / SR) * np.exp(-t / 0.35)
    burst = lp(r.standard_normal(len(t)), 900, 2) * np.exp(-t / 0.16) * 0.85
    crack = hp(r.standard_normal(len(t)), 2400) * np.exp(-t / 0.014) * 0.65
    rumble = lp(r.standard_normal(len(t)), 140, 2) * np.exp(-t / 1.0) * 0.9
    return fades(thump * 1.3 + burst + crack + rumble, 0.0005, 0.2)

def crowd(dur, r, voices=10, base=(110, 230), level=1.0):
    out = np.zeros((2, ns(dur)))
    for k in range(voices):
        b = r.uniform(*base)
        x = X.babble(dur, rng(int(r.integers(1 << 30))), b, r.uniform(0.95, 1.15), rate=r.uniform(3.5, 5.0), active=r.uniform(0.5, 0.8))
        out += pan(x, r.uniform(-0.8, 0.8))
    return out * level / np.sqrt(voices)

def cheer(t, dur, r, n=12, g=1.0):
    for k in range(n):
        rr = rng(int(r.integers(1 << 30)))
        sfx("crowd", X.hurrah(rr, rr.uniform(110, 260), rr.uniform(0.95, 1.2), kid=k % 5 == 0), t + rr.uniform(0, dur * 0.55), rr.uniform(-0.8, 0.8), g * rr.uniform(0.5, 1.0))
    sfx("crowd", X.applause(dur, R(), people=24), t + 0.1, 0.0, 0.65 * g)

# Ambien luar ruangan & angin
sfx("amb", env_cut(X.breeze(25.5, R(), level=0.7, gust=0.14), 0.3, 0.5), 0.0, 0.0, 0.45)
sfx("amb", env_cut(X.bird_chirps(5.0, R(), density=0.8), 0.3, 0.5), 0.2, 0.3, 0.55)
sfx("amb", env_cut(X.flag_flutter(10.0, R()), 0.3, 0.4), 5.3, -0.2, 0.4)
sfx("amb", env_cut(X.breeze(20.0, R(), level=0.9, gust=0.22, bright=1100), 0.4, 0.6), 45.4, 0.0, 0.55)

# Whoosh pada potongan besar & kilat
for f in CUTS:
    sfx("whoosh", X.whoosh(0.45, R(), peak=0.22, tail=0.15), max(0.0, f / FPS - 0.25), 0.0, 0.4)
sfx("whoosh", X.whoosh(1.0, R(), peak=0.45, tail=0.25), FLASH - 0.5, 0.0, 0.8)

# Shot 5: palu tukang sepatu Ayah Beso
for th in HAMMER_HITS:
    sfx("hammer", X.hammer_hit(R(), big=0.95), th, -0.1, 0.9)
cue(HAMMER_HITS[0], "sfx: cobbler hammer hits x3")

# Shot 7: kilau ide revolusi
sfx("toy", X.clink(R(), f0=3600, dur=0.12), MANIFESTO_T, 0.0, 0.6)

# Shot 8 & 9: sorak Bolshevik & langkah naik tangga Kremlin
cheer(26.5, 3.0, R(), n=10, g=0.75)
rr = R()
for k in range(7):
    sfx("feet", X.boot(rr, hard=0.9), CLIMB_T0 + k * 0.45, 0.0, 0.65)

# Shot 10: 3 pesaing politik disingkirkan (whoosh + thump)
for tp in PURGE_T:
    sfx("whoosh", X.whoosh(0.5, R(), peak=0.14, f_lo=250, f_hi=1800, tail=0.18), tp - 0.05, 0.2, 0.85)
    sfx("impact", X.push_thump(R()), tp, 0.1, 0.9)
    sfx("crowd", X.whoa(R()), tp + 0.04, 0.3, 0.75)
cue(PURGE_T[0], "sfx: 3 political purge kicks")

# Shot 12 & 13: industri & derap parade militer
sfx("ind", env_cut(X.rattle(2.8, R(), density=22, heavy=True), 0.2, 0.4), 40.2, 0.0, 0.5)
for k in range(10):
    sfx("feet", X.column_stomp(R(), intensity=0.85, foot=k % 2, boots=16, boom_gain=0.7)[0], 43.0 + k * 0.24, 0.0, 0.55)

# Shot 15: kerja paksa (palu batu), pengusiran (langkah), pembersihan (kertas & langkah)
for k in range(4):
    sfx("hammer", X.clink(R(), f0=2200 + 300 * k, dur=0.14), GULAG_LABOR + 0.15 + k * 0.24, -0.2 + 0.15 * k, 0.75)
for k in range(5):
    sfx("feet", X.stroll_step(R(), scuff=0.8), GULAG_EXILE + 0.08 + k * 0.17, 0.0, 0.55)
sfx("whoosh", X.whoosh(0.4, R(), peak=0.15, f_lo=600, f_hi=2800, tail=0.12), GULAG_PURGE + 0.1, 0.1, 0.6)

# Shot 16 & 17: tembakan meriam tank PD II & sorak kemenangan
for k, tc in enumerate(CANNON_T):
    sfx("boom", cannon(R()), tc, -0.25 + 0.25 * k, 1.0)
    sfx("crowd", X.whoa(R()), tc + 0.15, 0.35, 0.65)
cheer(VICTORY_T + 0.1, 2.0, R(), n=12, g=0.85)
cue(CANNON_T[0], "sfx: WWII tank cannons x3 -> victory cheer")

# =====================================================================================================================
# MIX
# =====================================================================================================================
def load_voice():
    vp = os.path.join(ROOT, "voice", "voice.wav")
    if not os.path.exists(vp):
        vp = os.path.join(ROOT, "voice.wav")
    v, sr = read_wav(vp)
    v = v.mean(0)
    if sr != SR:
        g = np.gcd(sr, SR)
        v = signal.resample_poly(v, SR // g, sr // g)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return st(out)

def ndimax(p, w):
    from scipy.ndimage import maximum_filter1d
    return maximum_filter1d(p, size=2 * w + 1, mode="nearest")

def limiter(x, ceil_db=-1.2, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    peak = np.max(np.abs(x), axis=0)
    pk = ndimax(peak, ns(look))
    g = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    a = np.exp(-1.0 / (rel * SR))
    gs = np.empty_like(g)
    cur = 1.0
    for i in range(len(g)):
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * a
        gs[i] = cur
    return x * gs

wpath = os.path.join(ROOT, "voice", "words.json")
words = json.load(open(wpath, encoding="utf-8")) if os.path.exists(wpath) else []
def duck_curve(depth=-3.0, pre=0.08, post=0.15):
    g = np.zeros(N)
    for w in words:
        a, b = ns(max(0, w["s"] - pre)), ns(min(DUR, w["e"] + post))
        g[a:b] = 1
    k = ns(0.12)
    g = np.convolve(g, np.ones(k) / k, mode="same")
    return dbg(depth * g)

voice = load_voice()
Lv = integrated(voice)
hall = make_ir(1.4, 5, pre=0.016, hf=1.4)
music = sum(B.tr.values()) if B.tr else np.zeros((2, N))
music = music + 0.22 * convolve_st(music.mean(0), hall)[:, :N]
music = hp(music, 35, 2)
Lm = integrated(music)
if np.isfinite(Lm):
    music *= dbg((Lv - 8.0) - Lm)
music *= duck_curve(-3.0)[None, :]

# Hening musik dramatis di 45.45-46.75 ("Tapi di balik kemajuan itu") dan 57.65-58.65 ("Namun 1953")
gate = np.ones(N)
for t_start, t_end in [(45.55, 46.75), (57.75, 58.60)]:
    a, b = ns(t_start), ns(t_end)
    fade_n = ns(0.15)
    gate[a:b] = 0.0
    if a - fade_n >= 0:
        gate[a - fade_n:a] = np.linspace(1.0, 0.0, fade_n)
    if b + fade_n <= N:
        gate[b:b + fade_n] = np.linspace(0.0, 1.0, fade_n)
music *= gate[None, :]

sfxbus = sum(S.values()) if S else np.zeros((2, N))
sfxbus = hp(sfxbus, 28, 2)
Ls = integrated(sfxbus)
if np.isfinite(Ls):
    sfxbus *= dbg((Lv - 14.0) - Ls)

mix = voice + music + sfxbus
mix = limiter(mix)
fi, fo = ns(0.02), ns(0.8)
mix[:, :fi] *= np.linspace(0, 1, fi)
mix[:, -fo:] *= np.linspace(1, 0, fo)

write_wav(os.path.join(OUT, "mix.wav"), mix)
write_wav(os.path.join(OUT, "stem_voice.wav"), voice)
write_wav(os.path.join(OUT, "stem_music.wav"), music)
write_wav(os.path.join(OUT, "stem_sfx.wav"), sfxbus)
rep = {
    "voice_LUFS": round(Lv, 2),
    "music_LUFS": round(integrated(music), 2),
    "sfx_LUFS": round(integrated(sfxbus), 2),
    "mix_LUFS": round(integrated(mix), 2),
    "mix_dBTP": round(float(true_peak(mix)), 2),
    "seconds": N / SR,
}
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# Joseph Stalin 3D Stickman - sound cues\n\n")
    for t_, w in sorted(cues):
        f.write(f"- {t_:6.2f} s  {w}\n")
    f.write("\n## Loudness\n\n" + json.dumps(rep, indent=1) + "\n")
print(json.dumps(rep))
