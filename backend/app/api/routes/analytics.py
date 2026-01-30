from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.schemas.analytics import DashboardStats
from app.api.dependencies.auth import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.services import analytics_service

router = APIRouter(prefix="/api/v1/analytics", tags=["analytics"])


@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Récupère les statistiques du dashboard pour l'utilisateur connecté.

    Retourne:
    - **total_words**: Total de mots humanisés (tous temps confondus)
    - **total_conversions**: Nombre total d'humanisations
    - **this_month_words**: Mots utilisés ce mois-ci
    - **chart_data**: Données pour graphique (30 derniers jours)
    """
    stats = analytics_service.get_dashboard_stats(db, str(current_user.id))
    return DashboardStats(**stats)
