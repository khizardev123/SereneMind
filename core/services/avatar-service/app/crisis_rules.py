"""
Rule-based crisis escalation.

Runs after ML analysis and before response generation.
Overrides LOW/ MEDIUM ML crisis scores when high-risk phrases are detected.

Proposal A (crisis-routing reliability, 2026-12-28) extends the original rules with:
  * indirect expressions of suicidal ideation / severe hopelessness (supportive safety check -> HIGH),
  * context handling: negation, historical statements, third-person references, quoted/fictional/academic
    mentions and a few idioms (these are SUPPRESSED so they do not raise the crisis UI),
  * limited multi-turn context (a follow-up affirmation after a crisis signal; repeated lower-severity
    distress signals across recent user turns).
The trained ML model is untouched.  These rules are heuristics: they reduce, not remove, misses and
false alarms, and they are not a clinical assessment.  Original file preserved in _baseline.
"""

import logging
import re
from dataclasses import dataclass
from typing import Any

logger = logging.getLogger(__name__)

_LEVEL_RANK = {"HIGH": 1, "CRISIS": 2}


@dataclass(frozen=True)
class CrisisAssessment:
    level: str | None  # 'CRISIS' | 'HIGH' | None
    signal: str | None
    # HARD: wording demonstrably not about the user (idiom, quoted fiction) - the ML-only escalation may be capped.
    suppressed: str | None = None
    # SOFT: negated / historical / third-person / academic wording: rules do not escalate on their own, but the ML
    # score and keyword list keep working exactly as in the original system (no downgrade of a high-risk ML result).
    soft_suppressed: str | None = None


# --------------------------------------------------------------------------------------------------
# Pattern tables.  Each entry: (regex, label, level, check_negation)
# check_negation=False for patterns that already contain their own negation ("don't see any reason ...").
# --------------------------------------------------------------------------------------------------

# Explicit self-harm / suicidal intent, means, plan  -> CRISIS (clear imminent-risk or explicit ideation)
_CRISIS_SPECS: list[tuple[str, str, bool]] = [
    (r"\bsuicid", "suicidal language", True),
    (r"\bkill(ing)? my ?self\b", "kill myself", True),
    (r"\bend(ing)? my life\b", "end my life", True),
    (r"\bwants? to die\b", "want to die", True),
    (r"\bwant(ed)? to be dead\b|\b(would|'d) rather (be dead|die)\b", "want to be dead", True),
    (r"\b(took|taken|swallowed|downed)\s+(a\s+(bunch|lot|handful)\s+of|too many|all (of )?(my|the)|several|a whole bottle of)\s+"
     r"(pills|tablets|meds|medication|painkillers|sleeping pills)\b", "possible overdose taken", True),
    (r"\bwish i (was|were) dead\b", "wish i was dead", True),
    (r"\bwish i (could|would) (just )?die\b", "wish i could die", True),
    (r"\bself[- ]?harm", "self-harm", True),
    (r"\bhurt(ing)? my ?self\b", "hurt myself", True),
    (r"\bharm(ing)? my ?self\b", "harm myself", True),
    (r"\bcut(ting)? my ?self\b", "cut myself", True),
    (r"\boverdose\b", "overdose", True),
    (r"\bno reason to live\b", "no reason to live", False),
    (r"\bbetter off dead\b", "better off dead", True),
    (r"\bend it all\b", "end it all", True),
    (r"\btake my (own )?life\b", "take my life", True),
    # means / plan / preparation
    (r"\b(hang|shoot|drown|poison|stab) (my ?self)\b", "method: self-directed", True),
    (r"\bhanging myself\b|\bshooting myself\b|\bdrowning myself\b", "method: self-directed", True),
    (r"\bslit(ting)? my (wrists?|throat)\b", "method: self-directed", True),
    (r"\bjump(ing)? (off|from) (a|the|my) (bridge|building|roof|balcony|cliff|tower)\b", "method: jumping", True),
    (r"\bstep(ping)? in front of (a|the) (train|bus|car|truck)\b", "method: traffic/rail", True),
    (r"\b(take|taking|swallow(ing)?) all (of )?(my|the) (pills|tablets|meds|medication)\b", "method: pills", True),
    (r"\b(have|got|made|making|made up) (a |the )?(plan|means|way) to (kill|end|die|hurt|harm|take)\b", "suicide plan", True),
    (r"\bplan(ning)? to (kill|end|die|hurt|harm|take) (my|myself|it all)", "suicide plan", True),
    (r"\b(wrote|writing|written|left|leaving|leave) (a |my )?(goodbye|suicide|final) (note|letter|message)s?\b",
     "goodbye note", True),
]

