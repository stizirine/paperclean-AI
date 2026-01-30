import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IconName, Theme } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import {
  DocumentAiSuggestions,
  DocumentReport,
  type DocumentReportIssue,
} from '@features/documents/services/documents.service';
import { DocxExportService } from '@features/documents/services/docx-export.service';
import { PdfExportService, type PdfTheme } from '@features/documents/services/pdf-export.service';
import { DocumentsStore } from '@features/documents/store/documents.store';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CardComponent } from '@shared/components/card/card.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { SnackbarService } from '@shared/services/snackbar.service';
import { DocumentsService } from '@features/documents/services/documents.service';

export type ContentSegment =
  | { kind: 'normal'; text: string }
  | { kind: 'issue'; text: string; issue: DocumentReportIssue; issueIndex: number };

@Component({
  selector: 'app-report',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslocoModule,
    CardComponent,
    ButtonComponent,
    AlertComponent,
    ModalComponent,
    IconComponent,
  ],
  templateUrl: './report.component.html',
  styleUrl: './report.component.scss',
})
export class ReportComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private documentsStore = inject(DocumentsStore);
  private documentsService = inject(DocumentsService);
  private pdfExportService = inject(PdfExportService);
  private docxExportService = inject(DocxExportService);
  private appStore = inject(AppStore);
  private snackbar = inject(SnackbarService);
  private transloco = inject(TranslocoService);

  loading = this.documentsStore.reportLoading;
  report = this.documentsStore.reportData;
  error = this.documentsStore.reportError;
  exportModalOpen = signal(false);
  /** Editable content for inline editor; synced from report when report loads */
  editableContent = signal<string>('');
  /** Issues with offsets adjusted after applies */
  remainingIssues = signal<DocumentReportIssue[]>([]);
  /** Index in remainingIssues of the selected issue (for apply panel) */
  selectedIssueIndex = signal<number | null>(null);
  /** IA suggestions for the whole document */
  aiSuggestions = signal<DocumentAiSuggestions | null>(null);
  aiSuggestionsLoading = signal(false);
  aiSuggestionsError = signal<string | null>(null);
  IconName = IconName;
  getScoreColor = (score: number) => this.documentsStore.getScoreColor(score);
  /** Document id from route (e.g. for compare link and AI suggestions). */
  get documentId(): string | null {
    return this.route.snapshot.paramMap.get('id');
  }

  /** Segments for inline editor: normal text and issue spans */
  segments = computed<ContentSegment[]>(() => {
    const content = this.editableContent();
    const issuesList = this.remainingIssues();
    const withIndex = issuesList.map((issue, i) => ({ issue, i })).sort((a, b) => a.issue.offset - b.issue.offset);
    if (!content || withIndex.length === 0) {
      return content ? [{ kind: 'normal', text: content }] : [];
    }
    const out: ContentSegment[] = [];
    let pos = 0;
    withIndex.forEach(({ issue, i }) => {
      if (issue.offset > pos) {
        out.push({ kind: 'normal', text: content.slice(pos, issue.offset) });
      }
      const end = issue.offset + issue.length;
      if (end <= content.length) {
        out.push({
          kind: 'issue',
          text: content.slice(issue.offset, end),
          issue,
          issueIndex: i,
        });
      }
      pos = end;
    });
    if (pos < content.length) {
      out.push({ kind: 'normal', text: content.slice(pos) });
    }
    return out;
  });

  constructor() {
    effect(() => {
      const r = this.report();
      if (r) {
        this.editableContent.set(r.content);
        this.remainingIssues.set([...r.issues]);
      }
    });
  }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.documentsStore.loadReport(id);
    } else {
      this.documentsStore.setReportError('documents.errors.missingId');
    }
  }

  generateAiSuggestions() {
    const id = this.documentId;
    const r = this.report();
    if (!id || !r || this.aiSuggestionsLoading()) return;
    this.aiSuggestionsLoading.set(true);
    this.aiSuggestionsError.set(null);
    this.documentsService.getAiSuggestions(id).subscribe({
      next: (res) => {
        this.aiSuggestions.set(res);
        this.aiSuggestionsLoading.set(false);
      },
      error: () => {
        this.aiSuggestionsError.set('documents.results.aiSuggestionsError');
        this.aiSuggestionsLoading.set(false);
      },
    });
  }

  exportReport() {
    this.exportModalOpen.set(true);
  }

  /** Current report for export (uses editable content and remaining issues when modified) */
  private reportForExport(): DocumentReport | null {
    const r = this.report();
    if (!r) return null;
    const content = this.editableContent();
    const issues = this.remainingIssues();
    if (content !== r.content || issues.length !== r.issues.length) {
      return { ...r, content, issues };
    }
    return r;
  }

  exportAsPdf() {
    const reportData = this.reportForExport();
    if (!reportData) return;

    const theme = this.appStore.theme() === Theme.Dark ? ('dark' as PdfTheme) : ('light' as PdfTheme);
    this.pdfExportService.generateReportPdf(reportData, { theme });
    this.exportModalOpen.set(false);
  }

  exportAsDocx() {
    const reportData = this.reportForExport();
    if (!reportData) return;

    this.docxExportService.generateReportDocx(reportData);
    this.exportModalOpen.set(false);
  }

  selectIssue(issueIndex: number) {
    this.selectedIssueIndex.set(issueIndex);
  }

  /** Apply suggestion for issue at given index (e.g. from issues list). */
  applySuggestionAt(issueIndex: number) {
    this.selectedIssueIndex.set(issueIndex);
    this.applySuggestion();
  }

  applySuggestion() {
    const idx = this.selectedIssueIndex();
    if (idx == null) return;
    const issues = this.remainingIssues();
    const issue = issues[idx];
    if (!issue?.suggestion) return;
    const content = this.editableContent();
    const before = content.slice(0, issue.offset);
    const after = content.slice(issue.offset + issue.length);
    const newContent = before + issue.suggestion + after;
    const delta = issue.suggestion.length - issue.length;
    const newIssues = issues
      .map((iss, i) => {
        if (i === idx) return null;
        const newOffset = iss.offset > issue.offset ? iss.offset + delta : iss.offset;
        return { ...iss, offset: newOffset };
      })
      .filter((x): x is DocumentReportIssue => x != null);
    this.editableContent.set(newContent);
    this.remainingIssues.set(newIssues);
    this.selectedIssueIndex.set(null);
    this.snackbar.show(this.transloco.translate('documents.results.applied'));
  }

  async copyToClipboard() {
    const reportData = this.reportForExport();
    if (!reportData) return;

    const content = this.generateReportText(reportData);

    try {
      await navigator.clipboard.writeText(content);
      this.exportModalOpen.set(false);
      this.snackbar.show(this.transloco.translate('common.success'));
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
      this.snackbar.show(this.transloco.translate('common.error'));
    }
  }

  private generateReportText(reportData: any): string {
    const t = this.transloco.translate.bind(this.transloco);
    let text = `${t('documents.results.copyReportTitle')}\n`;
    text += `================\n\n`;
    text += `${t('documents.results.copyDocumentLabel')}: ${reportData.filename}\n`;
    text += `${t('documents.results.copyDateLabel')}: ${new Date(reportData.created_at).toLocaleDateString()}\n\n`;

    text += `${t('documents.results.copyScoresTitle')}\n`;
    text += `------\n`;
    text += `${t('documents.results.grammar')}: ${reportData.scores.grammar}%\n`;
    text += `${t('documents.results.plagiarism')}: ${reportData.scores.plagiarism}%\n\n`;

    if (reportData.issues?.length > 0) {
      text += `${t('documents.results.copyIssuesTitle')} (${reportData.issues.length})\n`;
      text += `------------------\n`;
      reportData.issues.forEach((issue: any, index: number) => {
        text += `\n${index + 1}. ${issue.type.toUpperCase()}\n`;
        text += `   ${t('documents.export.messageLabel')}: ${issue.message}\n`;
        if (issue.suggestion) {
          text += `   ${t('documents.export.suggestionLabel')}: ${issue.suggestion}\n`;
        }
        text += `   ${t('documents.results.copyPositionLabel')}: ${issue.offset}-${issue.offset + issue.length}\n`;
      });
      text += `\n`;
    }

    text += `\n${t('documents.results.copyContentTitle')}\n`;
    text += `-------------------\n`;
    text += reportData.content;

    return text;
  }

  private downloadAsFile(content: string, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}
