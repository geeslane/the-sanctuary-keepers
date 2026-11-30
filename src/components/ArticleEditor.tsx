import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { Selection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, Undo2, Youtube as YoutubeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { youtubeEmbedUrl } from "@/lib/youtube";

// Articles written before the editor stored a bare YouTube iframe, so accept both forms.
const ArticleYoutube = Youtube.extend({
  parseHTML() {
    return [{ tag: "div[data-youtube-video] iframe" }, { tag: 'iframe[src*="youtube"]' }];
  },
});

const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    strike: false,
    underline: false,
    link: { openOnClick: false, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } },
  }),
  Image,
  ArticleYoutube.configure({ nocookie: true, width: 640, height: 360 }),
];

// After a picture or video goes in, the editor leaves it selected, so the next key press would
// replace it. Move the cursor to the paragraph below so typing carries on underneath.
function moveBelowInserted(editor: Editor) {
  editor.commands.command(({ tr, dispatch }) => {
    if (dispatch) tr.setSelection(Selection.near(tr.doc.resolve(tr.selection.to), 1));
    return true;
  });
}

function messageFrom(error: unknown) {
  return error instanceof Error && error.message ? error.message : "The image could not be uploaded.";
}

function imageFiles(data: DataTransfer | null) {
  return Array.from(data?.files ?? []).filter((file) => file.type.startsWith("image/"));
}

function linkAddress(value: string) {
  const address = value.trim();
  if (!address || /^(https?:\/\/|mailto:|tel:)/i.test(address)) return address;
  return `https://${address}`;
}

type ToolButtonProps = {
  label: string;
  active?: boolean | undefined;
  disabled?: boolean | undefined;
  onClick: () => void;
  children: React.ReactNode;
};

