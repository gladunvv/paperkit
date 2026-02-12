export type Person = {
  name: string;
  position?: string;
  organization?: string;
};

export type DocType = 'application' | 'conclusion' | 'order' | string;

export type RichTextBlock = {
  kind: 'paragraph' | 'heading' | 'list';
  text: string;
  level?: number;
};

export type BaseDocument = {
  docType: DocType;
  title?: string;
  to?: Person | Person[];
  from?: Person | Person[];
  body: string | RichTextBlock[];
  date?: string | Date;
  signers?: Person[];
  meta?: Record<string, unknown>;
};

export type OutputFormat = 'pdf' | 'docx' | 'html';

export type TemplateRef = {
  id: string;
  docType?: DocType;
};

export type Margins = {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
};

export type StyleOverrides = {
  fontFamily?: string;
  fontSize?: number;
  lineHeight?: number;
  margins?: Margins;
};

export type DocumentBuffer = Uint8Array | Buffer | Blob;

export type TemplateEngine = 'plain' | 'html';

export type TemplateDefinition = {
  id: string;
  docType: DocType;
  engine: TemplateEngine;
  content: string;
  meta?: Record<string, unknown>;
};

export type DocumentTypeDefinition = {
  docType: DocType;
  requiredFields?: (keyof BaseDocument)[];
  validate?(doc: BaseDocument): void;
};

export type RenderContext = {
  doc: BaseDocument;
  options: GenerateOptions;
  template?: TemplateDefinition | null;
};

export type Renderer = {
  format: OutputFormat;
  render(context: RenderContext): Promise<DocumentBuffer> | DocumentBuffer;
};

export type GenerateOptions = {
  format: OutputFormat;
  template?: string | TemplateRef;
  docTypeOverride?: DocType;
  locale?: string; // 'ru-RU'
  styles?: StyleOverrides;
};
