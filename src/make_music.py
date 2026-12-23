"""Composes the two background loops from the notes below. No samples or recordings are used.

Run from the repository root (needs numpy and ffmpeg):  python3 src/make_music.py
Writes assets/bgm-reef.mp3 and assets/bgm-search.mp3.
"""
import re
import subprocess
import sys

import numpy as np

RATE = 44100


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


class Track:
    def __init__(self, bpm, bars, seed):
        self.beat = 60 / bpm
        self.bar = 4 * self.beat
        self.size = int(RATE * self.bar * bars)
        self.dry = np.zeros((self.size, 2))
        self.wet = np.zeros((self.size, 2))
        self.rng = np.random.default_rng(seed)

    def add(self, sound, bar, beat, gain, pan=0.0, echo=0.3):
        """Mix a sound in. Tails that pass the end wrap to the start, so the loop keeps its reverb."""
        at = (int((bar * 4 + beat) * self.beat * RATE) + np.arange(len(sound))) % self.size
        angle = (pan + 1) * np.pi / 4
        stereo = sound[:, None] * gain * np.array([np.cos(angle), np.sin(angle)])
        self.dry[at] += stereo
        self.wet[at] += stereo * echo


def clock(seconds):
    return np.arange(int(RATE * seconds)) / RATE


def kalimba(note, seconds=2.6):
    t, f = clock(seconds), hz(note)
    tone = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.4)
    tone += 0.22 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 5)
    tone += 0.12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 22)
    return tone * np.minimum(1, t * 350) * np.clip((seconds - t) * 8, 0, 1)


def glass(note, seconds=3.4):
    t, f = clock(seconds), hz(note)
    wobble = 1 + 0.12 * np.sin(2 * np.pi * 4.2 * t)
    tone = np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
    return tone * wobble * np.minimum(1, t * 28) * np.exp(-t * 1.5) * np.clip((seconds - t) * 4, 0, 1)


def pluck(note, seconds=0.55):
    """Short, woody string: a few harmonics that fade faster the higher they are."""
    t, f = clock(seconds), hz(note)
    tone = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.3 * np.exp(-t * (6 + 4 * k)) for k in range(1, 7))
    return tone * np.minimum(1, t * 500) * np.clip((seconds - t) * 20, 0, 1)


def pad(notes, seconds, bright=0.25):
    t = clock(seconds)
    tone = np.zeros(len(t))
    for i, note in enumerate(notes):
        for detune in (-0.0021, 0.0021):
            f = hz(note) * (1 + detune)
            tone += np.sin(2 * np.pi * f * t + i) + bright * np.sin(4 * np.pi * f * t + i * 2) / 2
    swell = np.clip(t / 1.3, 0, 1) * np.clip((seconds - t) / 1.6, 0, 1)
    return tone / len(notes) * np.sin(swell * np.pi / 2)


def bass(note, seconds):
    t, f = clock(seconds), hz(note)
    tone = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3)
    return tone * np.minimum(1, t * 70) * np.exp(-t * 0.9) * np.clip((seconds - t) * 12, 0, 1)


def thump():
    t = clock(0.3)
    return np.sin(2 * np.pi * (48 * t + 3.2 * (1 - np.exp(-t * 34)))) * np.exp(-t * 13) * np.minimum(1, t * 600)


def shaker(rng):
    t = clock(0.07)
    return np.diff(rng.standard_normal(len(t)), prepend=0) * np.exp(-t * 70) * np.minimum(1, t * 250)


def block(note):
    t = clock(0.09)
    return np.sin(2 * np.pi * hz(note) * t) * np.exp(-t * 55)


def wave_wash(rng, seconds):
    """A slow swell of soft low noise, like water moving past."""
    count = int(RATE * seconds)
    spectrum = np.fft.rfft(rng.standard_normal(count))
    f = np.fft.rfftfreq(count, 1 / RATE)
    noise = np.fft.irfft(spectrum * np.exp(-((f - 420) / 330) ** 2), count)
    return noise / np.abs(noise).max() * np.sin(np.pi * np.arange(count) / count) ** 2


