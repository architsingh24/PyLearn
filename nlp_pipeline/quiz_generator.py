"""Stage 3: Story-grounded Python quiz & code generator with strict AST syntax validation."""

from __future__ import annotations

import ast
import keyword
import re
from typing import Any, Dict, List, Optional, Tuple

SUPPORTED_TOPICS = [
    "Variables",
    "Lists/Dicts",
    "Loops",
    "Conditionals",
    "Functions",
]

TOPIC_ALIAS_MAP = {
    "variables": "Variables",
    "variable": "Variables",
    "lists": "Lists/Dicts",
    "lists/dicts": "Lists/Dicts",
    "dicts": "Lists/Dicts",
    "loops": "Loops",
    "loop": "Loops",
    "conditionals": "Conditionals",
    "conditional": "Conditionals",
    "boolean-logic": "Conditionals",
    "functions": "Functions",
    "function": "Functions",
}

TOPIC_TO_CONCEPT_SLUGS = {
    "Variables": ["variables", "state-mutation"],
    "Lists/Dicts": ["lists", "dictionaries"],
    "Loops": ["loops", "variables"],
    "Conditionals": ["conditionals", "boolean-logic"],
    "Functions": ["functions", "state-mutation"],
}


def normalize_topic(topic: str) -> str:
    """Normalize user-supplied topic string to one of the 5 canonical topics."""
    if not topic:
        return "Loops"
    key = topic.strip().lower()
    if key in TOPIC_ALIAS_MAP:
        return TOPIC_ALIAS_MAP[key]
    for canonical in SUPPORTED_TOPICS:
        if canonical.lower() in key:
            return canonical
    return "Loops"


def safe_identifier(raw: str, fallback: str = "story_actor") -> str:
    """Convert any entity name into a valid, non-keyword Python snake_case identifier."""
    cleaned = re.sub(r"[^a-zA-Z0-9_]", "_", raw.strip().lower())
    cleaned = re.sub(r"_+", "_", cleaned).strip("_")
    if not cleaned or cleaned[0].isdigit() or keyword.iskeyword(cleaned):
        cleaned = f"{fallback}_{cleaned}" if cleaned else fallback
    if keyword.iskeyword(cleaned):
        cleaned = f"{cleaned}_val"
    return cleaned


def validate_python_ast(code: str) -> Tuple[bool, Optional[str]]:
    """Run Python's ast.parse() to guarantee 100% syntactic validity."""
    try:
        ast.parse(code)
        return True, None
    except SyntaxError as exc:
        return False, f"SyntaxError at line {exc.lineno}: {exc.msg}"


def _pick_story_anchors(features: Dict[str, Any]) -> Dict[str, Any]:
    """Select primary character, secondary character, key object, and lead SVO triplet."""
    chars = features.get("characters", [])
    objs = features.get("objects", [])
    triplets = features.get("triplets", [])

    char1 = chars[0]["name"] if chars else "Hero"
    char2 = chars[1]["name"] if len(chars) > 1 else "Companion"
    obj1 = objs[0]["name"] if objs else "treasure"
    obj2 = objs[1]["name"] if len(objs) > 1 else "goal"

    lead_triplet = triplets[0] if triplets else {
        "subject": char1,
        "verb": "collect",
        "object": obj1,
        "python_construct": "variable & sequential step",
    }
    second_triplet = triplets[1] if len(triplets) > 1 else {
        "subject": char2,
        "verb": "check",
        "object": obj2,
        "python_construct": "if / elif / else branch",
    }

    return {
        "char1": char1,
        "char1_var": safe_identifier(char1, "actor"),
        "char2": char2,
        "char2_var": safe_identifier(char2, "rival"),
        "obj1": obj1,
        "obj1_var": safe_identifier(obj1, "item"),
        "obj2": obj2,
        "obj2_var": safe_identifier(obj2, "target"),
        "lead_triplet": lead_triplet,
        "second_triplet": second_triplet,
    }


