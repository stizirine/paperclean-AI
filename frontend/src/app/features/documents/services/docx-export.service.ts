import { Injectable, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import {
    Document,
    HeadingLevel,
    Packer,
    Paragraph,
    Table,
    TableCell,
    TableRow,
    TextRun,
} from 'docx';
import { DocumentReport } from './documents.service';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

@Injectable({
  providedIn: 'root',
})
export class DocxExportService {
  private readonly transloco = inject(TranslocoService);

  generateReportDocx(report: DocumentReport): void {
    const t = this.transloco;
    const reportTitle = t.translate('documents.export.reportTitle');
    const docLabel = t.translate('documents.export.documentLabel');
    const docNoName = t.translate('documents.export.withoutName');
    const dateLabel = t.translate('documents.export.dateLabel');
    const qualityScores = t.translate('documents.export.qualityScores');
    const grammarLabel = t.translate('documents.results.grammar');
    const plagiarismLabel = t.translate('documents.results.plagiarism');
    const readabilityTitle = t.translate('documents.export.readabilityTitle');
    const fleschLabel = t.translate('documents.export.fleschLabel');
    const gradeLevelLabel = t.translate('documents.export.gradeLevelLabel');
    const issuesCount = t.translate('documents.export.issuesCount');
    const typeLabel = t.translate('documents.export.typeLabel');
    const messageLabel = t.translate('documents.export.messageLabel');
    const suggestionLabel = t.translate('documents.export.suggestionLabel');
    const positionLabel = t.translate('documents.export.positionLabel');
    const contentTitle = t.translate('documents.export.contentTitle');
    const appName = t.translate('documents.export.appName');
    const locale = t.getActiveLang()?.startsWith('fr') ? 'fr-FR' : 'en';

    const children: (Paragraph | Table)[] = [];

    children.push(
      new Paragraph({
        text: reportTitle,
        heading: HeadingLevel.TITLE,
        spacing: { after: 400 },
      })
    );

    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${docLabel} : `, bold: true }),
          new TextRun(report.filename || docNoName),
        ],
        spacing: { after: 200 },
      })
    );

    const dateStr = report.created_at
      ? new Date(report.created_at).toLocaleDateString(locale)
      : new Date().toLocaleDateString(locale);
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${dateLabel} : `, bold: true }),
          new TextRun(dateStr),
        ],
        spacing: { after: 400 },
      })
    );

    children.push(
      new Paragraph({
        text: qualityScores,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 },
      })
    );

    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${grammarLabel} : `, bold: true }),
          new TextRun(`${report.scores.grammar}%`),
        ],
        spacing: { after: 100 },
      })
    );

    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${plagiarismLabel} : `, bold: true }),
          new TextRun(`${report.scores.plagiarism}%`),
        ],
        spacing: { after: 400 },
      })
    );

    if (report.readability && (report.readability.flesch_reading_ease != null || report.readability.grade_level != null)) {
      children.push(
        new Paragraph({
          text: readabilityTitle,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 400, after: 200 },
        })
      );
      if (report.readability.flesch_reading_ease != null) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${fleschLabel} : `, bold: true }),
              new TextRun(String(report.readability.flesch_reading_ease)),
            ],
            spacing: { after: 100 },
          })
        );
      }
      if (report.readability.grade_level != null) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${gradeLevelLabel} : `, bold: true }),
              new TextRun(String(report.readability.grade_level)),
            ],
            spacing: { after: 400 },
          })
        );
      }
    }

    if (report.issues && report.issues.length > 0) {
      children.push(
        new Paragraph({
          text: `${issuesCount} (${report.issues.length})`,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 400, after: 200 },
        })
      );

      const headerRow = new TableRow({
        children: [
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '#', bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: typeLabel, bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: messageLabel, bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: suggestionLabel, bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: positionLabel, bold: true })] })] }),
        ],
        tableHeader: true,
      });

      const dataRows = report.issues.map(
        (issue, index) =>
          new TableRow({
            children: [
              new TableCell({ children: [new Paragraph(String(index + 1))] }),
              new TableCell({ children: [new Paragraph(issue.type.toUpperCase())] }),
              new TableCell({ children: [new Paragraph(issue.message || '-')] }),
              new TableCell({ children: [new Paragraph(issue.suggestion || '-')] }),
              new TableCell({
                children: [
                  new Paragraph(`${issue.offset}-${issue.offset + issue.length}`),
                ],
              }),
            ],
          })
      );

      children.push(
        new Table({
          rows: [headerRow, ...dataRows],
          width: { size: 100, type: 'pct' },
        })
      );

      children.push(
        new Paragraph({
          text: '',
          spacing: { after: 400 },
        })
      );
    }

    children.push(
      new Paragraph({
        text: contentTitle,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 },
      })
    );

    children.push(
      new Paragraph({
        text: report.content || '',
        spacing: { after: 200 },
      })
    );

    const doc = new Document({
      title: `${reportTitle} - ${report.filename || report.document_id}`,
      creator: appName,
      description: `${reportTitle} ${appName}`,
      sections: [
        {
          properties: {},
          children,
        },
      ],
    });

    Packer.toBlob(doc).then((blob) => {
      downloadBlob(blob, `paperclean-report-${report.document_id}.docx`);
    });
  }
}
