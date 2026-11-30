"""Stage 2: Entity extraction (NER + noun-chunk filtering) and dependency-based triplet/cue extraction."""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple

from spacy.language import Language

from .preprocessor import KNOWN_ANIMATE_NOUNS, get_nlp, preprocess_story

LOOP_MARKERS = {"until", "while", "whenever"}
LOOP_ADVERBS = {"steadily", "repeatedly", "again", "continuously", "daily", "twice", "every", "each"}
CONDITIONAL_MARKERS = {"if", "when", "unless", "although", "though", "once"}
COLLECTION_VERBS = {"gather", "collect", "drop", "add", "list", "carry", "share", "pack", "hold", "pile"}
MUTATION_VERBS = {"kill", "spill", "lose", "snap", "break", "raise", "increase", "fall", "sleep", "escape", "free", "trap", "bite"}
FUNCTION_VERBS = {"lay", "earn", "repay", "return", "demand", "guard", "praise", "sing", "play", "make"}

STOP_NOUNS = {
    "time", "way", "day", "morning", "afternoon", "summer", "winter", "end",
    "kindness", "mercy", "danger", "lead", "intent", "truth", "air", "jump",
    "jumps", "dream", "everything", "nothing", "nobody", "something", "once",
    "side", "bottom", "middle", "top", "front", "back", "thing", "things",
    "piece", "plenty", "lot", "kind", "sort", "part", "warning",
}

LEADING_DETS = {"a", "an", "the", "this", "that", "these", "those", "his", "her", "their", "its", "my", "our", "some", "one", "another", "each", "every"}


def _to_snake_case(name: str) -> str:
    """Convert a natural-language entity name into a valid Python identifier."""
    cleaned = re.sub(r"[^a-zA-Z0-9\s]", " ", name).strip().lower()
    tokens = [tok for tok in cleaned.split() if tok not in LEADING_DETS]
    ident = "_".join(tokens) if tokens else "entity"
    if ident[0].isdigit():
        ident = f"item_{ident}"
    return ident


def _strip_leading_determiners(chunk_tokens, strip_amod: bool = False) -> str:
    """Strip determiners/possessives (and optional adjectives) from a noun phrase."""
    tokens = list(chunk_tokens)
    # Remove leading possessive phrase (e.g., "the Fox 's glossy feathers" -> "glossy feathers")
    for idx, tok in enumerate(tokens):
        if tok.dep_ == "case" and tok.text in {"'s", "'"}:
            tokens = tokens[idx + 1 :]
            break
    while tokens and (
        tokens[0].pos_ in {"DET", "PRON"}
        or tokens[0].text.lower() in LEADING_DETS
        or (strip_amod and tokens[0].dep_ == "amod")
    ):
        tokens.pop(0)
    return " ".join(t.text for t in tokens).strip()


def _clean_phrase_str(phrase: str) -> str:
    words = phrase.strip().split()
    while words and words[0].lower() in LEADING_DETS:
        words.pop(0)
    return " ".join(words).strip()


def _is_character_chunk(chunk, ent_labels: Dict[int, str]) -> Tuple[bool, str, Optional[str]]:
    """Determine if a noun chunk is a Character (animate actor) or Object/Location."""
    root = chunk.root
    root_lemma = root.lemma_.lower()
    root_text = root.text.lower()

    # 1. Explicit spaCy NER check
    for tok in chunk:
        if tok.i in ent_labels and ent_labels[tok.i] in {"PERSON", "NORP", "ORG"}:
            return True, "spaCy NER", ent_labels[tok.i]

    # 2. Known fable animate nouns (animals & folk roles)
    if root_lemma in KNOWN_ANIMATE_NOUNS or root_text in KNOWN_ANIMATE_NOUNS:
        return True, "Noun-Chunk Filter", "ANIMAL/ACTOR"

    # 3. Capitalized proper noun acting as syntactic subject or direct object of social verb
    if root.pos_ == "PROPN" and root.dep_ in {"nsubj", "nsubjpass", "dobj", "pobj", "appos", "conj"}:
        return True, "Noun-Chunk Filter", "PROPN_ACTOR"

    if root.text[:1].isupper() and chunk.start > 0 and root.dep_ in {"nsubj", "dobj"}:
        return True, "Noun-Chunk Filter", "CAP_ACTOR"

    return False, "Noun-Chunk Filter", None