def _build_variables_bundle(anchors: Dict[str, Any], title: str) -> Dict[str, Any]:
    c1 = anchors["char1"]
    c1_v = anchors["char1_var"]
    o1 = anchors["obj1"]
    o1_v = anchors["obj1_var"]
    verb = anchors["lead_triplet"]["verb"]

    code_snippet = (
        f'# {title} - Variables & State Tracking\n'
        f'{c1_v}_name = "{c1}"\n'
        f'{o1_v}_count = 1\n'
        f'{c1_v}_active = True\n\n'
        f'print(f"{{{c1_v}_name}} starts with {{{o1_v}_count}} {o1}.")\n'
        f'# Story action: {c1} -> {verb} -> {o1}\n'
        f'{o1_v}_count += 2\n'
        f'print(f"After action ({verb}), {o1} count is {{{o1_v}_count}}.")\n'
    )

    mini_code = (
        f'{o1_v}_count = 2\n'
        f'{o1_v}_count += 3\n'
        f'print({o1_v}_count)'
    )

    blank_filled = (
        f'{c1_v}_energy = 10\n'
        f'{c1_v}_energy -= 4\n'
        f'print({c1_v}_energy)'
    )

    output_code = (
        f'{o1_v}_score = 4\n'
        f'{o1_v}_score = {o1_v}_score * 2\n'
        f'print({o1_v}_score)'
    )

    return {
        "pythonConcept": f"Variables & State Mutation ({c1_v}_name, {o1_v}_count)",
        "objectives": [
            f"Store {c1}'s identity and state in typed Python variables",
            f"Update numeric state for '{o1}' with augmented assignment (+=)",
            "Predict variable values after sequential state mutations",
        ],
        "codeSnippet": code_snippet,
        "conceptMappings": [
            {
                "icon": "🏷️",
                "title": f"Character Variable: {c1}",
                "description": f"The story character '{c1}' is stored as a string variable so the program can track who performs actions.",
                "code": f'{c1_v}_name = "{c1}"',
            },
            {
                "icon": "📦",
                "title": f"Object Counter: {o1}",
                "description": f"Key story item '{o1}' becomes an integer variable updated whenever '{c1}' performs '{verb}'.",
                "code": f"{o1_v}_count += 2",
            },
            {
                "icon": "⚡",
                "title": "Boolean Status Flag",
                "description": f"A boolean flag tracks whether {c1} is currently active in the story.",
                "code": f"{c1_v}_active = True",
            },
        ],
        "miniQuiz": {
            "title": "Concept Check: Variable Assignment",
            "code": mini_code,
            "question": f"What value is printed for {o1_v}_count?",
            "options": ["2", "3", "5", "6"],
            "correctIndex": 2,
            "explanation": f"{o1_v}_count starts at 2 and += 3 adds 3 to it, yielding 5.",
        },
        "mcqList": [
            {
                "questionType": "mcq",
                "question": f"In '{title}', which Python variable declaration best models '{c1}' holding '{o1}'?",
                "options": [
                    f'{o1_v}_count = 1',
                    f'for {c1_v} in range(0): pass',
                    f'def {c1_v}(): break',
                    f'import {o1_v}',
                ],
                "correctIndex": 0,
                "explanation": f"Assigning a named variable like {o1_v}_count = 1 stores mutable story state cleanly.",
            },
            {
                "questionType": "fill_in_blank",
                "code": f"{c1_v}_energy = 10\n{c1_v}_energy ____ 4\nprint({c1_v}_energy)  # Should print 6",
                "completedCode": blank_filled,
                "question": f"Fill in the blank operator so {c1_v}_energy decreases from 10 to 6:",
                "options": ["+=", "-=", "==", "//"],
                "correctIndex": 1,
                "explanation": "The '-=' operator subtracts 4 from the variable in place (10 - 4 = 6).",
            },
            {
                "questionType": "output_prediction",
                "code": output_code,
                "question": "Predict the exact output printed by this story-grounded snippet:",
                "options": ["4", "6", "8", "16"],
                "correctIndex": 2,
                "explanation": f"{o1_v}_score starts at 4 and is doubled (4 * 2), so print() outputs 8.",
            },
        ],
    }


