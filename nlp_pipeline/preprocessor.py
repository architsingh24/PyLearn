"""Stage 1: Preprocessing, sentence tokenization, and lightweight rule-based coreference resolution."""

from __future__ import annotations

import re
from functools import lru_cache
from typing import Any, Dict, List, Optional

import spacy
from spacy.language import Language

# Common fable characters & animate roles that spaCy's small model may not tag as PERSON
KNOWN_ANIMATE_NOUNS = {
    "hare", "tortoise", "monkey", "crocodile", "farmer", "goose", "crow",
    "fox", "ant", "grasshopper", "lion", "mouse", "shepherd", "boy", "wolf",
    "milkmaid", "rabbit", "pigeon", "hunter", "hunters", "father", "son",
    "sons", "dog", "cat", "cats", "villager", "villagers", "king", "queen",
    "princess", "prince", "knight", "wizard", "dragon", "bear", "deer",
    "turtle", "owl", "eagle", "sparrow", "frog", "snake", "goat", "sheep",
    "lamb", "donkey", "horse", "rooster", "hen", "duck", "swan",
    "merchant", "traveler", "woodcutter", "baker", "tailor", "girl", "man",
    "woman", "child", "children", "hero", "companion", "friend",
    "wife", "husband", "cousin", "stranger", "bee", "spider",
}

SINGULAR_SUBJECT_PRONOUNS = {"he", "she"}
SINGULAR_OBJECT_PRONOUNS = {"him", "her", "himself", "herself"}
SINGULAR_POSSESSIVE_PRONOUNS = {"his", "her", "hers"}
SINGULAR_ANIMATE_PRONOUNS = (
    SINGULAR_SUBJECT_PRONOUNS | SINGULAR_OBJECT_PRONOUNS | SINGULAR_POSSESSIVE_PRONOUNS
)
PLURAL_PRONOUNS = {"they", "them", "their", "theirs", "themselves"}
INANIMATE_PRONOUNS = {"it", "its", "itself"}


@lru_cache(maxsize=1)
def get_nlp() -> Language:
    """Load and cache the spaCy en_core_web_sm pipeline."""
    try:
        return spacy.load("en_core_web_sm")
    except OSError as exc:
        raise RuntimeError(
            "spaCy model 'en_core_web_sm' is not installed. "
            "Run: python -m spacy download en_core_web_sm"
        ) from exc


def clean_text(text: str) -> str:
    """Normalize punctuation, smart quotes, and whitespace without altering story meaning."""
    if not text:
        return ""
    cleaned = text.replace("\u2018", "'").replace("\u2019", "'")
    cleaned = cleaned.replace("\u201c", '"').replace("\u201d", '"')
    cleaned = cleaned.replace("\u2013", "-").replace("\u2014", " - ")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def _is_animate_candidate(chunk) -> bool:
    """Heuristic check for whether a noun chunk refers to an animate character."""
    root = chunk.root
    lemma = root.lemma_.lower()
    text_lower = root.text.lower()
    if any(ent.label_ in {"PERSON", "ORG"} for ent in chunk.ents):
        return True
    if lemma in KNOWN_ANIMATE_NOUNS or text_lower in KNOWN_ANIMATE_NOUNS:
        return True
    if root.pos_ == "PROPN" and root.dep_ in {"nsubj", "nsubjpass", "dobj", "pobj", "appos"}:
        return True
    if root.text[:1].isupper() and chunk.start > 0 and root.dep_ == "nsubj":
        return True
    return False


def _canonical_np(chunk, is_animate: bool) -> str:
    """Build a concise canonical noun phrase suitable for pronoun substitution."""
    # For characters, strip descriptive adjectives (e.g. 'proud Hare' -> 'Hare') while keeping compounds ('Country Mouse')
    tokens = [
        tok.text
        for tok in chunk
        if tok.pos_ not in {"DET", "PRON"}
        and tok.dep_ != "det"
        and not (is_animate and tok.dep_ == "amod")
    ]
    phrase = " ".join(tokens).strip()
    if not phrase:
        phrase = chunk.root.text
    return f"the {phrase}"


def _format_replacement(pronoun: str, antecedent: str) -> str:
    """Preserve possessive or case semantics when substituting an antecedent."""
    lower = pronoun.lower()
    if lower in {"his", "hers", "their", "theirs", "its"} or (lower == "her" and False):
        if antecedent.endswith("s"):
            return f"{antecedent}'"
        return f"{antecedent}'s"
    return antecedent