def extract_entities(cleaned_text: str, nlp: Optional[Language] = None) -> Dict[str, Any]:
    """Extract characters and key objects using spaCy NER + noun-chunk filtering."""
    nlp = nlp or get_nlp()
    doc = nlp(cleaned_text)

    ent_labels: Dict[int, str] = {}
    for ent in doc.ents:
        for tok in ent:
            ent_labels[tok.i] = ent.label_

    characters: List[Dict[str, Any]] = []
    objects: List[Dict[str, Any]] = []
    spans: List[Dict[str, Any]] = []

    seen_char_keys = set()
    seen_obj_keys = set()
    seen_span_ranges = set()

    # Pass 1: Noun chunks (filtered & enriched with NER labels)
    for chunk in doc.noun_chunks:
        if chunk.root.pos_ == "PRON":
            continue

        is_char, source, ner_label = _is_character_chunk(chunk, ent_labels)
        label_text = _strip_leading_determiners(chunk, strip_amod=is_char)
        if not label_text:
            continue

        # Trim trailing/leading punctuation
        label_text = label_text.strip(".,!?;:\"'() ")
        if not label_text:
            continue

        root_lower = chunk.root.text.lower()
        if root_lower in STOP_NOUNS and not any(t.i in ent_labels for t in chunk):
            continue

        snake = _to_snake_case(label_text)

        # Compute exact span in cleaned_text excluding leading determiners (and amod for characters)
        first_non_det = None
        for tok in chunk:
            if (
                tok.pos_ not in {"DET", "PRON"}
                and tok.text.lower() not in LEADING_DETS
                and not (is_char and tok.dep_ == "amod")
            ):
                first_non_det = tok
                break
        span_start = first_non_det.idx if first_non_det is not None else chunk.start_char
        span_end = chunk.end_char
        if (span_start, span_end) not in seen_span_ranges and span_end > span_start:
            seen_span_ranges.add((span_start, span_end))
            spans.append({
                "text": cleaned_text[span_start:span_end],
                "canonical": label_text,
                "entity_type": "Character" if is_char else "Object",
                "source": source,
                "ner_label": ner_label or ("NP_OBJECT"),
                "python_var": f"{snake}_state" if is_char else f"{snake}_items" if chunk.root.tag_ in {"NNS", "NNPS"} else snake,
                "python_construct": "Python Variable" if is_char else ("List / Collection" if chunk.root.tag_ in {"NNS", "NNPS"} else "Data Structure / State"),
                "start_char": span_start,
                "end_char": span_end,
            })

        key = _to_snake_case(chunk.root.lemma_ if not is_char and chunk.root.tag_ not in {"NNS", "NNPS"} else label_text)
        if is_char:
            canon_key = chunk.root.lemma_.lower() if len(label_text.split()) == 1 else label_text.lower()
            if canon_key not in seen_char_keys:
                seen_char_keys.add(canon_key)
                characters.append({
                    "name": label_text,
                    "entity_type": "Character",
                    "source": source,
                    "ner_label": ner_label or "CHARACTER",
                    "python_var": f"{_to_snake_case(label_text)}_state",
                    "python_mapping": "Python Variable",
                })
        else:
            obj_key = label_text.lower()
            if obj_key not in seen_obj_keys:
                seen_obj_keys.add(obj_key)
                is_plural = chunk.root.tag_ in {"NNS", "NNPS"}
                objects.append({
                    "name": label_text,
                    "entity_type": "Object",
                    "source": source,
                    "ner_label": ent_labels.get(chunk.root.i, "NOUN_CHUNK"),
                    "is_plural": is_plural,
                    "python_var": f"{snake}_list" if is_plural else snake,
                    "python_mapping": "List / Collection" if is_plural else "Data Structure",
                })

    # Pass 2: Catch any spaCy NER entities missed by noun_chunks (e.g. GPE/LOC/PERSON)
    for ent in doc.ents:
        if ent.label_ in {"DATE", "TIME", "CARDINAL", "ORDINAL"}:
            continue
        ent_text = _clean_phrase_str(ent.text)
        if not ent_text:
            continue
        is_char = ent.label_ in {"PERSON", "ORG"} or ent_text.lower() in KNOWN_ANIMATE_NOUNS
        if is_char and ent_text.lower() not in seen_char_keys:
            seen_char_keys.add(ent_text.lower())
            characters.append({
                "name": ent_text,
                "entity_type": "Character",
                "source": "spaCy NER",
                "ner_label": ent.label_,
                "python_var": f"{_to_snake_case(ent_text)}_state",
                "python_mapping": "Python Variable",
            })

    spans.sort(key=lambda s: s["start_char"])
    return {
        "characters": characters,
        "objects": objects,
        "entity_spans": spans,
    }


