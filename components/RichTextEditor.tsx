"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import Superscript from "@tiptap/extension-superscript";
import Subscript from "@tiptap/extension-subscript";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";

type Props = { label: string; value: string; onChange: (html: string) => void; hint?: string };
type Mode = "visual" | "html";

function previewImages(html: string) {
  return html.replace(/https:\/\/www\.devcalc\.in\/cms-image\/([a-f0-9]{32})/g, "/api/image/$1").replace(/\/cms-image\/([a-f0-9]{32})/g, "/api/image/$1");
}

function publicImages(html: string) {
  return html.replace(/\/api\/image\/([a-f0-9]{32})/g, "/cms-image/$1");
}

function getStats(html: string) {
  const text = html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();
  return { words: text ? text.split(/\s+/).length : 0, characters: text.length };
}

export default function RichTextEditor({ label, value, onChange, hint }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [showImage, setShowImage] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [imageAlt, setImageAlt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkNewTab, setLinkNewTab] = useState(false);
  const [mode, setMode] = useState<Mode>("visual");
  const [sourceHtml, setSourceHtml] = useState(value);
  const [stats, setStats] = useState(() => getStats(value));

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false } }),
      Image.configure({ allowBase64: false }),
      TableKit,
      Superscript,
      Subscript,
      Underline,
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color.configure({ types: ["textStyle"] }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: previewImages(value) || "<p></p>",
    immediatelyRender: false,
    editorProps: { attributes: { class: "rich-text-surface", "aria-label": label } },
    onUpdate: ({ editor: current }) => {
      const html = publicImages(current.getHTML());
      setStats(getStats(html));
      onChangeRef.current(html);
    },
  });

  async function uploadImage(file: File) {
    if (!imageAlt.trim()) { setError("Add meaningful image alt text before uploading."); return; }
    setError(""); setUploading(true);
    try {
      const form = new FormData(); form.set("file", file);
      const response = await fetch("/api/image", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Image upload failed");
      editor?.chain().focus().setImage({ src: result.url.replace("/cms-image/", "/api/image/"), alt: imageAlt.trim() }).run();
      setShowImage(false); setImageUrl(""); setImageAlt("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Image upload failed"); }
    finally { setUploading(false); if (fileInput.current) fileInput.current.value = ""; }
  }

  function insertImageUrl() {
    if (!/^https:\/\//i.test(imageUrl) || !imageAlt.trim()) { setError("Enter an HTTPS image URL and meaningful alt text."); return; }
    editor?.chain().focus().setImage({ src: imageUrl.trim(), alt: imageAlt.trim() }).run();
    setError(""); setShowImage(false); setImageUrl(""); setImageAlt("");
  }

  function openLinkPanel() {
    if (!editor) return;
    const attributes = editor.getAttributes("link");
    setLinkUrl(String(attributes.href ?? ""));
    setLinkNewTab(attributes.target === "_blank");
    setShowLink((open) => !open);
    setShowImage(false);
  }

  function applyLink() {
    if (!editor) return;
    const href = linkUrl.trim();
    if (!href) { editor.chain().focus().unsetLink().run(); setShowLink(false); return; }
    if (!/^https?:\/\//i.test(href) && !href.startsWith("/")) { setError("Use an HTTPS URL or an internal /path link."); return; }
    editor.chain().focus().extendMarkRange("link").setLink({ href, target: linkNewTab ? "_blank" : null, rel: linkNewTab ? "noopener noreferrer" : null }).run();
    setError(""); setShowLink(false);
  }

  function editImageAlt() {
    if (!editor?.isActive("image")) return;
    const alt = window.prompt("Image description", String(editor.getAttributes("image").alt ?? ""));
    if (alt?.trim()) editor.chain().focus().updateAttributes("image", { alt: alt.trim() }).run();
  }

  function switchMode(next: Mode) {
    if (next === mode) return;
    if (next === "html") setSourceHtml(publicImages(editor?.getHTML() ?? value));
    else {
      editor?.commands.setContent(previewImages(sourceHtml));
      setStats(getStats(sourceHtml));
    }
    setMode(next);
  }

  const tool = (name: string, action: () => void, active = false, disabled = false, title = name) => (
    <button type="button" title={title} className={active ? "active" : ""} disabled={!editor || disabled || mode === "html"} onClick={action} aria-pressed={active}>{name}</button>
  );

  const tableActive = Boolean(editor?.isActive("table"));
  return <div className="rich-text-field"><div className="rich-text-label-row"><div><div className="rich-text-label">{label}</div>{hint && <p className="muted">{hint}</p>}</div><p className="rich-text-stats">{stats.words.toLocaleString()} words · {stats.characters.toLocaleString()} characters</p></div>
    <div className="rich-text-toolbar" aria-label={`${label} formatting`}>
      <div className="rich-text-toolbar-group" aria-label="Block style">
        <select value={editor?.isActive("heading", { level: 2 }) ? "h2" : editor?.isActive("heading", { level: 3 }) ? "h3" : editor?.isActive("heading", { level: 4 }) ? "h4" : "paragraph"} disabled={!editor || mode === "html"} onChange={(event) => { const next = event.target.value; const chain = editor?.chain().focus(); if (next === "paragraph") chain?.setParagraph().run(); else chain?.toggleHeading({ level: Number(next.slice(1)) as 2 | 3 | 4 }).run(); }} aria-label="Text style"><option value="paragraph">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option></select>
        {tool("Quote", () => editor?.chain().focus().toggleBlockquote().run(), Boolean(editor?.isActive("blockquote")))}
        {tool("Code block", () => editor?.chain().focus().toggleCodeBlock().run(), Boolean(editor?.isActive("codeBlock")), false, "Code block")}
        {tool("Divider", () => editor?.chain().focus().setHorizontalRule().run(), false, false, "Insert horizontal rule")}
      </div>
      <div className="rich-text-toolbar-group" aria-label="Text formatting">
        {tool("B", () => editor?.chain().focus().toggleBold().run(), Boolean(editor?.isActive("bold")), false, "Bold")}
        {tool("I", () => editor?.chain().focus().toggleItalic().run(), Boolean(editor?.isActive("italic")), false, "Italic")}
        {tool("U", () => editor?.chain().focus().toggleUnderline().run(), Boolean(editor?.isActive("underline")), false, "Underline")}
        {tool("S", () => editor?.chain().focus().toggleStrike().run(), Boolean(editor?.isActive("strike")), false, "Strikethrough")}
        {tool("Code", () => editor?.chain().focus().toggleCode().run(), Boolean(editor?.isActive("code")), false, "Inline code")}
        {tool("x²", () => editor?.chain().focus().toggleSuperscript().run(), Boolean(editor?.isActive("superscript")), false, "Superscript")}
        {tool("x₂", () => editor?.chain().focus().toggleSubscript().run(), Boolean(editor?.isActive("subscript")), false, "Subscript")}
        {tool("Mark", () => editor?.chain().focus().toggleHighlight({ color: "#fef08a" }).run(), Boolean(editor?.isActive("highlight")), false, "Highlight")}
        <label className="rich-text-colour" title="Text colour"><span className="visually-hidden">Text colour</span><input type="color" value={String(editor?.getAttributes("textStyle").color ?? "#1f2937")} disabled={!editor || mode === "html"} onChange={(event) => editor?.chain().focus().setColor(event.target.value).run()} /></label>
      </div>
      <div className="rich-text-toolbar-group" aria-label="Lists and alignment">
        {tool("• List", () => editor?.chain().focus().toggleBulletList().run(), Boolean(editor?.isActive("bulletList")), false, "Bullet list")}
        {tool("1. List", () => editor?.chain().focus().toggleOrderedList().run(), Boolean(editor?.isActive("orderedList")), false, "Numbered list")}
        {tool("Left", () => editor?.chain().focus().setTextAlign("left").run(), Boolean(editor?.isActive({ textAlign: "left" })), false, "Align left")}
        {tool("Center", () => editor?.chain().focus().setTextAlign("center").run(), Boolean(editor?.isActive({ textAlign: "center" })), false, "Align centre")}
        {tool("Right", () => editor?.chain().focus().setTextAlign("right").run(), Boolean(editor?.isActive({ textAlign: "right" })), false, "Align right")}
      </div>
      <div className="rich-text-toolbar-group" aria-label="Insert content">
        {tool("Link", openLinkPanel, Boolean(editor?.isActive("link")), false, "Insert or edit link")}
        <button type="button" disabled={!editor || uploading || mode === "html"} onClick={() => { setShowImage((open) => !open); setShowLink(false); }}>Image</button>
        {tool("Alt text", editImageAlt, false, !editor?.isActive("image"), "Edit selected image alt text")}
        {tool("Table", () => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
      </div>
      <div className="rich-text-toolbar-group" aria-label="History and source">
        {tool("Undo", () => editor?.chain().focus().undo().run(), false, !editor?.can().undo())}
        {tool("Redo", () => editor?.chain().focus().redo().run(), false, !editor?.can().redo())}
        <button type="button" className={mode === "html" ? "active" : ""} onClick={() => switchMode(mode === "visual" ? "html" : "visual")}>{mode === "html" ? "Visual" : "HTML"}</button>
      </div>
    </div>
    {tableActive && <div className="rich-text-contextbar" aria-label="Table controls">{tool("Add row", () => editor?.chain().focus().addRowAfter().run())}{tool("Remove row", () => editor?.chain().focus().deleteRow().run())}{tool("Add column", () => editor?.chain().focus().addColumnAfter().run())}{tool("Remove column", () => editor?.chain().focus().deleteColumn().run())}{tool("Header row", () => editor?.chain().focus().toggleHeaderRow().run())}{tool("Delete table", () => editor?.chain().focus().deleteTable().run())}</div>}
    {showLink && <div className="rich-text-panel"><div className="rich-text-panel-heading"><strong>Insert link</strong><button type="button" onClick={() => setShowLink(false)}>Close</button></div><label>URL<input value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://example.com or /internal-page" autoFocus /></label><label className="rich-text-checkbox"><input type="checkbox" checked={linkNewTab} onChange={(event) => setLinkNewTab(event.target.checked)} /> Open external link in a new tab</label><div className="row"><button type="button" className="primary" onClick={applyLink}>Apply link</button><button type="button" onClick={() => { editor?.chain().focus().unsetLink().run(); setShowLink(false); }}>Remove link</button></div></div>}
    {showImage && <div className="rich-text-panel"><div className="rich-text-panel-heading"><strong>Insert image</strong><button type="button" onClick={() => setShowImage(false)}>Close</button></div><label>Image alt text<input value={imageAlt} onChange={(event) => setImageAlt(event.target.value)} placeholder="Describe what the image shows" /></label><label>Upload image<input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadImage(file); }} /></label><div className="row"><label className="grow">Or HTTPS image URL<input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://example.com/image.webp" /></label><button type="button" onClick={insertImageUrl}>Insert URL</button></div></div>}
    <div hidden={mode === "html"}><EditorContent editor={editor} /></div>
    {mode === "html" && <label className="rich-text-source-label">HTML source<textarea className="rich-text-source" value={sourceHtml} onChange={(event) => { setSourceHtml(event.target.value); setStats(getStats(event.target.value)); onChange(event.target.value); }} /></label>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