function ToolButton({ label, active, disabled, onClick, children }: ToolButtonProps) {
  return (
    <button
      type="button"
      className="editor-button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

type ArticleEditorProps = {
  value: string;
  onChange: (html: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
};

export function ArticleEditor({ value, onChange, onUploadingChange }: ArticleEditorProps) {
  const [panel, setPanel] = useState<"" | "link" | "video">("");
  const [address, setAddress] = useState("");
  const [notice, setNotice] = useState("");
  const [uploads, setUploads] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const emitted = useRef(value);
  const onChangeRef = useRef(onChange);
  const onUploadingRef = useRef(onUploadingChange);
  const insertImagesRef = useRef<(files: File[], position?: number) => void>(() => {});
  onChangeRef.current = onChange;
  onUploadingRef.current = onUploadingChange;

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value,
    editorProps: {
      attributes: { class: "prose editor-content", role: "textbox", "aria-multiline": "true", "aria-label": "Article" },
      handlePaste: (_view, event) => {
        // Word and similar apps add a picture of the text alongside the text itself; keep the text.
        if (event.clipboardData?.getData("text/plain")) return false;
        const files = imageFiles(event.clipboardData);
        if (!files.length) return false;
        event.preventDefault();
        insertImagesRef.current(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = imageFiles(event.dataTransfer);
        if (!files.length) return false;
        event.preventDefault();
        insertImagesRef.current(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
    },
    onUpdate: ({ editor: current }) => {
      const html = current.isEmpty ? "" : current.getHTML();
      emitted.current = html;
      onChangeRef.current(html);
    },
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      heading2: current?.isActive("heading", { level: 2 }) ?? false,
      heading3: current?.isActive("heading", { level: 3 }) ?? false,
      bulletList: current?.isActive("bulletList") ?? false,
      orderedList: current?.isActive("orderedList") ?? false,
      quote: current?.isActive("blockquote") ?? false,
      link: current?.isActive("link") ?? false,
      canUndo: current?.can().undo() ?? false,
      canRedo: current?.can().redo() ?? false,
    }),
  });

  // Load a different article (or clear the form) when the value changes from outside the editor.
  useEffect(() => {
    if (!editor || value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    onUploadingRef.current?.(uploads > 0);
  }, [uploads]);

  insertImagesRef.current = async (files, position) => {
    if (!editor || !files.length) return;
    setNotice("");
    if (position !== undefined) editor.chain().focus().setTextSelection(position).run();
    setUploads((count) => count + 1);
    try {
      for (const file of files) {
        const url = await uploadToCloudinary(file);
        if (editor.isDestroyed) return;
        editor.chain().focus().setImage({ src: url, alt: "" }).run();
        moveBelowInserted(editor);
      }
    } catch (reason) {
      setNotice(messageFrom(reason));
    } finally {
      setUploads((count) => count - 1);
    }
  };

  function openPanel(kind: "link" | "video") {
    if (!editor) return;
    setNotice("");
    if (panel === kind) {
      setPanel("");
      return;
    }
    const current: unknown = kind === "link" ? editor.getAttributes("link")["href"] : "";
    setAddress(typeof current === "string" ? current : "");
    setPanel(kind);
  }

  function closePanel() {
    setPanel("");
    setAddress("");
    editor?.commands.focus();
  }

  function applyPanel() {
    if (!editor) return;
    if (panel === "video") {
      const embed = youtubeEmbedUrl(address);
      if (!embed) {
        setNotice("Use a YouTube link, such as https://www.youtube.com/watch?v=xxxxxxxxxxx");
        return;
      }
      editor.chain().focus().setYoutubeVideo({ src: `https://www.youtube.com/watch?v=${embed.split("/").pop()}` }).run();
      moveBelowInserted(editor);
    } else if (panel === "link") {
      const href = linkAddress(address);
      if (!href) editor.chain().focus().extendMarkRange("link").unsetLink().run();
      else if (editor.state.selection.empty && !editor.isActive("link")) {
        editor.chain().focus().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
      } else editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }
    setNotice("");
    closePanel();
  }

  const uploading = uploads > 0;

  return (
    <div className="editor">
      <div className="editor-toolbar" role="toolbar" aria-label="Article formatting">
        <ToolButton label="Bold" active={state?.bold} disabled={!editor} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold /></ToolButton>
        <ToolButton label="Italic" active={state?.italic} disabled={!editor} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic /></ToolButton>
        <ToolButton label="Heading" active={state?.heading2} disabled={!editor} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 /></ToolButton>
        <ToolButton label="Small heading" active={state?.heading3} disabled={!editor} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 /></ToolButton>
        <span className="editor-divider" />
        <ToolButton label="Bullet list" active={state?.bulletList} disabled={!editor} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List /></ToolButton>
        <ToolButton label="Numbered list" active={state?.orderedList} disabled={!editor} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered /></ToolButton>
        <ToolButton label="Quote" active={state?.quote} disabled={!editor} onClick={() => editor?.chain().focus().toggleBlockquote().run()}><Quote /></ToolButton>
        <ToolButton label="Dividing line" disabled={!editor} onClick={() => editor?.chain().focus().setHorizontalRule().run()}><Minus /></ToolButton>
        <ToolButton label="Link" active={state?.link || panel === "link"} disabled={!editor} onClick={() => openPanel("link")}><Link2 /></ToolButton>
        <span className="editor-divider" />
        <ToolButton label="Add an image" disabled={!editor || uploading} onClick={() => fileInput.current?.click()}><ImagePlus /><span>{uploading ? "Uploading…" : "Image"}</span></ToolButton>
        <ToolButton label="Add a YouTube video" active={panel === "video"} disabled={!editor} onClick={() => openPanel("video")}><YoutubeIcon /><span>Video</span></ToolButton>
        <span className="editor-divider" />
        <ToolButton label="Undo" disabled={!state?.canUndo} onClick={() => editor?.chain().focus().undo().run()}><Undo2 /></ToolButton>
        <ToolButton label="Redo" disabled={!state?.canRedo} onClick={() => editor?.chain().focus().redo().run()}><Redo2 /></ToolButton>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            insertImagesRef.current(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>
      {panel && (
        <div className="editor-panel">
          <Input
            autoFocus
            type="url"
            aria-label={panel === "video" ? "YouTube link" : "Link address"}
            placeholder={panel === "video" ? "https://www.youtube.com/watch?v=" : "https://"}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyPanel();
              } else if (event.key === "Escape") closePanel();
            }}
          />
          <Button type="button" onClick={applyPanel}>{panel === "video" ? "Add video" : address.trim() ? "Add link" : "Remove link"}</Button>
          <Button type="button" variant="outline" onClick={closePanel}>Cancel</Button>
        </div>
      )}
      {notice && <p className="editor-notice" role="alert">{notice}</p>}
      <EditorContent editor={editor} />
    </div>
  );
}