def resolve_coreferences(cleaned_text: str, nlp: Optional[Language] = None) -> Dict[str, Any]:
    """Perform sentence tokenization and rule-based coreference resolution.

    Tracks subject salience separately from object salience so subject pronouns
    ('he', 'she') bind to the active subject character rather than a passive object.
    """
    nlp = nlp or get_nlp()
    doc = nlp(cleaned_text)

    last_subject_animate: Optional[str] = None
    last_object_animate: Optional[str] = None
    last_animate_singular: Optional[str] = None
    last_animate_plural: Optional[str] = None
    last_inanimate_singular: Optional[str] = None
    last_inanimate_plural: Optional[str] = None

    sentences_out: List[Dict[str, Any]] = []
    coreferences: List[Dict[str, Any]] = []
    resolved_sentences: List[str] = []

    for sent_idx, sent in enumerate(doc.sents):
        chunks_by_end = {chunk.end - 1: chunk for chunk in sent.noun_chunks}
        replacements: Dict[int, str] = {}
        sent_subject_animate: Optional[str] = None

        for tok in sent:
            lower = tok.text.lower()

            if tok.pos_ == "PRON" or lower in (
                SINGULAR_ANIMATE_PRONOUNS | PLURAL_PRONOUNS | INANIMATE_PRONOUNS
            ):
                antecedent: Optional[str] = None
                is_possessive = tok.dep_ == "poss" or lower in {"his", "hers", "their", "theirs", "its"}

                if lower in SINGULAR_SUBJECT_PRONOUNS:
                    antecedent = sent_subject_animate or last_subject_animate or last_animate_singular
                elif lower in SINGULAR_OBJECT_PRONOUNS and not is_possessive:
                    # Object pronouns ('him', 'her') avoid binding to the active subject if another actor exists
                    if last_object_animate and last_object_animate != (sent_subject_animate or last_subject_animate):
                        antecedent = last_object_animate
                    else:
                        antecedent = last_animate_singular or last_subject_animate
                elif lower in SINGULAR_POSSESSIVE_PRONOUNS or (lower == "her" and is_possessive):
                    antecedent = sent_subject_animate or last_subject_animate or last_animate_singular
                elif lower in PLURAL_PRONOUNS:
                    if tok.dep_ == "nsubj" and last_animate_plural:
                        antecedent = last_animate_plural
                    else:
                        antecedent = (
                            last_inanimate_plural
                            or last_animate_plural
                            or last_animate_singular
                        )
                elif lower in INANIMATE_PRONOUNS:
                    antecedent = last_inanimate_singular or last_inanimate_plural

                if antecedent:
                    if is_possessive:
                        replacement_text = f"{antecedent}'" if antecedent.endswith("s") else f"{antecedent}'s"
                    else:
                        replacement_text = antecedent

                    if tok.i == sent.start and replacement_text:
                        replacement_text = replacement_text[0].upper() + replacement_text[1:]

                    replacements[tok.i] = replacement_text
                    coreferences.append({
                        "pronoun": tok.text,
                        "resolved_to": antecedent,
                        "sentence_index": sent_idx,
                        "token_index": tok.i,
                        "start_char": tok.idx,
                        "end_char": tok.idx + len(tok.text),
                    })

            if tok.i in chunks_by_end:
                chunk = chunks_by_end[tok.i]
                if chunk.root.pos_ == "PRON":
                    continue
                is_anim = _is_animate_candidate(chunk)
                canonical = _canonical_np(chunk, is_anim)
                is_plural = chunk.root.tag_ in {"NNS", "NNPS"}

                if is_anim:
                    if is_plural:
                        last_animate_plural = canonical
                    else:
                        if chunk.root.dep_ in {"nsubj", "nsubjpass"}:
                            sent_subject_animate = canonical
                            last_subject_animate = canonical
                        else:
                            last_object_animate = canonical
                        last_animate_singular = canonical
                else:
                    if is_plural:
                        last_inanimate_plural = canonical
                    else:
                        last_inanimate_singular = canonical

        parts: List[str] = []
        for tok in sent:
            piece = replacements.get(tok.i, tok.text)
            parts.append(piece + tok.whitespace_)
        resolved_sent = "".join(parts).strip()

        sentences_out.append({
            "index": sent_idx,
            "text": sent.text.strip(),
            "resolved_text": resolved_sent,
        })
        resolved_sentences.append(resolved_sent)

    return {
        "sentences": sentences_out,
        "resolved_text": " ".join(resolved_sentences).strip(),
        "coreferences": coreferences,
    }


def preprocess_story(text: str, nlp: Optional[Language] = None) -> Dict[str, Any]:
    """Run full preprocessing stage: cleaning, sentence tokenization, and coreference resolution."""
    nlp = nlp or get_nlp()
    cleaned = clean_text(text)
    coref_data = resolve_coreferences(cleaned, nlp=nlp)
    return {
        "raw_text": text,
        "cleaned_text": cleaned,
        "sentence_count": len(coref_data["sentences"]),
        "sentences": coref_data["sentences"],
        "resolved_text": coref_data["resolved_text"],
        "coreferences": coref_data["coreferences"],
    }