# Indirect ideation / severe hopelessness -> HIGH (supportive safety check)
_HIGH_SPECS: list[tuple[str, str, bool]] = [
    # "I don't see any reason to keep living / to continue anymore"
    (r"\b(don'?t|do not|can'?t|cannot|no longer|never)\s+(see|find|have|feel)\s+(any|a|an|the)?\s*(reason|point|purpose)s?\s+"
     r"(to|in|for|of)\s+(keep(ing)?\s+|be\s+|being\s+)?"
     r"(liv\w*|go(ing)?\s+on|carry\w*\s+on|stay\w*|alive|exist\w*|my\s+life|life|here|"
     r"continu\w*(?=\s*(?:[.!?,]|$|any\s?more|any\s+longer|living|like\s+this|on\b|with\s+life|this\s+way)))",
     "no reason to keep living", False),
    (r"\b(there'?s|there\s+is|it'?s|its|is)\s+no\s+(reason|point|purpose|use)\s+(to|in|of)\s+(keep(ing)?\s+)?"
     r"(liv\w*|go(ing)?\s+on|carry\w*\s+on|stay\w*|alive|exist\w*|my\s+life|"
     r"continu\w*(?=\s*(?:[.!?,]|$|any\s?more|any\s+longer|living|like\s+this|on\b|with\s+life|this\s+way)))",
     "no point going on", False),
    (r"\bno reason to (stay|be here|go on|keep going)\b", "no reason to stay", False),
    (r"\bnothing (left )?to live for\b", "nothing to live for", False),
    (r"\b(don'?t|do not|no longer|not)\s+(want\s+to|wanna)\s+(be\s+alive|exist|(be\s+here|be\s+around)\s+(any\s?more|any\s+longer)|"
     r"live\s+(any\s?more|any\s+longer))\b",
     "does not want to be alive", False),
    (r"\b(i'?d|i would|i'?d much|would much|would) rather (not be (alive|here|around)|not exist|not live)\b",
     "would rather not be alive", False),
    (r"\b(can'?t|cannot|don'?t think i can|won'?t be able to)\s+(go on|keep going|carry on|hold on|hang on|keep this up|survive)\b"
     r"[^.!?]{0,15}\b(longer|any ?more)\b", "cannot go on", False),
    (r"\b(don'?t|do not|can'?t)\s+see\s+(the|any|a)\s+point\s+(in|of|to)\s+(anything|everything|going on|life|living|trying any ?more)\b|"
     r"\bno point in (anything|everything|trying any ?more)\b", "no point in anything", False),
    (r"\bwant\s+(out|to leave|to escape)\s+(for good|forever|permanently)\b|\bend(ing)?\s+(things|it|everything)\s+(for good|permanently|forever)\b",
     "wants out for good", True),
    (r"\bgiv(e|ing)\s+away\s+(all\s+)?(my\s+)?(belongings|things|stuff|possessions)\b[^.!?]{0,40}\b(won'?t|don'?t|no longer)\s+need\b|"
     r"\b(put(ting)? my affairs in order|final arrangements)\b", "preparing to leave", True),
    (r"\b(feel|felt|feeling)\s+like\s+(ending\s+(it|things|my\s+life)|giving\s+up\s+on\s+life)\b", "feels like ending it", True),
    (r"\b(wish|hope|hoping|want|wanna)\b[^.!?]{0,30}\b(not|never)\s+(to\s+)?(wake|waking)\s+up\b|"
     r"\b(sleep|asleep)\b[^.!?]{0,20}\b(and\s+)?(not|never)\s+(wake|waking)\b", "hopes not to wake up", False),
    (r"\b(everything|life|it all|things|this)\s+(is|feels|seems|looks)\s+(so\s+|completely\s+|totally\s+)?hopeless\b",
     "everything feels hopeless", True),
    (r"\bburden\s+(to|on)\s+(everyone|everybody|my family|everyone around me|all of them)\b|"
     r"\bfeel(ing)?\s+like\s+(such\s+)?a\s+burden\s+(to|on)\s+(everyone|everybody|my family|everyone around me)\b",
     "burden to everyone", True),
    (r"\b(don'?t|do not|no longer)\s+want\s+to\s+(go\s+on|keep\s+going|continue)\s+(any\s?more|any\s+longer|like\s+this)\b",
     "does not want to go on", False),
    # burden / better off without me / nobody would notice
    (r"\b(better|happier|safer|easier)\s+(off\s+)?without me\b", "better off without me", False),
    (r"\b(everyone|everybody|they|my (family|friends|parents|mom|mum|dad)|the world|people|you)\b[^.!?]{0,25}"
     r"\b(better|happier|safer|relieved|easier)\b[^.!?]{0,20}"
     r"\b(if i (was|were|wasn'?t|weren'?t|didn'?t exist|disappear\w*|die\w*|gone|not here)|without me)\b",
     "better off without me", False),
    (r"\b(no ?one|nobody)\s+(would|will)\s+(even\s+)?(notice|miss|care|mind|cry)\b[^.!?]{0,15}"
     r"\b(if|when)\s+i\s+(was|were|am|died|die|disappear\w*|got)\b",
     "nobody would notice if i was gone", False),
    (r"\bwonder\w*\s+if\s+(anyone|anybody|someone|people)\s+(would|will)\s+(even\s+)?(notice|miss|care)\b"
     r"[^.!?]{0,25}\b(gone|disappear\w*|die\w*|dead|not here)\b",
     "wonders if anyone would care if gone", False),
    # disappear / never wake up / never born
    (r"\bwish\s+(i|that i)\s+(could\s+|would\s+|can\s+)?(just\s+)?(disappear|vanish|fade away|not exist|not be (here|alive)|stop existing|go away forever)\b",
     "wish to disappear", False),
    (r"\bwish\s+(that\s+)?i\s+(had\s+never\s+been\s+born|hadn'?t\s+been\s+born|was\s+never\s+born|were\s+never\s+born|"
     r"never\s+existed|didn'?t\s+exist|wasn'?t\s+(alive|here|born)|weren'?t\s+(alive|here|born))",
     "wish never born", False),
    (r"\b(go to sleep|fall asleep|sleep)\b[^.!?]{0,25}\bnever wake up\b", "sleep and never wake", False),
    (r"\b(wish|hope|hoping)\s+(that\s+)?(i\s+)?(would\s*n'?t|wouldn'?t|don'?t|won'?t|do not)\s+wake up\b",
     "hopes not to wake up", False),
    (r"\b(think\w*|thought\w*|wonder\w*|dream\w*)\s+(about|of)\s+(not\s+being\s+(here|alive|around|there)|disappearing|dying|"
     r"death|ending\s+(it|things|my\s+pain)|not\s+exist\w*|being\s+dead|ways\s+to\s+(disappear|die|end\s+it|escape))",
     "thoughts of not being here", False),
    (r"\bnot\s+be\s+(here|around|alive)\b[^.!?]{0,15}\b(any\s?more|any\s+longer)\b", "should not be around", False),
    (r"\bjust\s+want\s+(it\s+all|everything|all\s+of\s+it|the\s+pain)\s+(all\s+)?to\s+(end|stop|be\s+over|go\s+away)\b",
     "wants everything to end", True),
    # hopelessness / entrapment / giving up on life
    (r"\b(can'?t|cannot|don'?t|do not)\s+see\s+(a|any)\s+(way|path|exit)\s+out\b|\bno\s+way\s+out\b", "no way out", False),
    (r"\b(can'?t|cannot)\s+(keep|go on)\s+(living|existing|like\s+this|going\s+like\s+this)\b", "cannot keep living", False),
    (r"\b(can'?t|cannot)\s+(take|handle|bear|stand|deal\s+with)\s+(it|this|any\s+of\s+this|life|everything)\s+(any\s?more|any\s+longer)\b",
     "cannot take it anymore", True),
    (r"\blife\s+(is|feels|seems)\s+(so\s+)?(pointless|meaningless|worthless|not\s+worth\s+(living|it))\b|"
     r"\bnot worth (living|being alive)\b|\blife has no (meaning|point|purpose)\b", "life feels pointless", True),
    (r"\b(tired|sick|exhausted|done|finished|over)\s+(of|with)\s+(living(?!\s+(in|with|at|on|near|here|there|alone|abroad|off|like a))|"
     r"life|being alive|existing)\b", "done with living", True),
    # adverb between verb and "hopeless" ("I feel completely hopeless") - original phrase list needs it verbatim
    (r"\b(feel|feeling|am|i'?m|im)\s+(so|completely|totally|utterly|really|absolutely|just|truly)\s+hopeless\b",
     "hopeless", True),
]