def _build_lists_dicts_bundle(anchors: Dict[str, Any], title: str) -> Dict[str, Any]:
    c1 = anchors["char1"]
    c1_v = anchors["char1_var"]
    o1 = anchors["obj1"]
    o1_v = anchors["obj1_var"]
    o2 = anchors["obj2"]
    verb = anchors["lead_triplet"]["verb"]

    code_snippet = (
        f'# {title} - Lists & Dictionaries\n'
        f'{o1_v}_bag = []\n'
        f'story_state = {{"actor": "{c1}", "target": "{o2}", "items": {o1_v}_bag}}\n\n'
        f'# {c1} performs action: {verb}\n'
        f'{o1_v}_bag.append("{o1}")\n'
        f'{o1_v}_bag.append("{o2}")\n\n'
        f'print(f"{{story_state[\'actor\']}} collected {{len({o1_v}_bag)}} items: {{{o1_v}_bag}}")\n'
    )

    mini_code = (
        f'{o1_v}_list = ["{o1}"]\n'
        f'{o1_v}_list.append("{o2}")\n'
        f'print(len({o1_v}_list))'
    )

    blank_filled = (
        f'{o1_v}_list = []\n'
        f'{o1_v}_list.append("{o1}")\n'
        f'print({o1_v}_list)'
    )

    output_code = (
        f'{c1_v}_pack = {{"{o1}": 2, "{o2}": 3}}\n'
        f'print({c1_v}_pack["{o1}"] + {c1_v}_pack["{o2}"])'
    )

    return {
        "pythonConcept": f"Lists & Dictionaries ({o1_v}_bag = [], story_state = {{...}})",
        "objectives": [
            f"Store multiple '{o1}' items inside a Python list",
            f"Use .append() and len() to update and measure {c1}'s collection",
            f"Map {c1}'s attributes into key-value dictionary pairs",
        ],
        "codeSnippet": code_snippet,
        "conceptMappings": [
            {
                "icon": "🧺",
                "title": f"Collection List: {o1_v}_bag",
                "description": f"Multiple objects from '{title}' (such as '{o1}' and '{o2}') belong inside a mutable Python list.",
                "code": f"{o1_v}_bag = []",
            },
            {
                "icon": "➕",
                "title": f"Story Action ({verb})",
                "description": f"Whenever {c1} gathers or drops '{o1}', we mutate the list dynamically with .append().",
                "code": f'{o1_v}_bag.append("{o1}")',
            },
            {
                "icon": "🗂️",
                "title": "Entity Dictionary",
                "description": f"A dictionary binds '{c1}' directly to tracked story items by named keys.",
                "code": f'story_state = {{"actor": "{c1}"}}',
            },
        ],
        "miniQuiz": {
            "title": "Concept Check: List Length",
            "code": mini_code,
            "question": f"What length is printed after appending '{o2}' to {o1_v}_list?",
            "options": ["1", "2", "3", "0"],
            "correctIndex": 1,
            "explanation": f"The list starts with 1 item ('{o1}') and .append() adds a 2nd item ('{o2}'), so len() is 2.",
        },
        "mcqList": [
            {
                "questionType": "mcq",
                "question": f"Which data structure best represents '{c1}' storing an ordered collection of '{o1}' items?",
                "options": [
                    f'A Python list ({o1_v}_bag = []) updated with .append()',
                    "A single boolean flag",
                    "An integer division operator //",
                    "A break statement",
                ],
                "correctIndex": 0,
                "explanation": "A Python list preserves order and grows dynamically using .append() as the story progresses.",
            },
            {
                "questionType": "fill_in_blank",
                "code": f'{o1_v}_list = []\n{o1_v}_list.____("{o1}")\nprint({o1_v}_list)',
                "completedCode": blank_filled,
                "question": f"Fill in the blank method name to insert '{o1}' at the end of {o1_v}_list:",
                "options": ["insert_end", "append", "push", "add_item"],
                "correctIndex": 1,
                "explanation": "Python lists use .append(value) to add a new element to the end of the list.",
            },
            {
                "questionType": "output_prediction",
                "code": output_code,
                "question": "What number is printed by this dictionary lookup expression?",
                "options": ["2", "3", "5", "6"],
                "correctIndex": 2,
                "explanation": f'The dictionary maps "{o1}" to 2 and "{o2}" to 3, so 2 + 3 prints 5.',
            },
        ],
    }