def _extract_np_for_token(tok, doc) -> str:
    """Resolve a syntactic head token to its clean noun phrase."""
    for chunk in doc.noun_chunks:
        if chunk.root.i == tok.i:
            is_char, _, _ = _is_character_chunk(chunk, {})
            cleaned = _strip_leading_determiners(chunk, strip_amod=is_char)
            if cleaned:
                return cleaned
    # Fallback: include compound modifiers
    compounds = [child.text for child in tok.lefts if child.dep_ in {"compound"}]
    compounds.append(tok.text)
    return _clean_phrase_str(" ".join(compounds))


def _classify_triplet_construct(
    verb_lemma: str,
    dep_context: str,
    cue_markers: List[str],
    obj_text: str,
    sent_text: str,
) -> Tuple[str, str]:
    """Map an extracted SVO triplet + syntactic cues to a Python construct."""
    sent_lower = sent_text.lower()
    if any(m in LOOP_MARKERS for m in cue_markers) or any(w in sent_lower for w in LOOP_ADVERBS):
        return "loop_cue", "for / while loop"
    if any(m in CONDITIONAL_MARKERS for m in cue_markers) or dep_context == "advcl":
        return "conditional_cue", "if / elif / else branch"
    if verb_lemma in COLLECTION_VERBS or obj_text.endswith("s"):
        return "collection_cue", "list.append() / dict"
    if verb_lemma in FUNCTION_VERBS:
        return "function_cue", "def function() -> return"
    if verb_lemma in MUTATION_VERBS:
        return "state_mutation", "variable state mutation"
    return "state_action", "variable & sequential step"