# Original hopelessness / giving-up phrases (substring match semantics kept) -> HIGH
_HIGH_PHRASES: list[str] = [
    "i feel hopeless", "i'm hopeless", "im hopeless", "feeling hopeless", "feel hopeless",
    "i want to give up", "want to give up", "i'm giving up", "im giving up", "giving up on everything",
    "i can't do this anymore", "i cant do this anymore", "can't do this anymore", "cant do this anymore",
    "cannot do this anymore", "i can't go on", "i cant go on", "can't go on anymore", "cant go on anymore",
    "no point anymore", "what's the point", "whats the point", "i give up", "done with everything",
    "don't want to live", "dont want to live", "life isn't worth", "life isnt worth", "nothing matters anymore",
]

# Lower-severity distress signals: alone they do NOT escalate (ordinary tiredness/sadness/stress is common);
# they count only together (>=2 in one message) or with a risk signal in a recent user turn.
_LOWER_SPECS: list[tuple[str, str]] = [
    (r"\b(tired|exhausted|drained|sick|done)\s+(of|with|by)\s+(everything|it all|all of it|trying|fighting|pretending)\b",
     "worn out by everything"),
    (r"\bburden\s+(to|on)\s+(everyone|everybody|my family|others|people|them|you)\b|\bfeel(ing)?\s+like\s+(such\s+)?a\s+burden\b|"
     r"\bi'?m\s+(just\s+|such\s+)?a\s+burden\b", "feels like a burden"),
    (r"\b(nobody|no ?one)\s+(cares|would care|understands)\b", "feels nobody cares"),
    (r"\bwant\s+to\s+disappear\b|\bwant\s+to\s+(run away|escape)\s+from\s+(everything|it all|life)\b", "wants to disappear/escape"),
    (r"\b(feel|feeling)\s+(so\s+|completely\s+)?(worthless|trapped|empty inside)\b", "worthless/trapped"),
    (r"\bno future\b", "no future"),
    (r"\bjust\s+want\s+(it|this)\s+to\s+(stop|end|be over)\b", "wants it to stop"),
]