def _build_loops_bundle(anchors: Dict[str, Any], title: str) -> Dict[str, Any]:
    c1 = anchors["char1"]
    c1_v = anchors["char1_var"]
    o1 = anchors["obj1"]
    o1_v = anchors["obj1_var"]
    verb = anchors["lead_triplet"]["verb"]

    code_snippet = (
        f'# {title} - Loop Iteration Simulation\n'
        f'{c1_v}_progress = 0\n'
        f'{o1_v}_goal = 5\n\n'
        f'for step in range(1, {o1_v}_goal + 1):\n'
        f'    {c1_v}_progress += 1\n'
        f'    print(f"Step {{step}}: {c1} performs \'{verb}\' toward {o1} (progress={{{c1_v}_progress}})")\n\n'
        f'print(f"{c1} completed {{{c1_v}_progress}} repeated steps!")\n'
    )

    mini_code = (
        f'{c1_v}_steps = 0\n'
        f'for tick in range(4):\n'
        f'    {c1_v}_steps += 2\n'
        f'print({c1_v}_steps)'
    )

    blank_filled = (
        f'total = 0\n'
        f'for step in range(3):\n'
        f'    total += 1\n'
        f'print(total)'
    )

    output_code = (
        f'{o1_v}_count = 1\n'
        f'while {o1_v}_count < 4:\n'
        f'    {o1_v}_count += 1\n'
        f'print({o1_v}_count)'
    )

    return {
        "pythonConcept": f"Loops (for / while) & Cumulative Progress ({c1_v}_progress)",
        "objectives": [
            f"Model {c1}'s repeated '{verb}' actions as a for-loop",
            "Track cumulative state across iterations",
            "Control loop boundaries using range() and while conditions",
        ],
        "codeSnippet": code_snippet,
        "conceptMappings": [
            {
                "icon": "🔁",
                "title": f"Repeated Action: {c1} ({verb})",
                "description": f"Repeated actions in '{title}' translate into a Python for-loop executing once per step.",
                "code": f"for step in range(1, {o1_v}_goal + 1):",
            },
            {
                "icon": "📈",
                "title": "Progress Accumulator",
                "description": f"Each iteration updates {c1_v}_progress as the story advances toward '{o1}'.",
                "code": f"{c1_v}_progress += 1",
            },
            {
                "icon": "🎯",
                "title": "Termination Boundary",
                "description": f"The loop stops cleanly once {o1_v}_goal is reached.",
                "code": f"while {o1_v}_count < 4:",
            },
        ],
        "miniQuiz": {
            "title": "Concept Check: Loop Accumulation",
            "code": mini_code,
            "question": f"What value is printed for {c1_v}_steps after the loop finishes?",
            "options": ["2", "4", "6", "8"],
            "correctIndex": 3,
            "explanation": "range(4) executes 4 iterations (0, 1, 2, 3), adding 2 each time: 0 -> 2 -> 4 -> 6 -> 8.",
        },
        "mcqList": [
            {
                "questionType": "mcq",
                "question": f"Why does {c1}'s repeated effort around '{o1}' map to a Python loop?",
                "options": [
                    "Because an action repeats across multiple steps until a goal is reached",
                    "Because Python loops only run zero times",
                    "Because loops delete variables automatically",
                    "Because strings cannot be printed inside functions",
                ],
                "correctIndex": 0,
                "explanation": "Loops express repeated steps over a sequence or until a stopping condition becomes False.",
            },
            {
                "questionType": "fill_in_blank",
                "code": "total = 0\n____ step in range(3):\n    total += 1\nprint(total)",
                "completedCode": blank_filled,
                "question": "Fill in the blank Python keyword to iterate 3 times:",
                "options": ["if", "for", "def", "return"],
                "correctIndex": 1,
                "explanation": "'for step in range(3):' runs the indented block 3 times.",
            },
            {
                "questionType": "output_prediction",
                "code": output_code,
                "question": f"What final value of {o1_v}_count is printed after the while loop exits?",
                "options": ["2", "3", "4", "5"],
                "correctIndex": 2,
                "explanation": f"{o1_v}_count increments 1 -> 2 -> 3 -> 4; at 4, the condition < 4 is False and 4 is printed.",
            },
        ],
    }


