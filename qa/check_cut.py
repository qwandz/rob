"""Check the two-location fixture described in RELEASE.md, using local files."""
import io
import json
import subprocess
import sys
import wave
import zipfile

import numpy as np
from scipy.signal import correlate


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def check(video, archive):
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_format",
        "-of", "json", video
    ]))
    stream = next(s for s in probe["streams"] if s["codec_type"] == "video")
    require((stream["width"], stream["height"]) in [(720, 1280), (1080, 1920)],
            "Unexpected portrait dimensions")
    require(abs(float(probe["format"]["duration"]) - 8) < .15, "Wrong duration")
    raw = subprocess.check_output([
        "ffmpeg", "-loglevel", "error", "-i", video, "-vn",
        "-ac", "1", "-ar", "48000", "-f", "f32le", "-"
    ])
    mix = np.frombuffer(raw, "<f4")
    require(abs(len(mix) - 384000) < 7200, "Audio duration mismatch")
    with zipfile.ZipFile(archive) as z:
        require(z.testzip() is None, "Damaged archive")
        sheet = z.read("shot-list.txt").decode()
        require(0 <= sheet.find("School") < sheet.find("Forest"), "Wrong sets")
        subs = z.read("captions.srt").decode()
        require(0 <= subs.find("Did you keep it?") < subs.find("Every single day."),
                "Missing or reordered dialogue")
        for name in ("Left", "Right", "Music"):
            with wave.open(io.BytesIO(z.read(name + ".wav"))) as wav:
                require(wav.getframerate() == 48000 and wav.getsampwidth() == 2,
                        "Unexpected WAV format")
                samples = np.frombuffer(wav.readframes(wav.getnframes()), "<i2")
                track = samples.reshape(-1, wav.getnchannels()).mean(axis=1) / 32768
            require(abs(len(track) - 384000) < 100, name + " duration mismatch")
            require(np.max(abs(track)) > .01, name + " silent")
            signal = correlate(mix, track, mode="full")
            lag = (signal.argmax() - len(track) + 1) / 48
            strength = signal.max() / (np.linalg.norm(mix) * np.linalg.norm(track))
            print(f"{name} correlation {strength:.3f}, offset {lag:.2f} ms")
            require(strength > .1 and abs(lag) < 34, name + " missing or out of sync")


if __name__ == "__main__":
    require(len(sys.argv) == 3, "Usage: check_cut.py VIDEO EDITING_ZIP")
    check(*sys.argv[1:])