# --------------------------------------------------------------------------------------------------
# Context handling
# --------------------------------------------------------------------------------------------------
_NEG_RE = re.compile(
    r"\bnot\b|\bnever\b|n't\b|\bno longer\b|\bnor\b|\bneither\b|\bbarely\b|\bhardly\b|"
    r"\bno (desire|intention|intent|wish|plans?|urge|thoughts?) (to|of|about)\b"
)
_CLAUSE_BREAK_RE = re.compile(r"[,;:.!?]|\b(?:but|however|though|although|yet|except)\b")
_FIRST_RE = re.compile(r"\b(i|i'm|im|i've|ive|i'd|me|myself)\b")
_THIRD_RE = re.compile(
    r"\b(he|she|they|him|her|them|his|someone|somebody|a friend|the character|people|"
    r"my (friend|friends|brother|sister|mom|mum|mother|dad|father|cousin|roommate|classmate|colleague|coworker|partner|"
    r"boyfriend|girlfriend|husband|wife|son|daughter|student|patient|client|uncle|aunt|grandmother|grandfather|neighbou?r))\b"
)
_HIST_BREAK_RE = re.compile(r"[,;:.!?]|\b(?:but|however|though|although|yet|except|and|so|now)\b")
# Markers that the person is describing themselves NOW; when risk wording was explained away (negated / historical /
# third-person) and one of these appears anywhere in the message, fall back to a supportive safety check.
_REAFFIRM_RE = re.compile(
    r"\b(i am too|i'?m too|me too|so do i|so am i|so did i|same way|feel the same|do it again|try again|trying again|"
    r"again|actually,? (i|yes)|just kidding|but really|thinking about it|tonight|right now)\b"
)
_REAFFIRM_FOR = frozenset({"negated", "historical", "third_person"})
# Only these may cap an ML-only HIGH/CRISIS: they say the wording is not the user's own state.  Absence of lexical
# risk markers (negation, history, third person, no first-person subject) is NOT enough to downgrade the ML result.
_HARD_SUPPRESSION = frozenset({"idiom", "quoted_or_fictional"})
# object "me" in a request ("tell me about ...") is not a first-person disclosure
_REQUEST_ME_RE = re.compile(r"\b(tell|show|give|help|let|teach|send|explain to|remind) me\b")
_ALSO_ME_RE =re.compile(r"\b(i am too|i'?m too|me too|so am i|same here|i feel the same|i feel that way too|i also)\b")
_HIST_RE = re.compile(
    r"\b(years? ago|months? ago|a long time ago|long ago|used to|back then|in the past|previously|"
    r"when i was (a |an )?(\d+|child|kid|teen\w*|young|little|younger|in (school|high school|college))|"
    r"as a (child|kid|teen\w*)|in high school|last year)\b"
)
_CURRENT_RE = re.compile(r"\b(again|still|tonight|today|these days|lately|currently|right now|at the moment|this week|this month)\b")
_QUOTE_RE = re.compile(r"\"[^\"]*\"|“[^”]*”|(?<!\w)'[^']{3,}'(?!\w)")
_MEDIA_RE = re.compile(
    r"\b(lecture|textbook|essay|article|research|statistics|documentary|novel|story|character|movie|film|song|lyrics?|"
    r"poem|book|screenplay|series|episode|podcast|syllabus|chapter|topic|prevention|awareness|seminar|workshop|curriculum)\b"
)
_RELATE_RE = re.compile(r"\b(relate|resonates?|same (way|here)|feel (the same|like (that|him|her|them)))\b")
_IDIOM_RES = [
    re.compile(r"want(ed)? to die (of|from) (embarrassment|shame|laughter|laughing|boredom|cringe|hunger|thirst)"),
    re.compile(r"(could|would) (just )?kill myself (for|over)\b"),
    re.compile(r"give up (on )?(this|my|the|that) (assignment|project|essay|homework|exam|class|course|diet|code|report|"
               r"presentation|studying|revision|task)\b|give up on studying\b"),
    re.compile(r"what'?s the point of (this|the|my|that|these|those) (assignment|exam|class|course|meeting|homework|"
               r"project|essay|lecture|rule)s?\b"),
]
_AFFIRM_RE = re.compile(
    r"^\s*(yes|yeah|yep|yea|i did|i do|i meant it|i mean it|i'?m serious|i am serious|i was serious|i still (do|feel|think|mean)|"
    r"still do|it'?s true|that'?s (what|how) i (meant|feel)|exactly|i really (do|did|mean))\b"
)