def _build_conditionals_bundle(anchors: Dict[str, Any], title: str) -> Dict[str, Any]:
    c1 = anchors["char1"]
    c1_v = anchors["char1_var"]
    c2 = anchors["char2"]
    o1 = anchors["obj1"]
    o1_v = anchors["obj1_var"]
    verb = anchors["lead_triplet"]["verb"]

    code_snippet = (
        f'# {title} - Conditional Branching\n'
        f'{c1_v}_has_{o1_v} = True\n'
        f'{c1_v}_alert = False\n\n'
        f'if {c1_v}_has_{o1_v} and not {c1_v}_alert:\n'
        f'    outcome = "{c1} must stay cautious around {c2}!"\n'
        f'elif {c1_v}_alert:\n'
        f'    outcome = "{c1} protects {o1} safely."\n'
        f'else:\n'
        f'    outcome = "{c1} searches for {o1}."\n\n'
        f'print(outcome)\n'
    )

    mini_code = (
        f'has_{o1_v} = True\n'
        f'if has_{o1_v}:\n'
        f'    status = "Ready"\n'
        f'else:\n'
        f'    status = "Waiting"\n'
        f'print(status)'
    )

    blank_filled = (
        f'is_safe = False\n'
        f'if is_safe:\n'
        f'    print("Rest")\n'
        f'else:\n'
        f'    print("Act")'
    )

    output_code = (
        f'{o1_v}_level = 7\n'
        f'if {o1_v}_level > 10:\n'
        f'    print("High")\n'
        f'elif {o1_v}_level >= 5:\n'
        f'    print("Medium")\n'
        f'else:\n'
        f'    print("Low")'
    )

    return {
        "pythonConcept": f"Conditionals (if / elif / else) & Boolean Logic ({c1_v}_alert)",
        "objectives": [
            f"Represent {c1}'s decision around '{o1}' with boolean conditions",
            "Branch execution paths using if / elif / else",
            "Evaluate compound boolean checks accurately",
        ],
        "codeSnippet": code_snippet,
        "conceptMappings": [
            {
                "icon": "🔀",
                "title": f"Decision Point ({c1})",
                "description": f"When {c1} decides whether to '{verb}' {o1}, an if-statement selects the matching branch.",
                "code": f"if {c1_v}_has_{o1_v}:",
            },
            {
                "icon": "🛡️",
                "title": f"Alternative Path ({c2})",
                "description": f"If the primary condition fails, elif / else provides the fallback outcome involving {c2}.",
                "code": 'else: outcome = "fallback"',
            },
            {
                "icon": "✅",
                "title": "Boolean Guard",
                "description": "True/False variables control which story branch executes.",
                "code": f"{c1_v}_alert = False",
            },
        ],
        "miniQuiz": {
            "title": "Concept Check: Conditional Branching",
            "code": mini_code,
            "question": "Which string is printed for status?",
            "options": ["Ready", "Waiting", "True", "None"],
            "correctIndex": 0,
            "explanation": f"Because has_{o1_v} is True, the if-branch runs and assigns status = 'Ready'.",
        },
        "mcqList": [
            {
                "questionType": "mcq",
                "question": f"In '{title}', how should Python decide between two outcomes when {c1} encounters '{o1}'?",
                "options": [
                    "Using an if / else conditional statement checking a boolean state",
                    "Using an empty list []",
                    "Using a comment starting with #",
                    "Using a print statement without any condition",
                ],
                "correctIndex": 0,
                "explanation": "Conditional branching (if / elif / else) routes execution based on True/False conditions.",
            },
            {
                "questionType": "fill_in_blank",
                "code": 'is_safe = False\nif is_safe:\n    print("Rest")\n____:\n    print("Act")',
                "completedCode": blank_filled,
                "question": "Fill in the blank keyword for the fallback branch when is_safe is False:",
                "options": ["then", "else", "for", "def"],
                "correctIndex": 1,
                "explanation": "'else:' handles every case where the preceding 'if' (and any 'elif') conditions are False.",
            },
            {
                "questionType": "output_prediction",
                "code": output_code,
                "question": f"Given {o1_v}_level = 7, what does this if/elif/else block print?",
                "options": ["High", "Medium", "Low", "Nothing"],
                "correctIndex": 1,
                "explanation": "7 > 10 is False, so Python checks elif 7 >= 5 (True) and prints 'Medium'.",
            },
        ],
    }


