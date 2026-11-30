"""JSON stdin/stdout CLI bridge so the Node.js Express backend can invoke the Python NLP pipeline."""

from __future__ import annotations

import json
import sys
from typing import Any, Dict

from .evaluator import DEFAULT_OUTPUT_PATH, run_evaluation
from .extractor import extract_story_features
from .preprocessor import preprocess_story
from .quiz_generator import generate_story_quiz


def handle_request(payload: Dict[str, Any]) -> Dict[str, Any]:
    action = payload.get("action", "generate")
    text = payload.get("storyText", "")
    title = payload.get("title", "")
    topic = payload.get("topic", "Loops")

    if action == "metrics":
        if DEFAULT_OUTPUT_PATH.exists():
            with open(DEFAULT_OUTPUT_PATH, "r", encoding="utf-8") as fh:
                return json.load(fh)
        return run_evaluation()

    if not text or not text.strip():
        raise ValueError("storyText must be a non-empty string.")

    preprocessed = preprocess_story(text)
    features = extract_story_features(text, preprocessed=preprocessed)

    if action == "analyze":
        return {
            "nlpAnalysis": features,
        }

    scenario = generate_story_quiz(
        features=features,
        topic=topic,
        title=title or None,
        story_text=preprocessed["cleaned_text"],
    )
    scenario["nlpAnalysis"] = features
    return {
        "scenario": scenario,
        "nlpAnalysis": features,
    }


def main() -> None:
    try:
        raw = sys.stdin.read().strip()
        payload = json.loads(raw) if raw else {}
        result = handle_request(payload)
        sys.stdout.write(json.dumps(result))
    except Exception as exc:
        sys.stderr.write(str(exc))
        sys.exit(1)


if __name__ == "__main__":
    main()