def reef():
    """Slow and open, in E flat. A rising three-note call, then space for the water sounds."""
    song = Track(bpm=76, bars=48, seed=11)
    verse = [(51, 58, 63, 65), (51, 58, 62, 67), (48, 55, 58, 63), (48, 55, 58, 63),
             (44, 55, 60, 63), (44, 58, 60, 65), (46, 56, 60, 63), (43, 53, 58, 62)]
    bridge = [(41, 56, 60, 63), (41, 55, 60, 63), (46, 56, 60, 63), (46, 56, 60, 65),
              (44, 55, 60, 63), (43, 55, 58, 62), (41, 56, 60, 63), (46, 53, 58, 63)]
    call = [[(1, 70), (1.5, 75), (2, 77), (3.5, 79)], [(1.5, 74), (2.5, 70)],
            [(1, 72), (1.5, 75), (2, 79), (3.5, 77)], [(1.5, 74)],
            [(1, 72), (1.5, 75), (2, 79), (3.5, 82)], [(1.5, 77), (2.5, 75)],
            [(0.5, 77), (2, 75), (3, 72)], [(0.5, 74), (2, 70)]]
    reply = [[(1, 70), (1.5, 75), (2, 77), (3.5, 82)], [(1.5, 79), (3, 77)],
             [(1, 75), (1.5, 79), (2, 77), (3.5, 74)], [(1.5, 75), (3, 70)],
             [(0.5, 72), (1, 75), (2.5, 79)], [(1, 77), (2.5, 72)],
             [(0.5, 75), (1.5, 77), (2.5, 80)], [(0.5, 77), (2, 74)]]
    high = [[(0.5, 80), (1.5, 79), (3, 75)], [(1, 72), (2.5, 75)], [(0.5, 77), (2, 82)], [(1, 80), (2.5, 77)],
            [(0, 84), (1.5, 82), (3, 79)], [(1, 77), (2.5, 74)], [(0, 72), (1, 75), (2, 77), (3, 80)], [(1, 77)]]
    plan = [(verse, None), (verse, call), (verse, reply), (bridge, high), (verse, call), (verse, reply)]
    for part, (chords, tune) in enumerate(plan):
        for i, chord in enumerate(chords):
            bar = part * 8 + i
            song.add(pad(chord[1:], song.bar + 1.6), bar, 0, 0.13, echo=0.5)
            if part or i >= 4:
                song.add(bass(chord[0] - 12, song.beat * 2.4), bar, 0, 0.3, echo=0.05)
                song.add(bass(chord[0] - 5 if i % 2 else chord[0], song.beat * 1.3), bar, 2.5, 0.13, echo=0.05)
            for n, (beat, note) in enumerate(tune[i] if tune else []):
                song.add(kalimba(note), bar, beat, 0.27, pan=-0.2 + 0.12 * n, echo=0.5)
                if part in (2, 4, 5) and n == 0:
                    song.add(glass(note + 12), bar, beat + 0.75, 0.05, pan=0.55, echo=0.9)
            if part in (3, 5) or not tune:
                for beat, tone in ((0, 1), (1.5, 3), (3, 2)):
                    song.add(glass(chord[tone] + 12), bar, beat, 0.05, pan=(-0.5, 0.5)[int(beat) % 2], echo=0.8)
            if part in (3, 4, 5):
                for beat in (1, 3):
                    song.add(shaker(song.rng), bar, beat, 0.018, pan=0.35, echo=0.4)
        for start in (0, 4):
            song.add(wave_wash(song.rng, song.bar * 3), part * 8 + start, 0, 0.07, pan=0.4 - start * 0.2, echo=0.2)
    return song