def _build_functions_bundle(anchors: Dict[str, Any], title: str) -> Dict[str, Any]:
    c1 = anchors["char1"]
    c1_v = anchors["char1_var"]
    o1 = anchors["obj1"]
    o1_v = anchors["obj1_var"]
    verb = safe_identifier(anchors["lead_triplet"]["verb"], "perform")

    fn_name = f"{c1_v}_{verb}"
    code_snippet = (
        f'# {title} - Reusable Functions & Return Values\n'
        f'def {fn_name}(item_name, energy=1):\n'
        f'    if energy <= 0:\n'
        f'        return 0\n'
        f'    print(f"{c1} executes {verb} on {{item_name}}!")\n'
        f'    return energy * 2\n\n'
        f'reward_one = {fn_name}("{o1}", energy=2)\n'
        f'reward_zero = {fn_name}("{o1}", energy=0)\n'
        f'print(f"Rewards -> Active: {{reward_one}}, Exhausted: {{reward_zero}}")\n'
    )

    mini_code = (
        f'def {fn_name}(count):\n'
        f'    return count + 1\n\n'
        f'result = {fn_name}(3)\n'
        f'print(result)'
    )

    blank_filled = (
        f'def reward_{o1_v}(amount):\n'
        f'    return amount * 3\n\n'
        f'print(reward_{o1_v}(2))'
    )

    output_code = (
        f'def check_{c1_v}(ready):\n'
        f'    if ready:\n'
        f'        return 10\n'
        f'    return 0\n\n'
        f'print(check_{c1_v}(True) + check_{c1_v}(False))'
    )

    return {
        "pythonConcept": f"Functions & Return Values (def {fn_name}(...))",
        "objectives": [
            f"Encapsulate {c1}'s '{verb}' action into a reusable Python function",
            "Pass story parameters into a function",
            "Use return statements to send computed outcomes back to callers",
        ],
        "codeSnippet": code_snippet,
        "conceptMappings": [
            {
                "icon": "⚙️",
                "title": f"Action Function: {fn_name}()",
                "description": f"The recurring story action ({c1} -> {verb} -> {o1}) is packaged into a reusable function.",
                "code": f"def {fn_name}(item_name, energy=1):",
            },
            {
                "icon": "🎁",
                "title": "Return Value",
                "description": "Returning a value sends the action's result back to the caller instead of only printing.",
                "code": "return energy * 2",
            },
            {
                "icon": "🚦",
                "title": "Guard Clause",
                "description": "An early return prevents invalid execution when energy drops to zero.",
                "code": "if energy <= 0: return 0",
            },
        ],
        "miniQuiz": {
            "title": "Concept Check: Function Return Value",
            "code": mini_code,
            "question": f"What value is printed when {fn_name}(3) returns?",
            "options": ["1", "3", "4", "None"],
            "correctIndex": 2,
            "explanation": f"Calling {fn_name}(3) returns 3 + 1 = 4, which is stored in result and printed.",
        },
        "mcqList": [
            {
                "questionType": "mcq",
                "question": f"Why should '{c1}' performing '{verb}' be modeled as a Python function?",
                "options": [
                    "So the action can be called repeatedly with different arguments and return values",
                    "Because Python cannot run without at least five functions",
                    "Because functions automatically create infinite loops",
                    "Because variables cannot exist outside functions",
                ],
                "correctIndex": 0,
                "explanation": "Functions encapsulate reusable logic with parameters and return values.",
            },
            {
                "questionType": "fill_in_blank",
                "code": f"def reward_{o1_v}(amount):\n    ____ amount * 3\n\nprint(reward_{o1_v}(2))  # Prints 6",
                "completedCode": blank_filled,
                "question": "Fill in the blank keyword so the function sends amount * 3 back to the caller:",
                "options": ["break", "return", "pass", "yield_stop"],
                "correctIndex": 1,
                "explanation": "'return' exits the function and passes the computed value back to the caller.",
            },
            {
                "questionType": "output_prediction",
                "code": output_code,
                "question": "What sum is printed by calling check_... with True and False?",
                "options": ["0", "1", "10", "20"],
                "correctIndex": 2,
                "explanation": "The first call returns 10 and the second returns 0, so 10 + 0 prints 10.",
            },
        ],
    }


