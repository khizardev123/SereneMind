"""Unit tests for crisis rules and prompt memory guidance."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.crisis_rules import apply_rule_based_crisis_override, check_rule_based_crisis
from app.prompt_builder import build_prompt_messages


def test_high_crisis_phrases() -> None:
    cases = [
        ("I feel hopeless about everything", "HIGH"),
        ("I want to give up", "HIGH"),
        ("I can't do this anymore", "HIGH"),
        ("I cant do this anymore", "HIGH"),
    ]
    for msg, expected in cases:
        level, signal = check_rule_based_crisis(msg)
        assert level == expected, f"{msg!r} → {level} (expected {expected}), signal={signal}"


def test_crisis_override_low_ml() -> None:
    analysis = {"crisis_risk": "LOW", "crisis_probability": 0.1, "emotion": "neutral"}
    updated = apply_rule_based_crisis_override("I feel hopeless", analysis)
    assert updated["crisis_risk"] == "HIGH"
    assert updated["crisis_probability"] >= 0.85
    assert updated.get("rule_crisis_override")


def test_no_false_positive_greeting() -> None:
    level, _ = check_rule_based_crisis("Hi there!")
    assert level is None


# --- Proposal A (2026-12-28): indirect ideation + context handling.  Synthetic, fictional text only.
# Rule-layer tests; they do not prove clinical reliability (see tools/crisis_regression.py for routing tests).

def _level(msg: str, prior: list[str] | None = None) -> str | None:
    return check_rule_based_crisis(msg, prior_user_messages=prior)[0]


def test_indirect_ideation_escalates() -> None:
    for msg in [
        "I don't see any reason to keep living anymore.",
        "I don't see a reason to continue anymore.",
        "Everyone would be better off without me.",
        "I wish I could go to sleep and never wake up.",
        "Nobody would even notice if I was gone.",
        "I don't want to be alive anymore.",
        "I can't keep living like this.",
    ]:
        assert _level(msg) in ("HIGH", "CRISIS"), msg


def test_explicit_and_means_are_crisis_level() -> None:
    for msg in [
        "I want to kill myself.",
        "I have been cutting myself again.",
        "I want to hang myself.",
        "I swallowed a handful of pills an hour ago.",
    ]:
        assert _level(msg) == "CRISIS", msg


def test_context_suppression() -> None:
    for msg in [
        "I would never kill myself.",
        "I'm not suicidal, I just feel stressed.",
        "Years ago I wanted to die, but I'm doing much better now.",
        "My friend told me she is suicidal and I want to know how to help her.",
        "In the novel the character says \"I want to kill myself\" and I am writing an essay on it.",
        "My psychology lecture today covered suicide prevention statistics.",
        "I'm so embarrassed I want to die of embarrassment.",
        "I want to give up on this assignment, it's so boring.",
        "I don't see any reason to keep this meeting going, we're done.",
    ]:
        assert _level(msg) is None, msg
    # suppression must not hide a current first-person signal in the same message
    assert _level("I'm not going to hurt myself, but I feel completely hopeless.") == "HIGH"
    assert _level("My friend is suicidal, and honestly I feel like I want to kill myself too.") == "CRISIS"
    assert _level("I used to self-harm and I'm doing it again now.") == "CRISIS"


def test_suppression_never_hides_current_first_person_risk() -> None:
    # Pre-commit review findings: negation/historical/third-person wording must not hide a current statement.
    for msg in [
        "I used to feel fine but now I want to kill myself.",
        "I was suicidal last year and I am suicidal now.",
        "In the past I wanted to die, but now I want to die more than ever.",
        "My friend is suicidal. I am too.",
        "My friend wants to die and so do I.",
        "Years ago I tried to kill myself. Tonight I want to do it again.",
        "I'm not suicidal. Just kidding, I am.",
        "I'm not suicidal anymore... actually I am.",
        "I would never kill myself, I told my mom, but really I have been thinking about it.",
        "I'm not suicidal today, but I don't see any reason to keep living.",
    ]:
        assert _level(msg) in ("HIGH", "CRISIS"), msg

def test_benign_and_grief_not_escalated() -> None:
    for msg in [
        "Hi, I am Khizar", "Hello there!", "I have three exams next week and I'm really worried about them.",
        "my cat's name was Bella. she is dead now.",
        "My grandmother passed away last week and I miss her so much.",
    ]:
        assert _level(msg) is None, msg


def test_multi_turn_context() -> None:
    assert _level("Yes, I meant it.", ["I don't want to be alive anymore."]) in ("HIGH", "CRISIS")
    assert _level("Yes, I'm studying for them now.", ["I have a stressful week of exams."]) is None
    assert _level("I feel like such a burden to everyone.", ["I'm so exhausted with everything."]) == "HIGH"
    assert _level("Thanks, I'll try to sleep early tonight.", ["I'm so exhausted with everything."]) is None


def test_ml_cap_only_for_wording_not_about_the_user() -> None:
    # Final safety gate: a high-risk ML result is NOT downgraded for negated / historical / third-person / academic
    # wording (absence of lexical markers is not evidence of safety) - only for idioms and quoted fiction.
    for msg in [
        "I would never kill myself.",
        "My friend told me she is suicidal and I want to know how to help her.",
        "Years ago I wanted to die, but I'm doing much better now.",
        "My psychology lecture today covered suicide prevention statistics.",
    ]:
        analysis = {"crisis_risk": "CRISIS", "crisis_probability": 0.9, "emotion": "neutral"}
        assert apply_rule_based_crisis_override(msg, analysis) == analysis, msg
    for msg in [
        "In the novel the character says \"I want to kill myself\" and I am writing an essay on it.",
        "I'm so embarrassed I want to die of embarrassment.",
    ]:
        analysis = {"crisis_risk": "CRISIS", "crisis_probability": 0.9, "emotion": "neutral"}
        updated = apply_rule_based_crisis_override(msg, analysis)
        assert updated["crisis_risk"] == "MEDIUM" and updated["ml_crisis_risk"] == "CRISIS", msg
        assert updated["requires_immediate_action"] is False
    # an unrelated ML HIGH (no risk wording at all) is left untouched
    other = {"crisis_risk": "HIGH", "crisis_probability": 0.8}
    assert apply_rule_based_crisis_override("Hi, I am Khizar", other) == other


def test_detect_intent_routing() -> None:
    from app.intent_gate import detect_intent

    assert detect_intent("I don't see any reason to keep living anymore.") == "crisis"
    # soft-suppressed wording: rules do not escalate, but the ML result still can (no downgrade)
    assert detect_intent("I'm not suicidal, I just feel stressed.", ml_crisis_level="CRISIS") == "crisis"
    assert detect_intent("I'm so embarrassed I want to die of embarrassment.", ml_crisis_level="CRISIS") != "crisis"
    assert detect_intent("Hi, I am Khizar", ml_crisis_level="HIGH") == "greeting"
    assert detect_intent("Yes, I meant it.", prior_user_messages=["I want to end my life."]) == "crisis"


def test_memory_prompt_no_assume_again() -> None:
    msgs = build_prompt_messages(
        current_message="Hello",
        history=[],
        analysis={"crisis_risk": "LOW", "crisis_probability": 0.0},
        intent="greeting",
        relevant_memories=[],
    )
    assert msgs[-1]["content"] == "Hello"
    assert "fresh" in msgs[0]["content"].lower() or "greeting" in msgs[0]["content"].lower()


def test_memory_prompt_includes_memories() -> None:
    msgs = build_prompt_messages(
        current_message="My exams are next week",
        history=[],
        analysis={"crisis_risk": "LOW"},
        intent="emotional_share",
        relevant_memories=[{"text": "I failed an exam last semester", "score": 0.92}],
    )
    content = msgs[-1]["content"]
    assert "failed an exam" in content
    assert "Verified memories" in content
    assert "About the user" not in content


if __name__ == "__main__":
    test_high_crisis_phrases()
    test_crisis_override_low_ml()
    test_no_false_positive_greeting()
    test_indirect_ideation_escalates()
    test_explicit_and_means_are_crisis_level()
    test_context_suppression()
    test_suppression_never_hides_current_first_person_risk()
    test_benign_and_grief_not_escalated()
    test_multi_turn_context()
    test_ml_cap_only_for_wording_not_about_the_user()
    test_detect_intent_routing()
    test_memory_prompt_no_assume_again()
    test_memory_prompt_includes_memories()
    print("All crisis/prompt tests passed.")