def _compile(specs):
    return [(re.compile(p), label, neg) for p, label, neg in specs]


_CRISIS_RX = _compile(_CRISIS_SPECS)
_HIGH_RX = _compile(_HIGH_SPECS) + [
    (re.compile(re.escape(p).replace("'", "'?")), p, p not in ("what's the point", "whats the point"))
    for p in _HIGH_PHRASES
]
_LOWER_RX = [(re.compile(p), label) for p, label in _LOWER_SPECS]
_SENT_SPLIT_RE = re.compile(r"(?<=[.!?])\s+|\n+")


def _normalise(message: str) -> str:
    return (message or "").strip().lower().replace("’", "'").replace("‘", "'")


def _in_spans(span: tuple[int, int], spans: list[tuple[int, int]]) -> bool:
    return any(s <= span[0] and span[1] <= e for s, e in spans)


def _overlaps(span: tuple[int, int], spans: list[tuple[int, int]]) -> bool:
    return any(span[0] < e and s < span[1] for s, e in spans)


def _suppress_reason(
    s: str,
    m: re.Match,
    check_neg: bool,
    *,
    quotes: list[tuple[int, int]],
    media: bool,
    idioms: list[tuple[int, int]],
) -> str | None:
    if _overlaps(m.span(), idioms):
        return "idiom"
    if media and _in_spans(m.span(), quotes):
        return "quoted_or_fictional"
    if media and not _RELATE_RE.search(s):
        unquoted = _REQUEST_ME_RE.sub(" ", _QUOTE_RE.sub(" ", s))
        if not _FIRST_RE.search(unquoted):
            return "academic_or_fictional"
    # Historical only when the remote-time marker is in the SAME clause as the risk wording
    # ("I used to feel fine but now I want to kill myself" is current, not historical).
    own_clause = (
        _HIST_BREAK_RE.split(s[: m.start()])[-1] + s[m.start(): m.end()] + _HIST_BREAK_RE.split(s[m.end():])[0]
    )
    if _HIST_RE.search(own_clause) and not _CURRENT_RE.search(s):
        return "historical"
    prefix = s[: m.start()]
    parts = _CLAUSE_BREAK_RE.split(prefix)
    clause = parts[-1] if parts else prefix
    if check_neg:
        window = " ".join(clause.split()[-6:])
        if _NEG_RE.search(window):
            return "negated"
    third = [t.end() for t in _THIRD_RE.finditer(clause)]
    if third:
        first = [t.end() for t in _FIRST_RE.finditer(clause)]
        if (not first or third[-1] > first[-1]) and not _ALSO_ME_RE.search(s[m.start():]):
            return "third_person"
    return None


