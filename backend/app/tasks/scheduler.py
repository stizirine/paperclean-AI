"""
Scheduler pour les tâches périodiques (reset quotas mensuel, etc.)
"""
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import logging

from app.services.quota_reset_service import reset_monthly_quotas

logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler()


def start_scheduler():
    """Démarre le scheduler avec les tâches configurées."""
    # Reset mensuel des quotas le 1er de chaque mois à 00:00
    scheduler.add_job(
        reset_monthly_quotas,
        trigger=CronTrigger(day=1, hour=0, minute=0),  # 1er du mois à minuit
        id="reset_monthly_quotas",
        name="Réinitialisation mensuelle des quotas",
        replace_existing=True,
    )

    scheduler.start()
    logger.info("Scheduler démarré - Reset mensuel des quotas configuré")


def shutdown_scheduler():
    """Arrête le scheduler proprement."""
    scheduler.shutdown()
    logger.info("Scheduler arrêté")