def extract_triplets_and_cues(resolved_text: str, nlp: Optional[Language] = None) -> Dict[str, Any]:
    """Extract Subject -> Verb -> Object triplets and conditional/loop cues via dependency parsing."""
    nlp = nlp or get_nlp()
    doc = nlp(resolved_text)

    triplets: List[Dict[str, Any]] = []
    cues: List[Dict[str, Any]] = []
    seen_triplets = set()

    for sent_idx, sent in enumerate(doc.sents):
        # Gather sentence-level adverbial clause markers (if, when, until, while, whenever)
        sent_markers = [
            tok.text.lower()
            for tok in sent
            if tok.dep_ == "mark" or tok.text.lower() in (LOOP_MARKERS | CONDITIONAL_MARKERS)
        ]

        # Record explicit advcl / loop / conditional cues
        for tok in sent:
            if tok.dep_ == "advcl":
                markers = [
                    c.text.lower()
                    for c in tok.children
                    if c.dep_ in {"mark", "advmod"}
                ]
                marker_label = markers[0] if markers else "advcl"
                if marker_label in LOOP_MARKERS or any(w in sent.text.lower() for w in LOOP_ADVERBS):
                    cue_kind = "Loop Cue"
                    py_construct = "while / for loop"
                else:
                    cue_kind = "Conditional Cue"
                    py_construct = "if / elif / else"
                cues.append({
                    "sentence_index": sent_idx,
                    "cue_type": cue_kind,
                    "marker": marker_label,
                    "dep_tag": "advcl",
                    "clause": tok.subtree.__iter__ and " ".join(t.text for t in tok.subtree),
                    "python_construct": py_construct,
                })

        # Extract SVO triplets from ROOT verbs and clausal verbs (advcl, ccomp, xcomp, conj)
        for tok in sent:
            if tok.pos_ != "VERB":
                continue
            if tok.dep_ not in {"ROOT", "conj", "advcl", "ccomp", "relcl", "xcomp"}:
                continue

            # Find subject (direct nsubj or inherited from head verb for conj/xcomp)
            subjects = [c for c in tok.children if c.dep_ in {"nsubj", "nsubjpass"}]
            if not subjects and tok.dep_ in {"conj", "xcomp"} and tok.head.pos_ == "VERB":
                subjects = [c for c in tok.head.children if c.dep_ in {"nsubj", "nsubjpass"}]
            if not subjects:
                continue

            # Find direct object (dobj) or prepositional object (prep -> pobj) or attr
            objects = [c for c in tok.children if c.dep_ in {"dobj", "attr", "oprd"}]
            prep_objects: List[Tuple[str, Any]] = []
            if not objects:
                for child in tok.children:
                    if child.dep_ == "prep":
                        pobjs = [gc for gc in child.children if gc.dep_ == "pobj"]
                        for pobj in pobjs:
                            prep_objects.append((child.text, pobj))

            subj_text = _extract_np_for_token(subjects[0], doc)
            verb_lemma = tok.lemma_.lower()

            # Check local advcl / mark context
            local_markers = [
                c.text.lower()
                for c in tok.children
                if c.dep_ in {"mark", "advmod"}
            ]
            combined_markers = list(dict.fromkeys(local_markers + sent_markers))

            if objects:
                for obj_tok in objects:
                    obj_text = _extract_np_for_token(obj_tok, doc)
                    sig = (subj_text.lower(), verb_lemma, obj_text.lower())
                    if sig in seen_triplets or not subj_text or not obj_text:
                        continue
                    seen_triplets.add(sig)
                    cue_type, py_construct = _classify_triplet_construct(
                        verb_lemma, tok.dep_, combined_markers, obj_text, sent.text
                    )
                    dep_label = f"nsubj -> {tok.dep_} -> dobj"
                    if tok.dep_ == "advcl" or local_markers:
                        dep_label = f"advcl ({','.join(local_markers) or tok.dep_}): nsubj -> dobj"
                    triplets.append({
                        "subject": subj_text,
                        "verb": verb_lemma,
                        "verb_surface": tok.text,
                        "object": obj_text,
                        "sentence_index": sent_idx,
                        "sentence": sent.text.strip(),
                        "dep_pattern": dep_label,
                        "cue_type": cue_type,
                        "python_construct": py_construct,
                    })
            elif prep_objects:
                prep_word, pobj_tok = prep_objects[0]
                obj_text = _extract_np_for_token(pobj_tok, doc)
                sig = (subj_text.lower(), verb_lemma, obj_text.lower())
                if sig not in seen_triplets and subj_text and obj_text:
                    seen_triplets.add(sig)
                    cue_type, py_construct = _classify_triplet_construct(
                        verb_lemma, tok.dep_, combined_markers, obj_text, sent.text
                    )
                    triplets.append({
                        "subject": subj_text,
                        "verb": verb_lemma,
                        "verb_surface": tok.text,
                        "object": obj_text,
                        "prep": prep_word,
                        "sentence_index": sent_idx,
                        "sentence": sent.text.strip(),
                        "dep_pattern": f"nsubj -> {tok.dep_} -> prep({prep_word}) -> pobj",
                        "cue_type": cue_type,
                        "python_construct": py_construct,
                    })

    return {
        "triplets": triplets,
        "cues": cues,
    }


def extract_story_features(
    text: str,
    preprocessed: Optional[Dict[str, Any]] = None,
    nlp: Optional[Language] = None,
) -> Dict[str, Any]:
    """Run full Stage 2 extraction combining preprocessing, NER + noun-chunks, and dependency parsing."""
    nlp = nlp or get_nlp()
    prep = preprocessed or preprocess_story(text, nlp=nlp)
    entities = extract_entities(prep["cleaned_text"], nlp=nlp)
    syntax = extract_triplets_and_cues(prep["resolved_text"], nlp=nlp)

    return {
        "preprocessed": prep,
        "characters": entities["characters"],
        "objects": entities["objects"],
        "entity_spans": entities["entity_spans"],
        "triplets": syntax["triplets"],
        "cues": syntax["cues"],
    }
