import {
  BaseDocument,
  DocumentBuffer,
  DocumentTypeDefinition,
  GenerateOptions,
  OutputFormat,
  Renderer,
  TemplateDefinition,
} from './types';

const documentTypes = new Map<string, DocumentTypeDefinition>();
const renderers = new Map<OutputFormat, Renderer>();
const templates = new Map<string, TemplateDefinition>();

export function registerDocumentType(def: DocumentTypeDefinition): void {
  documentTypes.set(def.docType, def);
}

export function registerRenderer(renderer: Renderer): void {
  renderers.set(renderer.format, renderer);
}

export function registerTemplate(template: TemplateDefinition): void {
  templates.set(template.id, template);
}

function getTemplateFromOptions(
  options: GenerateOptions
): TemplateDefinition | null {
  if (!options.template) return null;
  if (typeof options.template === 'string') {
    return templates.get(options.template) ?? null;
  }

  const byId = templates.get(options.template.id);
  if (byId) return byId;

  // простой поиск по docType, если id не найден
  if (options.template.docType) {
    for (const tmpl of templates.values()) {
      if (tmpl.docType === options.template.docType) {
        return tmpl;
      }
    }
  }

  return null;
}

function normalizeDoc(doc: BaseDocument, options: GenerateOptions): BaseDocument {
  const docType = options.docTypeOverride ?? doc.docType;
  return {
    ...doc,
    docType,
  };
}

function validateDoc(doc: BaseDocument): void {
  const def = documentTypes.get(doc.docType);
  if (!def) {
    return;
  }

  if (def.requiredFields) {
    for (const field of def.requiredFields) {
      if (doc[field] === undefined || doc[field] === null) {
        throw new Error(
          `Field "${String(field)}" is required for document type "${def.docType}".`
        );
      }
    }
  }

  if (typeof def.validate === 'function') {
    def.validate(doc);
  }
}

function simpleHtmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildFallbackHtml(doc: BaseDocument): string {
  const parts: string[] = [];

  if (doc.title) {
    parts.push(`<h1>${simpleHtmlEscape(doc.title)}</h1>`);
  }

  if (doc.to) {
    const recipients = Array.isArray(doc.to) ? doc.to : [doc.to];
    const toLines = recipients
      .map(
        (p) =>
          ([p.position, p.organization, p.name]
            .filter(Boolean) as string[])
            .map(simpleHtmlEscape)
            .join(', ')
      )
      .join('<br/>');
    parts.push(`<div style="text-align:right">${toLines}</div>`);
  }

  if (doc.from) {
    const senders = Array.isArray(doc.from) ? doc.from : [doc.from];
    const fromLines = senders
      .map(
        (p) =>
          ([p.position, p.organization, p.name]
            .filter(Boolean) as string[])
            .map(simpleHtmlEscape)
            .join(', ')
      )
      .join('<br/>');
    parts.push(`<div style="margin-top:16px;text-align:left">${fromLines}</div>`);
  }

  if (doc.date) {
    const date =
      doc.date instanceof Date ? doc.date.toISOString().slice(0, 10) : String(doc.date);
    parts.push(
      `<div style="margin-top:16px;text-align:right">${simpleHtmlEscape(
        date
      )}</div>`
    );
  }

  parts.push('<hr/>');

  if (typeof doc.body === 'string') {
    parts.push(`<p>${simpleHtmlEscape(doc.body)}</p>`);
  } else {
    for (const block of doc.body) {
      if (block.kind === 'heading') {
        const level = block.level ?? 2;
        parts.push(
          `<h${level}>${simpleHtmlEscape(block.text)}</h${level}>`
        );
      } else if (block.kind === 'list') {
        parts.push(
          `<ul><li>${simpleHtmlEscape(block.text)}</li></ul>`
        );
      } else {
        parts.push(`<p>${simpleHtmlEscape(block.text)}</p>`);
      }
    }
  }

  if (doc.signers && doc.signers.length > 0) {
    const lines = doc.signers
      .map((p) => ([p.position, p.name].filter(Boolean) as string[]).map(simpleHtmlEscape).join(' '))
      .join('<br/>');
    parts.push(
      `<div style="margin-top:32px;text-align:right">${lines}</div>`
    );
  }

  const bodyHtml = parts.join('\n');

  return `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <title>${simpleHtmlEscape(doc.title ?? doc.docType)}</title>
    <style>
      body {
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 14px;
        line-height: 1.5;
        margin: 40px;
      }
      h1, h2, h3, h4 {
        margin: 0 0 16px 0;
      }
      p {
        margin: 8px 0;
      }
    </style>
  </head>
  <body>
${bodyHtml}
  </body>
</html>`;
}

function getRenderer(format: OutputFormat): Renderer | null {
  const renderer = renderers.get(format);
  if (renderer) return renderer;

  // базовый рендерер по умолчанию для HTML
  if (format === 'html') {
    return {
      format: 'html',
      render: (context) => {
        const html = buildFallbackHtml(context.doc);
        return Buffer.from(html, 'utf-8');
      },
    };
  }

  return null;
}

export async function generateDocument(
  data: BaseDocument,
  options: GenerateOptions
): Promise<DocumentBuffer> {
  const normalized = normalizeDoc(data, options);

  validateDoc(normalized);

  const template = getTemplateFromOptions(options);
  const renderer = getRenderer(options.format);

  if (!renderer) {
    throw new Error(`No renderer registered for format "${options.format}".`);
  }

  const result = await renderer.render({
    doc: normalized,
    options,
    template,
  });

  return result;
}
