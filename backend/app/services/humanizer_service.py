import time
import httpx
from sqlalchemy.orm import Session

from app.models.humanization import Humanization
from app.models.subscription import Subscription
from app.utils.settings import settings
from app.utils.quota import count_words, check_quota_exceeded


def get_humanization_prompt(text: str, level: str) -> str:
    """Génère le prompt selon le niveau de correction."""
    base_prompt = """Tu es un expert en rédaction qui transforme des textes générés par IA en contenu naturel et authentiquement humain. 
Ton objectif est de rendre le texte plus fluide, naturel et engageant, tout en préservant le sens et les informations importantes.
Réponds toujours dans la même langue que le texte fourni (ne change pas de langue).

Texte à humaniser:
{text}

Instructions selon le niveau:
"""

    if level == "grammaire":
        prompt = base_prompt + """- Corrige toutes les erreurs grammaticales et orthographiques
- Corrige la ponctuation et la syntaxe
- Maintiens le ton et le style global du texte original
- Ne change pas la structure générale ni le vocabulaire
- Assure-toi que le texte est grammaticalement correct"""
    elif level == "style":
        prompt = base_prompt + """- Corrige la grammaire et l'orthographe
- Améliore la fluidité, la clarté et le style
- Rends le texte plus conversationnel et naturel
- Réorganise légèrement les phrases si nécessaire pour améliorer la lisibilité
- Adapte le vocabulaire pour qu'il soit plus naturel et engageant
- Élimine les répétitions et les formulations maladroites"""
    elif level == "professionnel":
        prompt = base_prompt + """- Adopte un ton professionnel et poli, adapté au monde du travail
- Corrige la grammaire et l'orthographe
- Rends le texte clair, concis et structuré
- Utilise un vocabulaire professionnel sans être jargonneux
- Évite le trop conversationnel ; reste formel mais accessible
- Élimine les répétitions et renforce la clarté des idées"""
    else:  # academique
        prompt = base_prompt + """- Réécris complètement le texte avec une structure logique et académique
- Utilise un vocabulaire riche, varié et approprié au contexte
- Structure le texte de manière claire avec une introduction, développement et conclusion si applicable
- Rends le style formel mais fluide, adapté à un contexte académique ou professionnel
- Élimine toute trace de "style IA" (répétitions, phrases trop formelles ou artificielles)
- Assure-toi que le texte final est cohérent, bien structuré et agréable à lire
- Utilise des transitions appropriées entre les idées"""

    return prompt.format(text=text)


def humanize_text(
    db: Session,
    user_id: str,
    text: str,
    level: str,
) -> Humanization:
    """
    Humanise un texte via Ollama et enregistre le résultat.

    Raises:
        ValueError: Si le quota est dépassé ou si Ollama échoue
    """
    # 1. Récupérer la subscription de l'utilisateur
    subscription = (
        db.query(Subscription).filter(Subscription.user_id == user_id).first()
    )
    if not subscription:
        raise ValueError("Abonnement introuvable")

    # 2. Compter les mots du texte original
    word_count_original = count_words(text)

    # 3. Vérifier le quota
    is_exceeded, error_msg = check_quota_exceeded(
        subscription.words_used_current_month,
        subscription.monthly_word_quota,
        word_count_original,
    )
    if is_exceeded:
        raise ValueError(error_msg)

    # 4. Appeler Ollama
    start_time = time.time()
    try:
        prompt = get_humanization_prompt(text, level)
        
        with httpx.Client(timeout=120.0) as client:
            response = client.post(
                f"{settings.ollama_base_url}/api/chat",
                json={
                    "model": settings.ollama_model,
                    "messages": [
                        {
                            "role": "system",
                            "content": "Tu es un expert en rédaction qui humanise des textes générés par IA.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                    "stream": False,
                    "options": {
                        "temperature": 0.7,
                    },
                },
            )
            response.raise_for_status()
            result = response.json()
            humanized_text = result["message"]["content"].strip()
    except httpx.HTTPError as e:
        raise ValueError(f"Erreur de connexion Ollama: {str(e)}")
    except Exception as e:
        raise ValueError(f"Erreur Ollama: {str(e)}")

    processing_time_ms = int((time.time() - start_time) * 1000)

    # 5. Compter les mots du texte humanisé
    word_count_humanized = count_words(humanized_text)

    # 6. Créer l'enregistrement Humanization
    humanization = Humanization(
        user_id=user_id,
        original_text=text,
        humanized_text=humanized_text,
        level=level,
        word_count_original=word_count_original,
        word_count_humanized=word_count_humanized,
        processing_time_ms=processing_time_ms,
        model_used=settings.ollama_model,
    )
    db.add(humanization)

    # 7. Mettre à jour le quota
    subscription.words_used_current_month += word_count_original
    db.commit()
    db.refresh(humanization)

    return humanization
