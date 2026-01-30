def count_words(text: str) -> int:
    """Compte le nombre de mots dans un texte."""
    return len(text.split())


def check_quota_exceeded(
    words_used: int, quota: int, new_words: int
) -> tuple[bool, str | None]:
    """
    Vérifie si l'ajout de new_words dépasse le quota.

    Returns:
        (is_exceeded, error_message)
    """
    if words_used + new_words > quota:
        return (
            True,
            f"Quota dépassé: {words_used}/{quota} mots utilisés. "
            f"Tu essaies d'ajouter {new_words} mots supplémentaires.",
        )
    return (False, None)