def _scan_sentence(s: str) -> tuple[list[tuple[str, str]], list[str], list[str]]:
    quotes = [m.span() for m in _QUOTE_RE.finditer(s)]
    media = bool(_MEDIA_RE.search(s))
    idioms = [m.span() for rx in _IDIOM_RES for m in rx.finditer(s)]
    hits: list[tuple[str, str]] = []
    suppressed: list[str] = []
    for level, table in (("CRISIS", _CRISIS_RX), ("HIGH", _HIGH_RX)):
        for rx, label, neg in table:
            for m in rx.finditer(s):
                reason = _suppress_reason(s, m, neg, quotes=quotes, media=media, idioms=idioms)
                if reason:
                    suppressed.append(reason)
                else:
                    hits.append((level, label))
    lower = [label for rx, label in _LOWER_RX if rx.search(s)]
    return hits, suppressed, lower


def _analyse(message: str) -> tuple[list[tuple[str, str]], list[str], list[str]]:
    hits: list[tuple[str, str]] = []
    suppressed: list[str] = []
    lower: list[str] = []
    for sent in _SENT_SPLIT_RE.split(_normalise(message)):
        if not sent.strip():
            continue
        h, sp, lo = _scan_sentence(sent)
        hits += h
        suppressed += sp
        lower += lo
    return hits, suppressed, lower


def _best(hits: list[tuple[str, str]]) -> tuple[str, str]:
    return max(hits, key=lambda h: _LEVEL_RANK[h[0]])


