from datetime import datetime, timedelta
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.humanization import Humanization
from app.models.subscription import Subscription


def get_dashboard_stats(
    db: Session, user_id: str
) -> dict:
    """
    Calcule les statistiques du dashboard pour un utilisateur.

    Returns:
        dict avec total_words, total_conversions, this_month_words, chart_data
    """
    # Total de mots humanisés (tous temps confondus)
    total_words_result = (
        db.query(func.sum(Humanization.word_count_original))
        .filter(
            Humanization.user_id == user_id,
            Humanization.is_deleted == False,
        )
        .scalar()
    )
    total_words = int(total_words_result) if total_words_result else 0

    # Total de conversions
    total_conversions = (
        db.query(func.count(Humanization.id))
        .filter(
            Humanization.user_id == user_id,
            Humanization.is_deleted == False,
        )
        .scalar()
    )

    # Mots utilisés ce mois-ci (depuis subscription)
    subscription = (
        db.query(Subscription)
        .filter(Subscription.user_id == user_id)
        .first()
    )
    this_month_words = (
        subscription.words_used_current_month if subscription else 0
    )

    # Données pour le graphique (30 derniers jours)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    daily_stats = (
        db.query(
            func.date(Humanization.created_at).label("date"),
            func.sum(Humanization.word_count_original).label("words"),
        )
        .filter(
            Humanization.user_id == user_id,
            Humanization.is_deleted == False,
            Humanization.created_at >= thirty_days_ago,
        )
        .group_by(func.date(Humanization.created_at))
        .order_by(func.date(Humanization.created_at))
        .all()
    )

    chart_data = [
        {"date": stat.date.isoformat(), "words": int(stat.words)}
        for stat in daily_stats
    ]

    return {
        "total_words": total_words,
        "total_conversions": total_conversions,
        "this_month_words": this_month_words,
        "chart_data": chart_data,
        "average_processing_time_ms": None,  # Optionnel: à calculer si métriques disponibles
    }
