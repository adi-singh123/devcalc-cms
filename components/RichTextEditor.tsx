"use client";

import { CKEditor } from "@ckeditor/ckeditor5-react";
import {
  Alignment, AutoImage, BlockQuote, Bold, ClassicEditor, Code, CodeBlock,
  Essentials, FileRepository, Font, Heading, HorizontalLine, Image, ImageCaption,
  ImageInsert, ImageResize, ImageStyle, ImageToolbar, ImageUpload, Italic, Link,
  List, MediaEmbed, Paragraph, RemoveFormat, SourceEditing, Strikethrough,
  Table, TableToolbar, Underline, Undo,
} from "ckeditor5";

type Props = { label: string; value: string; onChange: (html: string) => void; hint?: string };
type UploadLoader = { file: Promise<File | null> };
type EditorWithUpload = { plugins: { get: (plugin: typeof FileRepository) => { createUploadAdapter: (loader: UploadLoader) => CmsUploadAdapter } } };

function previewImages(html: string) {
  return html.replace(/https:\/\/www\.devcalc\.in\/cms-image\/([a-f0-9]{32})/g, "/api/image/$1").replace(/\/cms-image\/([a-f0-9]{32})/g, "/api/image/$1");
}

function publicImages(html: string) {
  return html.replace(/\/api\/image\/([a-f0-9]{32})/g, "/cms-image/$1");
}

function wordCount(html: string) {
  const text = html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();
  return text ? text.split(/\s+/).length : 0;
}

class CmsUploadAdapter {
  constructor(private loader: UploadLoader) {}
  async upload() {
    const file = await this.loader.file;
    if (!file) throw new Error("Image file is unavailable.");
    const form = new FormData(); form.set("file", file);
    const response = await fetch("/api/image", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Image upload failed");
    return { default: String(result.url).replace("/cms-image/", "/api/image/") };
  }
  abort() {}
}

function CmsUploadAdapterPlugin(editor: unknown) {
  const current = editor as EditorWithUpload;
  current.plugins.get(FileRepository).createUploadAdapter = (loader) => new CmsUploadAdapter(loader);
}

export default function RichTextEditor({ label, value, onChange, hint }: Props) {
  return <div className="rich-text-field"><div className="rich-text-label-row"><div><div className="rich-text-label">{label}</div>{hint && <p className="muted">{hint}</p>}</div><p className="rich-text-stats">{wordCount(value).toLocaleString()} words</p></div>
    <CKEditor
      editor={ClassicEditor}
      data={previewImages(value) || "<p></p>"}
      config={{
        licenseKey: "GPL",
        plugins: [Essentials, Paragraph, Heading, Bold, Italic, Underline, Strikethrough, Code, CodeBlock, Font, RemoveFormat, Link, List, Alignment, BlockQuote, HorizontalLine, Table, TableToolbar, Image, ImageUpload, ImageToolbar, ImageCaption, ImageStyle, ImageResize, ImageInsert, AutoImage, MediaEmbed, SourceEditing, Undo],
        toolbar: { items: ["undo", "redo", "|", "heading", "|", "bold", "italic", "underline", "strikethrough", "code", "removeFormat", "|", "fontSize", "fontColor", "fontBackgroundColor", "|", "link", "insertImage", "insertTable", "mediaEmbed", "|", "bulletedList", "numberedList", "outdent", "indent", "alignment", "|", "blockQuote", "codeBlock", "horizontalLine", "sourceEditing"], shouldNotGroupWhenFull: true },
        heading: { options: [{ model: "paragraph", title: "Paragraph", class: "ck-heading_paragraph" }, { model: "heading2", view: "h2", title: "Heading 2", class: "ck-heading_heading2" }, { model: "heading3", view: "h3", title: "Heading 3", class: "ck-heading_heading3" }, { model: "heading4", view: "h4", title: "Heading 4", class: "ck-heading_heading4" }] },
        image: { toolbar: ["toggleImageCaption", "imageTextAlternative", "|", "imageStyle:inline", "imageStyle:block", "imageStyle:side", "|", "resizeImage"], insert: { integrations: ["upload", "url"] } },
        table: { contentToolbar: ["tableColumn", "tableRow", "mergeTableCells"] },
        extraPlugins: [CmsUploadAdapterPlugin],
      }}
      onChange={(_event, editor) => onChange(publicImages(editor.getData()))}
    />
  </div>;
}