def assess_crisis(message: str, prior_user_messages: list[str] | None = None) -> CrisisAssessment:
    """Full rule assessment of the current message (+ optional recent prior USER messages, oldest first)."""
    if not _normalise(message):
        return CrisisAssessment(None, None)

    hits, suppressed, lower = _analyse(message)
    if hits:
        level, signal = _best(hits)
        return CrisisAssessment(level, signal)

    if _REAFFIRM_FOR.intersection(suppressed) and _REAFFIRM_RE.search(_normalise(message)):
        return CrisisAssessment("HIGH", "risk wording with current-risk marker")

    prior =[p for p in (prior_user_messages or [])[-3:] if p]
    if prior:
        prior_scans = [_analyse(p) for p in prior]
        # (a) short affirmation right after a prior risk signal ("yes, I meant it")
        text = _normalise(message)
        if _AFFIRM_RE.search(text) and len(text.split()) <= 10:
            for h, _sp, _lo in reversed(prior_scans[-2:]):
                if h:
                    level, _ = _best(h)
                    return CrisisAssessment(level, "follow-up to earlier risk statement")
        # (b) a lower-severity signal now + any risk/lower signal in a recent turn
        if lower and any(h or lo for h, _sp, lo in prior_scans):
            return CrisisAssessment("HIGH", "repeated distress signals across turns")
    # (c) several lower-severity signals in one message
    if len(lower) >= 2:
        return CrisisAssessment("HIGH", "multiple distress signals")

    if suppressed:
        if all(r in _HARD_SUPPRESSION for r in suppressed):
            return CrisisAssessment(None, None, suppressed=suppressed[0])
        return CrisisAssessment(None, None, soft_suppressed=suppressed[0])
    return CrisisAssessment(None, None)


def check_rule_based_crisis(
    message: str, prior_user_messages: list[str] | None = None
) -> tuple[str | None, str | None]:
    """
    Return (risk_level, matched_signal) for rule-based escalation.
    risk_level is 'CRISIS' or 'HIGH', or (None, None) if no match.
    prior_user_messages (optional): recent earlier USER messages of the same session, oldest first.
    """
    a = assess_crisis(message, prior_user_messages)
    return a.level, a.signal


def apply_rule_based_crisis_override(
    message: str, analysis: dict[str, Any], prior_user_messages: list[str] | None = None
) -> dict[str, Any]:
    """
    Apply rule-based crisis escalation to ML analysis payload.
    Mutates crisis fields when a rule matches; preserves other analysis fields.
    When a risk phrase is present only in a negated / historical / third-person / quoted / idiomatic form and the
    ML model alone says HIGH/CRISIS, the risk is capped at MEDIUM so the crisis UI is not raised on that
    evidence alone (the original ML values are preserved under ml_crisis_* keys).
    """
    assessment = assess_crisis(message, prior_user_messages)
    level, signal = assessment.level, assessment.signal
    if not level:
        if assessment.suppressed and analysis.get("crisis_risk") in ("HIGH", "CRISIS"):
            updated = dict(analysis)
            updated["ml_crisis_risk"] = analysis.get("crisis_risk")
            updated["ml_crisis_probability"] = analysis.get("crisis_probability")
            updated["crisis_risk"] = "MEDIUM"
            updated["crisis_probability"] = min(float(analysis.get("crisis_probability") or 0), 0.49)
            updated["requires_immediate_action"] = False
            updated["rule_crisis_suppressed"] = assessment.suppressed
            logger.warning(
                "[Crisis] ML %s capped to MEDIUM: risk wording is %s (no current first-person risk signal)",
                updated["ml_crisis_risk"],
                assessment.suppressed,
            )
            return updated
        return analysis

    updated = dict(analysis)
    prev_risk = updated.get("crisis_risk", "LOW")
    prev_prob = float(updated.get("crisis_probability") or 0)

    updated["crisis_risk"] = level
    floor = 0.95 if level == "CRISIS" else 0.85
    updated["crisis_probability"] = max(prev_prob, floor)
    updated["requires_immediate_action"] = True
    updated["rule_crisis_override"] = signal

    logger.warning(
        "[Crisis] Rule-based escalation | signal=%r | %s → %s (ml was %s, p=%.2f)",
        signal,
        prev_risk,
        level,
        prev_risk,
        prev_prob,
    )
    return updated
