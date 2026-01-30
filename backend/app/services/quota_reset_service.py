"""
Service pour réinitialiser les quotas mensuels des utilisateurs.
À exécuter le 1er de chaque mois.
"""
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import update

from app.models.subscription import Subscription
from app.database.session import SessionLocal
import logging

logger = logging.getLogger(__name__)


def reset_monthly_quotas():
    """
    Réinitialise les quotas mensuels de tous les utilisateurs.
    Remet words_used_current_month à 0 pour toutes les subscriptions.
    """
    db: Session = SessionLocal()
    try:
        result = db.execute(
            update(Subscription).values(words_used_current_month=0)
        )
        db.commit()
        count = result.rowcount
        logger.info(f"Quotas mensuels réinitialisés pour {count} utilisateurs")
        return count
    except Exception as e:
        logger.error(f"Erreur lors de la réinitialisation des quotas: {e}")
        db.rollback()
        raise
    finally:
        db.close()
