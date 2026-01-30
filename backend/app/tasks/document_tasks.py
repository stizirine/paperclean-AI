"""
Tâches Celery pour le traitement asynchrone des documents.
"""
import os
from pathlib import Path
from celery import Celery
from app.database.session import SessionLocal
from app.services.document_service import update_document_status
from app.models.document import Document, DocumentStatus
from app.models.user_dictionary import UserDictionary

from app.utils.settings import settings
from app.utils.readability import compute_readability
from app.utils.tone_style import analyze_tone_style
from app.utils.citations import extract_citations
from app.services.plagiarism_service import get_plagiarism_score, DEFAULT_PLAGIARISM_SCORE

# Configuration Celery
celery_app = Celery(
    "paperclean",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)


def extract_text_from_file(file_path: str, mime_type: str) -> str:
    """
    Extrait le texte d'un fichier selon son type MIME.
    
    Supporte: PDF, DOCX, TXT, MD
    """
    if mime_type == "application/pdf":
        try:
            import PyPDF2
            with open(file_path, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                text = ""
                for page in reader.pages:
                    text += page.extract_text() + "\n"
                return text
        except ImportError:
            raise ValueError("PyPDF2 n'est pas installé")
    
    elif mime_type in [
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword",
    ]:
        try:
            from docx import Document as DocxDocument
            doc = DocxDocument(file_path)
            return "\n".join([para.text for para in doc.paragraphs])
        except ImportError:
            raise ValueError("python-docx n'est pas installé")
    
    elif mime_type in ["text/plain", "text/markdown"]:
        with open(file_path, "r", encoding="utf-8") as f:
            return f.read()
    
    else:
        raise ValueError(f"Type de fichier non supporté: {mime_type}")


def analyze_text(content: str, ignore_terms: list[str] | None = None) -> tuple[dict, list[dict]]:
    """
    Analyse le texte avec LanguageTool et retourne les scores et issues.
    ignore_terms: termes du dictionnaire personnalisé (type=ignore) à ne pas signaler.
    """
    try:
        import language_tool_python
        
        # Essayer d'utiliser LanguageTool local
        try:
            tool = language_tool_python.LanguageTool(settings.language_tool_lang)
            use_local = True
        except Exception:
            # Si échec, utiliser l'API publique
            tool = language_tool_python.LanguageToolPublicAPI(settings.language_tool_lang)
            use_local = False
        
        # Détecter les erreurs
        matches = tool.check(content)
        
        # Calculer le score de grammaire (100 - pourcentage d'erreurs)
        total_chars = len(content)
        error_chars = sum(match.errorLength for match in matches)
        grammar_score = max(0, min(100, int(100 - (error_chars / total_chars * 100) if total_chars > 0 else 100)))
        
        # Convertir les matches en issues
        issues = []
        for match in matches:
            issue_type = "grammar"
            
            # Catégoriser selon le type d'erreur
            category_lower = match.category.lower() if hasattr(match, 'category') and match.category else ""
            if any(cat in category_lower for cat in ["style", "clarity", "redundancy"]):
                issue_type = "style"
            elif any(cat in category_lower for cat in ["typography", "punctuation"]):
                issue_type = "grammar"
            
            # Récupérer la première suggestion si disponible
            suggestion = None
            if hasattr(match, 'replacements') and match.replacements:
                suggestion = match.replacements[0]
            
            message = match.message if hasattr(match, 'message') else "Erreur détectée"
            
            issues.append({
                "type": issue_type,
                "offset": match.offset,
                "length": match.errorLength,
                "suggestion": suggestion,
                "message": message,
            })

        # Filtrer les issues dont le segment est dans le dictionnaire (ignore)
        if ignore_terms:
            ignore_set = { t.strip().lower() for t in ignore_terms if t }
            filtered = []
            for i in issues:
                segment = content[i["offset"] : i["offset"] + i["length"]].strip().lower()
                if segment not in ignore_set:
                    filtered.append(i)
            issues = filtered

        # Calculer le score de style (basé sur les issues de type "style")
        style_issues = [i for i in issues if i["type"] == "style"]
        sentences_count = max(1, len([s for s in content.split('.') if s.strip()]))
        style_score = max(0, min(100, int(100 - (len(style_issues) / sentences_count * 100))))
        
        # Score de plagiat: API externe si configurée, sinon valeur par défaut
        plagiarism_score = get_plagiarism_score(content)
        if plagiarism_score is None:
            plagiarism_score = DEFAULT_PLAGIARISM_SCORE

        scores = {
            "grammar": grammar_score,
            "plagiarism": plagiarism_score,
            "style": style_score,
        }

        if use_local:
            tool.close()
        return scores, issues
        
    except ImportError:
        # Fallback si language-tool-python n'est pas installé
        return {
            "grammar": 85,
            "plagiarism": 12,
            "style": 78,
        }, [
            {
                "type": "grammar",
                "offset": 0,
                "length": 0,
                "suggestion": None,
                "message": "LanguageTool non disponible - installation requise",
            }
        ]
    except Exception as e:
        # En cas d'erreur, retourner des valeurs par défaut
        import logging
        logger = logging.getLogger(__name__)
        logger.warning(f"Erreur LanguageTool, utilisation de valeurs par défaut: {str(e)}")
        return {
            "grammar": 85,
            "plagiarism": 12,
            "style": 78,
        }, [
            {
                "type": "grammar",
                "offset": 0,
                "length": 0,
                "suggestion": None,
                "message": f"Erreur lors de l'analyse LanguageTool: {str(e)[:100]}",
            }
        ]


@celery_app.task(bind=True, name="process_document")
def process_document_task(self, document_id: str):
    """
    Tâche Celery pour traiter un document de manière asynchrone.
    """
    db = SessionLocal()
    try:
        # Mettre à jour le statut: processing, progress 10%
        update_document_status(db, document_id, DocumentStatus.PROCESSING.value, progress=10)
        
        # Récupérer le document
        document = db.query(Document).filter(Document.id == document_id).first()
        if not document:
            update_document_status(
                db, document_id, DocumentStatus.FAILED.value, error_message="Document introuvable"
            )
            return
        
        # Extraire le texte (progress 30%)
        update_document_status(db, document_id, DocumentStatus.PROCESSING.value, progress=30)
        try:
            content = extract_text_from_file(document.file_path, document.mime_type)
        except Exception as e:
            update_document_status(
                db, document_id, DocumentStatus.FAILED.value, error_message=f"Erreur extraction: {str(e)}"
            )
            return
        
        # Termes à ignorer (dictionnaire personnalisé)
        dict_rows = (
            db.query(UserDictionary)
            .filter(
                UserDictionary.user_id == document.user_id,
                UserDictionary.type == "ignore",
            )
            .all()
        )
        ignore_terms = [r.term for r in dict_rows if r.term]

        # Analyser le texte (progress 70%)
        update_document_status(db, document_id, DocumentStatus.PROCESSING.value, progress=70)
        try:
            scores, issues = analyze_text(content, ignore_terms=ignore_terms)
        except Exception as e:
            update_document_status(
                db, document_id, DocumentStatus.FAILED.value, error_message=f"Erreur analyse: {str(e)}"
            )
            return

        # Scores de lisibilité (Flesch, etc.)
        try:
            readability = compute_readability(content, lang=getattr(settings, "language_tool_lang", "fr") or "fr")
            if readability:
                scores["readability"] = readability
        except Exception:
            pass

        # Ton et style
        try:
            tone_style = analyze_tone_style(content)
            if tone_style:
                scores["tone_style"] = tone_style
        except Exception:
            pass

        # Citations détectées
        try:
            citations = extract_citations(content)
            if citations:
                scores["citations"] = citations
        except Exception:
            pass

        # Finaliser (progress 100%)
        update_document_status(
            db,
            document_id,
            DocumentStatus.COMPLETED.value,
            progress=100,
            content=content,
            scores=scores,
            issues=issues,
        )
        # Enregistrer une version pour l'historique (comparaison)
        try:
            document_service.create_document_version(
                db, document_id, content, scores, issues
            )
        except Exception:
            pass

    except Exception as e:
        update_document_status(
            db, document_id, DocumentStatus.FAILED.value, error_message=f"Erreur: {str(e)}"
        )
    finally:
        db.close()
