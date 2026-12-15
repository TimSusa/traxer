#!/usr/bin/env python3
"""Generate a real, small demo audio library for Traxer verification."""
import math
import os
import struct
import subprocess
import wave

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fixtures", "demo-library")
GENRES = {
    "Rock": ["Storm Intro", "Electric Dawn"],
    "Rock/Live": ["Live Take 01"],
    "Jazz": ["Blue Hour", "Midnight Trio"],
    "Elektronisch": ["Pulse", "Analog Drift"],
    "House": ["Deep Cut", "Garage Loop"],
    "Techno": ["Berlin Base"],
    "Soul": ["Warm Keys"],
    "Ambient": ["Slow Motion"],
}

def pcm(path: str, freq: int, seconds: float = 1.5) -> None:
    rate = 22050
    with wave.open(path, "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(rate)
        frames = bytearray()
        for i in range(int(rate * seconds)):
            value = int(12000 * math.sin(2 * math.pi * freq * i / rate))
            frames += struct.pack("<h", value)
        handle.writeframes(bytes(frames))

def main() -> None:
    for folder, names in GENRES.items():
        os.makedirs(os.path.join(ROOT, folder), exist_ok=True)
    counter = 0
    for folder, names in GENRES.items():
        for name in names:
            counter += 1
            wav = os.path.join(ROOT, folder, f"{name}.wav")
            pcm(wav, 220 + counter * 37)
            mp3 = os.path.join(ROOT, folder, f"{name} (mix).mp3")
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "64k", mp3],
                check=True,
            )
    print(f"generated {counter * 2} real audio files under {os.path.abspath(ROOT)}")

if __name__ == "__main__":
    main()
