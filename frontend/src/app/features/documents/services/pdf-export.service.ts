import { Injectable, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DocumentReport } from './documents.service';

export type PdfTheme = 'light' | 'dark';

export interface PdfExportOptions {
  theme?: PdfTheme;
  title?: string;
  author?: string;
  includeBranding?: boolean;
}

const MARGIN = 20;
const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;
const FOOTER_HEIGHT = 25;

@Injectable({
  providedIn: 'root',
})
export class PdfExportService {
  private readonly transloco = inject(TranslocoService);

  private readonly lightColors = {
    primary: [2, 132, 199] as [number, number, number],
    success: [16, 185, 129] as [number, number, number],
    warning: [245, 158, 11] as [number, number, number],
    danger: [239, 68, 68] as [number, number, number],
    text: [31, 41, 55] as [number, number, number],
    textMuted: [107, 114, 128] as [number, number, number],
    border: [229, 231, 235] as [number, number, number],
  };

  private readonly darkColors = {
    primary: [56, 189, 248] as [number, number, number],
    success: [52, 211, 153] as [number, number, number],
    warning: [251, 191, 36] as [number, number, number],
    danger: [248, 113, 113] as [number, number, number],
    text: [243, 244, 246] as [number, number, number],
    textMuted: [156, 163, 175] as [number, number, number],
    border: [75, 85, 99] as [number, number, number],
  };

  generateReportPdf(report: DocumentReport, options: PdfExportOptions = {}): void {
    const theme = options.theme ?? 'light';
    const colors = theme === 'dark' ? this.darkColors : this.lightColors;
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const reportTitle = this.transloco.translate('documents.export.reportTitle');
    const appName = this.transloco.translate('documents.export.appName');
    doc.setProperties({
      title: options.title ?? `${reportTitle} - ${report.filename || report.document_id}`,
      author: options.author ?? appName,
      creator: appName,
    });

    let yPosition = MARGIN;

    yPosition = this.addHeader(doc, report, yPosition, colors, options);
    yPosition = this.addDocumentInfo(doc, report, yPosition, colors);
    yPosition = this.addScoresSection(doc, report, yPosition, colors);

    if (report.readability && (report.readability.flesch_reading_ease != null || report.readability.grade_level != null)) {
      yPosition = this.addReadabilitySection(doc, report, yPosition, colors);
    }

    if (report.issues && report.issues.length > 0) {
      yPosition = this.addIssuesTable(doc, report, yPosition, colors);
    }

    doc.addPage();
    this.addContentSection(doc, report, colors);

    this.addFooter(doc, report, colors, options);

    doc.save(`paperclean-report-${report.document_id}.pdf`);
  }

  private addHeader(
    doc: jsPDF,
    report: DocumentReport,
    y: number,
    colors: typeof this.lightColors,
    options: PdfExportOptions
  ): number {
    if (options.includeBranding !== false) {
      doc.setFontSize(24);
      doc.setTextColor(...colors.primary);
      doc.text(this.transloco.translate('documents.export.appName'), MARGIN, y);
      y += 10;
    }
    doc.setFontSize(16);
    doc.setTextColor(...colors.text);
    doc.text(this.transloco.translate('documents.export.reportTitlePdf'), MARGIN, y);

    y += 15;
    doc.setDrawColor(...colors.border);
    doc.setLineWidth(0.5);
    doc.line(MARGIN, y, PAGE_WIDTH_MM - MARGIN, y);

    return y + 10;
  }

  private addDocumentInfo(
    doc: jsPDF,
    report: DocumentReport,
    y: number,
    colors: typeof this.lightColors
  ): number {
    doc.setFontSize(10);
    doc.setTextColor(...colors.text);

    doc.setFont('helvetica', 'bold');
    doc.text(`${this.transloco.translate('documents.export.documentLabel')} :`, MARGIN, y);
    doc.setFont('helvetica', 'normal');
    doc.text(report.filename || this.transloco.translate('documents.export.documentNoName'), 50, y);

    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.text(`${this.transloco.translate('documents.export.dateLabel')} :`, MARGIN, y);
    doc.setFont('helvetica', 'normal');
    const date = report.created_at ? new Date(report.created_at) : new Date();
    const locale = this.transloco.getActiveLang()?.startsWith('fr') ? 'fr-FR' : 'en';
    const dateStr = isNaN(date.getTime()) ? new Date().toLocaleDateString(locale) : date.toLocaleDateString(locale);
    doc.text(dateStr, 50, y);

    return y + 15;
  }

  private addScoresSection(
    doc: jsPDF,
    report: DocumentReport,
    y: number,
    colors: typeof this.lightColors
  ): number {
    doc.setFontSize(14);
    doc.setTextColor(...colors.text);
    doc.setFont('helvetica', 'bold');
    doc.text(this.transloco.translate('documents.export.qualityScores'), MARGIN, y);

    y += 10;

    const scores = [
      {
        label: this.transloco.translate('documents.results.grammar'),
        value: report.scores.grammar,
        color: this.getScoreColor(report.scores.grammar, colors),
      },
      {
        label: this.transloco.translate('documents.results.plagiarism'),
        value: report.scores.plagiarism,
        color: this.getPlagiarismColor(report.scores.plagiarism, colors),
      },
    ];

    const cardWidth = 50;
    const cardHeight = 30;
    const spacing = 10;

    scores.forEach((score, index) => {
      const x = MARGIN + index * (cardWidth + spacing);

      doc.setFillColor(...score.color);
      doc.roundedRect(x, y, cardWidth, cardHeight, 3, 3, 'F');

      doc.setFontSize(20);
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text(`${score.value}%`, x + cardWidth / 2, y + 15, { align: 'center' });

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(score.label, x + cardWidth / 2, y + 23, { align: 'center' });
    });

    return y + cardHeight + 15;
  }

