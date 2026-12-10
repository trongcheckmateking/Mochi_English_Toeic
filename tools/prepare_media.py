"""Restore the learning MP3s from the versioned media archives into dist/."""
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
def prepare():
    output = ROOT / "dist"
    count = 0
    for archive in sorted((ROOT / "media").glob("*.zip")):
        with ZipFile(archive) as bundle:
            for item in bundle.infolist():
                path = Path(item.filename)
                if len(path.parts) != 2 or path.parts[0] not in {"audio", "audio-exam"} or path.suffix != ".mp3":
                    raise ValueError(f"Unexpected media path: {item.filename}")
                target = output / path
                content = bundle.read(item)
                if not target.exists() or target.read_bytes() != content:
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(content)
                count += 1
    print(f"Ready: {count} English audio tracks")
if __name__ == "__main__":
    prepare()
