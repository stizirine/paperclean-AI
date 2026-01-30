"""
Indices de lisibilité (Flesch-Kincaid, etc.).
Approximation syllabique pour français et anglais.
"""

import re


def _count_syllables_en(word: str) -> int:
    """Approximate syllable count for English words."""
    word = word.lower()
    if len(word) <= 3:
        return 1
    # Remove silent e
    word = re.sub(r"e$", "", word)
    # Count vowel groups
    vowels = re.findall(r"[aeiouy]+", word)
    return max(1, len(vowels))


def _count_syllables_fr(word: str) -> int:
    """Approximate syllable count for French words (vowel groups)."""
    word = word.lower()
    if len(word) <= 2:
        return 1
    # Consonant + vowel groups, treat 'e' muet at end
    word = re.sub(r"e\b", "", word)
    vowels = re.findall(r"[aàâäeéèêëiïîoôöuùûüy]+", word)
    return max(1, len(vowels))


def _count_syllables(word: str, lang: str = "fr") -> int:
    if lang == "en":
        return _count_syllables_en(word)
    return _count_syllables_fr(word)


def flesch_reading_ease(text: str, lang: str = "fr") -> float | None:
    """
    Flesch Reading Ease score.
    Formule (FR adaptée) : 207 - 1.015 * (mots/phrases) - 73.6 * (syllabes/mots).
    Retourne un score typiquement entre 0 et 100 (plus haut = plus lisible).
    """
    if not text or not text.strip():
        return None
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    words = [w for s in sentences for w in re.findall(r"\b\w+\b", s)]
    if not sentences or not words:
        return None
    num_sentences = len(sentences)
    num_words = len(words)
    num_syllables = sum(_count_syllables(w, lang) for w in words)
    # Flesch pour français (adaptation)
    score = 207 - 1.015 * (num_words / num_sentences) - 73.6 * (num_syllables / num_words)
    return round(max(0, min(100, score)), 1)


def flesch_kincaid_grade_level(text: str, lang: str = "fr") -> float | None:
    """
    Flesch-Kincaid Grade Level (niveau scolaire US).
    0.39 * (mots/phrases) + 11.8 * (syllabes/mots) - 15.59.
    Plus haut = texte plus difficile.
    """
    if not text or not text.strip():
        return None
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    words = [w for s in sentences for w in re.findall(r"\b\w+\b", s)]
    if not sentences or not words:
        return None
    num_sentences = len(sentences)
    num_words = len(words)
    num_syllables = sum(_count_syllables(w, lang) for w in words)
    grade = (
        0.39 * (num_words / num_sentences)
        + 11.8 * (num_syllables / num_words)
        - 15.59
    )
    return round(max(0, min(20, grade)), 1)


def compute_readability(text: str, lang: str = "fr") -> dict:
    """
    Retourne un dictionnaire avec flesch_reading_ease et grade_level.
    """
    out = {}
    flesch = flesch_reading_ease(text, lang)
    if flesch is not None:
        out["flesch_reading_ease"] = flesch
    grade = flesch_kincaid_grade_level(text, lang)
    if grade is not None:
        out["grade_level"] = grade
    return out
