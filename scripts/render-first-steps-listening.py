"""Render both accents from the private chapter scripts with local Piper voices."""
import argparse
from concurrent.futures import ProcessPoolExecutor
import io
import json
from pathlib import Path
import re
import subprocess
import wave

SPEAKER = re.compile(r"^([\w][\w ’'-]{0,24}):\s+(.+)$")
LETTER_RUN = re.compile(r"\b[A-ZÍ](?:[–-][A-ZÍ]){2,}\b")
MALE_NAMES = {"Diego", "Ravi", "Mateo", "Ken", "Samir", "Server", "Assistant", "Pharmacist"}
SAMPLE_RATE = 22050
PAUSE = b"\x00\x00" * round(SAMPLE_RATE * .26)


def speech_text(text, accent):
    def letters(match):
        values = re.split("[–-]", match.group())
        return ", ".join("zed" if letter == "Z" and accent == "gb" else
                         "zee" if letter == "Z" else "I" if letter == "Í" else letter
                         for letter in values)

    text = LETTER_RUN.sub(letters, text)
    return text.replace("SB ", "Speak Boldly ")


def render_group(job):
    accent, tracks, models, speaker_id, output, resume = job
    import onnxruntime
    from piper_tts import PiperVoice
    from piper_tts.config import SynthesisConfig

    factory = onnxruntime.InferenceSession

    def single_threaded(*args, **kwargs):
        options = onnxruntime.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        kwargs["sess_options"] = options
        return factory(*args, **kwargs)

    onnxruntime.InferenceSession = single_threaded
    voices = [PiperVoice.load(model) for model in models]
    configs = [SynthesisConfig(length_scale=1.06, volume=.88),
               SynthesisConfig(speaker_id=speaker_id, length_scale=1.06, volume=.88)]
    for track in tracks:
        destination = output / f"{track['id']}-{accent}.mp3"
        if resume and destination.is_file() and destination.stat().st_size>=1000:
            continue
        waveform = io.BytesIO()
        with wave.open(waveform, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(SAMPLE_RATE)
            wav.writeframes(PAUSE)
            for line in track["script"]:
                spoken = SPEAKER.match(line)
                name, text = spoken.groups() if spoken else ("", line)
                slot = 1 if name in MALE_NAMES else 0
                for chunk in voices[slot].synthesize(speech_text(text, accent), syn_config=configs[slot]):
                    wav.writeframes(chunk.audio_int16_bytes)
                wav.writeframes(PAUSE)
        temporary = destination.with_suffix(".part.mp3")
        subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "wav", "-i", "pipe:0",
             "-codec:a", "libmp3lame", "-q:a", "5", str(temporary)],
            input=waveform.getvalue(), check=True,
        )
        temporary.replace(destination)
    return len(tracks)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manuscript", type=Path)
    parser.add_argument("output", type=Path)
    for accent in ("gb", "us"):
        parser.add_argument("--" + accent, required=True, nargs=2, metavar=("FIRST_VOICE", "SECOND_VOICE"))
    parser.add_argument("--gb-second-speaker", type=int)
    parser.add_argument("--us-second-speaker", type=int)
    parser.add_argument("--resume", action="store_true")
    args = parser.parse_args()
    edition = json.loads(args.manuscript.read_text())
    tracks = [track for unit in edition["chapters"] for track in unit["tracks"]]
    ids = [track["id"] for track in tracks]
    if not tracks or len(ids) != len(set(ids)) or any(not track.get("script") for track in tracks):
        raise ValueError("Each track requires a unique ID and a script.")
    args.output.mkdir(parents=True, exist_ok=True)
    jobs = [(accent, tracks[part::2], getattr(args, accent), getattr(args, accent+'_second_speaker'), args.output, args.resume)
            for accent in ("gb", "us") for part in range(2)]
    with ProcessPoolExecutor(max_workers=4) as pool:
        print(f"Verified {sum(pool.map(render_group, jobs))} accent tracks.")


if __name__ == "__main__":
    main()