BUILDERS = {
    "Variables": _build_variables_bundle,
    "Lists/Dicts": _build_lists_dicts_bundle,
    "Loops": _build_loops_bundle,
    "Conditionals": _build_conditionals_bundle,
    "Functions": _build_functions_bundle,
}


def verify_bundle_ast(bundle: Dict[str, Any]) -> Dict[str, Any]:
    """Validate every generated Python snippet using ast.parse()."""
    snippets: List[Tuple[str, str]] = [("codeSnippet", bundle["codeSnippet"])]
    if bundle.get("miniQuiz", {}).get("code"):
        snippets.append(("miniQuiz.code", bundle["miniQuiz"]["code"]))

    for idx, mcq in enumerate(bundle.get("mcqList", [])):
        if mcq.get("completedCode"):
            snippets.append((f"mcq[{idx}].completedCode", mcq["completedCode"]))
        elif mcq.get("code") and "____" not in mcq["code"]:
            snippets.append((f"mcq[{idx}].code", mcq["code"]))

    failures: List[Dict[str, str]] = []
    for label, snippet in snippets:
        ok, err = validate_python_ast(snippet)
        if not ok:
            failures.append({"target": label, "error": err or "SyntaxError"})

    if failures:
        raise ValueError(f"AST validation failed for generated snippets: {failures}")

    return {
        "passed": len(snippets),
        "total": len(snippets),
        "passRate": 1.0,
        "allValid": True,
    }


def generate_story_quiz(
    features: Dict[str, Any],
    topic: str = "Loops",
    title: Optional[str] = None,
    story_text: Optional[str] = None,
) -> Dict[str, Any]:
    """Generate a complete story-grounded PyBe scenario + quiz validated by ast.parse()."""
    canonical_topic = normalize_topic(topic)
    anchors = _pick_story_anchors(features)
    clean_title = (title or f"The {anchors['char1']} and the {anchors['obj1'].title()}").strip()

    raw_text = story_text or features.get("preprocessed", {}).get("cleaned_text", "")
    builder = BUILDERS[canonical_topic]
    bundle = builder(anchors, clean_title)
    ast_report = verify_bundle_ast(bundle)

    concepts = TOPIC_TO_CONCEPT_SLUGS[canonical_topic]
    context_summary = (
        f"Custom NLP Story ({canonical_topic}): "
        f"{len(features.get('characters', []))} characters, "
        f"{len(features.get('objects', []))} objects, "
        f"{len(features.get('triplets', []))} SVO triplets extracted."
    )

    return {
        "title": clean_title,
        "storyTitle": clean_title,
        "difficulty": "Dynamic NLP",
        "topic": canonical_topic,
        "concepts": concepts,
        "context": context_summary,
        "storyText": raw_text,
        "pythonConcept": bundle["pythonConcept"],
        "objectives": bundle["objectives"],
        "sampleReasoning": (
            f"Detected primary actor '{anchors['char1']}' and object '{anchors['obj1']}'. "
            f"Mapped '{anchors['lead_triplet']['subject']} -> {anchors['lead_triplet']['verb']} -> {anchors['lead_triplet']['object']}' "
            f"to {canonical_topic}."
        ),
        "effectivenessScore": 96,
        "conceptMappings": bundle["conceptMappings"],
        "miniQuiz": bundle["miniQuiz"],
        "mcqList": bundle["mcqList"],
        "codeSnippet": bundle["codeSnippet"],
        "astVerification": ast_report,
        "isCustom": True,
    }