  private addReadabilitySection(
    doc: jsPDF,
    report: DocumentReport,
    y: number,
    colors: typeof this.lightColors
  ): number {
    const r = report.readability!;
    doc.setFontSize(14);
    doc.setTextColor(...colors.text);
    doc.setFont('helvetica', 'bold');
    doc.text(this.transloco.translate('documents.export.readabilityTitle'), MARGIN, y);
    y += 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    if (r.flesch_reading_ease != null) {
      doc.text(`${this.transloco.translate('documents.export.fleschLabel')} : ${r.flesch_reading_ease}`, MARGIN, y);
      y += 7;
    }
    if (r.grade_level != null) {
      doc.text(`${this.transloco.translate('documents.export.gradeLevelLabel')} : ${r.grade_level}`, MARGIN, y);
      y += 7;
    }
    return y + 10;
  }

  private addIssuesTable(
    doc: jsPDF,
    report: DocumentReport,
    y: number,
    colors: typeof this.lightColors
  ): number {
    doc.setFontSize(14);
    doc.setTextColor(...colors.text);
    doc.setFont('helvetica', 'bold');
    doc.text(`${this.transloco.translate('documents.export.issuesCount')} (${report.issues.length})`, MARGIN, y);

    y += 10;

    const noMsg = this.transloco.translate('documents.export.noMessage');
    const tableData = report.issues.map((issue, index) => [
      (index + 1).toString(),
      issue.type.toUpperCase(),
      issue.message || noMsg,
      issue.suggestion || '-',
      `${issue.offset}-${issue.offset + issue.length}`,
    ]);

    const typeL = this.transloco.translate('documents.export.typeLabel');
    const msgL = this.transloco.translate('documents.export.messageLabel');
    const sugL = this.transloco.translate('documents.export.suggestionLabel');
    const posL = this.transloco.translate('documents.export.positionLabel');
    autoTable(doc, {
      startY: y,
      head: [['#', typeL, msgL, sugL, posL]],
      body: tableData,
      theme: 'striped',
      headStyles: {
        fillColor: colors.primary,
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 9,
        cellPadding: 3,
      },
      columnStyles: {
        0: { cellWidth: 10 },
        1: { cellWidth: 25 },
        2: { cellWidth: 60 },
        3: { cellWidth: 60 },
        4: { cellWidth: 25 },
      },
      margin: { left: MARGIN, right: MARGIN },
    });

    return (doc as any).lastAutoTable.finalY + 15;
  }

  private addContentSection(
    doc: jsPDF,
    report: DocumentReport,
    colors: typeof this.lightColors
  ): void {
    let y = MARGIN;

    doc.setFontSize(14);
    doc.setTextColor(...colors.text);
    doc.setFont('helvetica', 'bold');
    doc.text(this.transloco.translate('documents.export.contentTitle'), MARGIN, y);

    y += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...colors.text);

    const pageHeight = doc.internal.pageSize.getHeight();
    const maxWidth = PAGE_WIDTH_MM - 2 * MARGIN;
    const lineHeight = 7;

    const lines = doc.splitTextToSize(report.content, maxWidth);

    lines.forEach((line: string) => {
      if (y + lineHeight > pageHeight - FOOTER_HEIGHT) {
        doc.addPage();
        y = MARGIN;
      }

      doc.text(line, MARGIN, y);
      y += lineHeight;
    });
  }

  private addFooter(
    doc: jsPDF,
    report: DocumentReport,
    colors: typeof this.lightColors,
    options: PdfExportOptions
  ): void {
    const pageCount = doc.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);

      const pageHeight = doc.internal.pageSize.getHeight();
      const pageWidth = doc.internal.pageSize.getWidth();

      doc.setDrawColor(...colors.border);
      doc.setLineWidth(0.5);
      doc.line(MARGIN, pageHeight - FOOTER_HEIGHT, pageWidth - MARGIN, pageHeight - FOOTER_HEIGHT);

      doc.setFontSize(9);
      doc.setTextColor(...colors.textMuted);
      const pageLabel = this.transloco.translate('documents.export.pageLabel');
      doc.text(`${pageLabel} ${i}/${pageCount}`, pageWidth / 2, pageHeight - 12, { align: 'center' });

      if (options.includeBranding !== false) {
        doc.text(`${this.transloco.translate('documents.export.appName')} - ${this.transloco.translate('documents.export.reportTitlePdf')}`, MARGIN, pageHeight - 12);
      }
      const locale = this.transloco.getActiveLang()?.startsWith('fr') ? 'fr-FR' : 'en';
      doc.text(
        new Date().toLocaleDateString(locale),
        pageWidth - MARGIN,
        pageHeight - 12,
        { align: 'right' }
      );
    }
  }

  private getScoreColor(score: number, colors: typeof this.lightColors): [number, number, number] {
    if (score >= 80) return colors.success;
    if (score >= 60) return colors.warning;
    return colors.danger;
  }

  private getPlagiarismColor(score: number, colors: typeof this.lightColors): [number, number, number] {
    if (score <= 10) return colors.success;
    if (score <= 30) return colors.warning;
    return colors.danger;
  }
}