def search():
    """Light and curious, in A Dorian. Plucked strings in a 3+3+2 step with a marimba-like lead."""
    song = Track(bpm=108, bars=64, seed=23)
    verse = [(45, 60, 64, 69), (45, 60, 64, 67), (50, 60, 66, 69), (50, 57, 62, 66),
             (48, 60, 64, 67), (48, 60, 62, 67), (52, 59, 62, 67), (52, 59, 64, 67)]
    lift = [(53, 60, 64, 69), (53, 57, 60, 69), (55, 59, 62, 69), (55, 59, 62, 67),
            (45, 60, 64, 67), (45, 57, 64, 72), (52, 59, 62, 67), (52, 59, 64, 67)]
    lead = [[(0, 76), (0.75, 74), (1.5, 72), (2.5, 69)], [(1, 71), (1.5, 72), (2.5, 74)],
            [(0, 78), (0.75, 76), (1.5, 74), (2.5, 69)], [(1, 74), (1.5, 76), (2.5, 78)],
            [(0, 79), (0.75, 76), (1.5, 74), (2.5, 72)], [(1, 71), (1.5, 72), (2.5, 76)],
            [(0, 74), (0.75, 71), (2, 67)], [(1, 71), (2, 74)]]
    answer = [[(0.5, 69), (1.25, 72), (2, 76)], [(0.5, 74), (2, 71)], [(0.5, 69), (1.25, 74), (2, 78)], [(0.5, 76), (2, 74)],
              [(0.5, 72), (1.25, 76), (2, 79)], [(0.5, 83), (2, 79)], [(0, 78), (1, 76), (2.5, 74)], [(0.5, 71)]]
    rise = [[(0, 81), (2.5, 79)], [(1, 76), (2.5, 77)], [(0, 79), (2.5, 78)], [(1, 74), (2.5, 76)],
            [(0, 76), (1.5, 79), (3, 81)], [(1.5, 84), (3, 81)], [(0, 79), (1.5, 78), (3, 74)], [(1, 76)]]
    plan = [(verse, None), (verse, lead), (verse, answer), (lift, rise), (verse, None), (verse, lead), (lift, rise), (verse, answer)]
    for part, (chords, tune) in enumerate(plan):
        full = part not in (0, 4)
        for i, chord in enumerate(chords):
            bar = part * 8 + i
            song.add(pad(chord[1:], song.bar + 1.2, bright=0.4), bar, 0, 0.075, echo=0.5)
            for beat, length in ((0, 1.3), (1.5, 0.9), (3, 0.8)):
                song.add(bass(chord[0] - 12 if chord[0] > 47 else chord[0], song.beat * length), bar, beat, 0.26 if beat == 0 else 0.17, echo=0.04)
            for step, tone in enumerate((1, 3, 2, 1, 3, 2, 3, 2)):
                accent = 1.0 if step in (0, 3, 6) else 0.5
                song.add(pluck(chord[tone] + (12 if step == 6 else 0)), bar, step / 2, 0.15 * accent, pan=(-1) ** step * 0.4, echo=0.3)
            for n, (beat, note) in enumerate(tune[i] if tune else []):
                song.add(kalimba(note, 1.4), bar, beat, 0.25, pan=0.1, echo=0.4)
                if part in (6, 7):
                    song.add(glass(note + 12, 1.6), bar, beat, 0.035, pan=-0.4, echo=0.8)
            if full:
                song.add(thump(), bar, 0, 0.42, echo=0.02)
                song.add(thump(), bar, 2.5, 0.26, echo=0.02)
                for step in range(8):
                    song.add(shaker(song.rng), bar, step / 2 + (0.04 if step % 2 else 0), 0.03 if step % 2 else 0.016, pan=0.3)
            song.add(block(84 if i % 2 else 79), bar, 3.5, 0.06, pan=-0.6, echo=0.7)
    return song


def finish(song, name, title, loudness):
    """Reverb, a short breath at the loop point, then an MP3 at the wanted loudness."""
    t = clock(2.8)
    room = song.rng.standard_normal((len(t), 2)) * np.exp(-t * 2.3)[:, None]
    f = np.fft.rfftfreq(song.size, 1 / RATE)
    soften = 1 / (1 + (f / 3200) ** 2) * (f / (f + 160))
    room = np.fft.rfft(room, song.size, axis=0) * soften[:, None]
    room /= np.sqrt((np.fft.irfft(room, song.size, axis=0) ** 2).sum(axis=0))
    mix = song.dry + np.fft.irfft(np.fft.rfft(song.wet, axis=0) * room, song.size, axis=0)
    t = np.arange(song.size) / RATE
    mix *= np.sin(np.clip(np.minimum(t / 0.8, (t[-1] - t) / 1.8), 0, 1) * np.pi / 2)[:, None]
    mix = np.tanh(mix / np.percentile(np.abs(mix), 99.9) * 0.9)
    raw = (mix * 0.9 * 32767).astype('<i2').tobytes()
    source = ['ffmpeg', '-hide_banner', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '2', '-i', '-']
    report = subprocess.run(source + ['-af', 'ebur128', '-f', 'null', '-'], input=raw, capture_output=True, check=True).stderr.decode()
    measured = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', report)[-1])
    subprocess.run(source + ['-af', f'volume={loudness - measured:.2f}dB,alimiter=limit=0.8:level=false', '-c:a', 'libmp3lame', '-b:a', '160k',
                             '-metadata', f'title={title}', '-metadata', 'comment=Original music for Octopi AI, made by src/make_music.py',
                             f'assets/{name}.mp3'], input=raw, capture_output=True, check=True)
    print(name, f'{song.size / RATE:.1f} s')


if __name__ == '__main__':
    wanted = sys.argv[1:] or ['reef', 'search']
    if 'reef' in wanted:
        finish(reef(), 'bgm-reef', 'Slow Water', -14.5)
    if 'search' in wanted:
        finish(search(), 'bgm-search', 'Following a Lead', -14.5)
