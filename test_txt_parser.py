"""Verification script for src/txt_to_jsonl.py (Android, iOS, multi-line, zip, and data_loader compatibility)."""
import json
import tempfile
import zipfile
from pathlib import Path

from src.data_loader import load_input, build_indices
from src.txt_to_jsonl import convert_exports, list_senders, parse_txt_messages


ANDROID_SAMPLE = """12/05/2026, 9:40 pm - Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.
12/05/2026, 9:41 pm - Karan created group "Home Team"
12/05/2026, 9:42 pm - Karan: Hey Arjun, did you book the tickets?
I need to know by tomorrow morning.
12/05/2026, 9:43 pm - Arjun: <Media omitted>
12/05/2026, 9:44 pm - Arjun: Yes, booked them!
"""

IOS_SAMPLE = """[12/05/26, 9:42:10 PM] Rohan: Ran 14k today!
Still on for the half marathon?
[12/05/26, 9:43:05 PM] Arjun: image omitted
[12/05/26, 9:44:15 PM] Arjun: Yes! Doing 4 runs a week.
"""


def run_tests():
    # 1. Test list_senders & parse_txt_messages on Android
    android_msgs = parse_txt_messages(ANDROID_SAMPLE)
    assert len(android_msgs) == 2, f"Expected 2 Android msgs, got {len(android_msgs)}"
    assert "I need to know by tomorrow morning." in android_msgs[0]["body"]
    assert list_senders(ANDROID_SAMPLE) == ["Arjun", "Karan"]

    # 2. Test parse_txt_messages on iOS
    ios_msgs = parse_txt_messages(IOS_SAMPLE)
    assert len(ios_msgs) == 2, f"Expected 2 iOS msgs, got {len(ios_msgs)}"
    assert "Still on for the half marathon?" in ios_msgs[0]["body"]

    # 3. Test convert_exports with .txt and .zip, then load with src/data_loader.py
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        android_txt = tmp_path / "WhatsApp Chat with Karan.txt"
        ios_txt = tmp_path / "WhatsApp Chat with Rohan.txt"
        android_txt.write_text(ANDROID_SAMPLE, encoding="utf-8")
        ios_txt.write_text(IOS_SAMPLE, encoding="utf-8")

        zip_path = tmp_path / "exports.zip"
        with zipfile.ZipFile(zip_path, "w") as zf:
            zf.write(android_txt, arcname="WhatsApp Chat with Karan.txt")
            zf.write(ios_txt, arcname="WhatsApp Chat with Rohan.txt")

        out_dir = tmp_path / "out"
        summary = convert_exports(zip_path, out_dir, user_name="Arjun")
        assert summary["chats"] == 2
        assert summary["messages"] == 4
        assert summary["people"] == 2

        # Verify valid JSONL and compatibility with src/data_loader.py
        chats, messages, seed = load_input(out_dir)
        indices = build_indices(chats, messages)
        assert len(chats) == 2
        assert len(messages) == 4
        assert indices["me_name"] == "Arjun"
        assert set(indices["all_people"]) == {"P01", "P02"}
        assert seed == {"circles": {}, "organisations": [], "goals": []}

        # Verify every line in JSONL files is valid JSON with required keys
        for fname, req_keys in [
            ("chats.jsonl", {"chat_id", "name", "is_group", "participants"}),
            ("messages.jsonl", {"id", "chat_id", "sender_id", "sender_name", "ts", "kind", "body", "quoted_id"}),
        ]:
            lines = (out_dir / fname).read_text(encoding="utf-8").splitlines()
            for line in lines:
                obj = json.loads(line)
                assert req_keys.issubset(obj.keys()), f"Missing keys in {fname}: {obj}"

    print("All txt_to_jsonl tests passed!")


if __name__ == "__main__":
    run_tests()
