import { useEffect, useState } from 'react';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    Bold,
    ImagePlus,
    Italic,
    Link2,
    List,
    ListOrdered,
    Quote,
    Redo2,
    Strikethrough,
    Underline as UnderlineIcon,
    Undo2,
} from 'lucide-react';
import { MediaPicker } from '@/components/media-picker';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

const CmsImage = Image.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            'data-media-id': {
                default: null,
                parseHTML: (element) =>
                    element.getAttribute('data-media-id'),
                renderHTML: (attributes) => {
                    if (!attributes['data-media-id']) {
                        return {};
                    }

                    return { 'data-media-id': attributes['data-media-id'] };
                },
            },
        };
    },
}).configure({
    inline: false,
    allowBase64: false,
});

function ToolbarButton({
    onClick,
    active = false,
    disabled = false,
    label,
    children,
}: {
    onClick: () => void;
    active?: boolean;
    disabled?: boolean;
    label: string;
    children: React.ReactNode;
}) {
    return (
        <Button
            type="button"
            variant={active ? 'secondary' : 'ghost'}
            size="icon"
            className="size-8"
            onClick={onClick}
            disabled={disabled}
            title={label}
            aria-label={label}
        >
            {children}
        </Button>
    );
}

export function RichTextEditor({
    value,
    onChange,
    placeholder = 'Write your content…',
}: {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
}) {
    const [pickerOpen, setPickerOpen] = useState(false);

    const editor = useEditor({
        extensions: [
            StarterKit,
            Underline,
            CmsImage,
            Link.configure({
                openOnClick: false,
                autolink: true,
                HTMLAttributes: { rel: 'noopener noreferrer' },
            }),
            TextAlign.configure({ types: ['heading', 'paragraph'] }),
            Placeholder.configure({ placeholder }),
        ],
        content: value,
        editorProps: {
            attributes: {
                class: cn(
                    'min-h-[22rem] px-4 py-3 text-sm focus:outline-none',
                    '[&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold',
                    '[&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold',
                    '[&_p]:my-2 [&_p]:leading-6',
                    '[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6',
                    '[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6',
                    '[&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground',
                    '[&_a]:text-primary [&_a]:underline',
                    '[&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-md',
                    '[&_hr]:my-4 [&_hr]:border-border',
                    '[&_.is-empty::before]:text-muted-foreground/70 [&_.is-empty::before]:content-[attr(data-placeholder)] [&_.is-empty::before]:float-left [&_.is-empty::before]:h-0 [&_.is-empty::before]:pointer-events-none',
                ),
            },
        },
        onUpdate: ({ editor: instance }) => {
            onChange(instance.getHTML());
        },
    });

    useEffect(() => {
        if (!editor) {
            return;
        }

        if (value !== editor.getHTML()) {
            editor.commands.setContent(value, { emitUpdate: false });
        }
    }, [editor, value]);

    if (!editor) {
        return (
            <div className="min-h-[24rem] animate-pulse rounded-md border bg-muted/30" />
        );
    }

    const headingValue = editor.isActive('heading', { level: 2 })
        ? 'h2'
        : editor.isActive('heading', { level: 3 })
          ? 'h3'
          : 'p';

    function addLink() {
        const previous = editor?.getAttributes('link').href as
            | string
            | undefined;
        const url = window.prompt('Link URL', previous ?? 'https://');

        if (url === null) {
            return;
        }

        if (url.trim() === '') {
            editor?.chain().focus().extendMarkRange('link').unsetLink().run();

            return;
        }

        editor
            ?.chain()
            .focus()
            .extendMarkRange('link')
            .setLink({ href: url.trim() })
            .run();
    }

    return (
        <div className="overflow-hidden rounded-md border focus-within:ring-2 focus-within:ring-ring/40">
            <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 px-1.5 py-1">
                <Select
                    value={headingValue}
                    onValueChange={(next) => {
                        if (next === 'p') {
                            editor.chain().focus().setParagraph().run();
                        } else {
                            editor
                                .chain()
                                .focus()
                                .setHeading({
                                    level: next === 'h2' ? 2 : 3,
                                })
                                .run();
                        }
                    }}
                >
                    <SelectTrigger
                        size="sm"
                        className="h-8 w-28 border-0 bg-transparent shadow-none"
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="p">Paragraph</SelectItem>
                        <SelectItem value="h2">Heading 2</SelectItem>
                        <SelectItem value="h3">Heading 3</SelectItem>
                    </SelectContent>
                </Select>

                <Separator
                    orientation="vertical"
                    className="mx-1 h-5 self-center"
                />

                <ToolbarButton
                    label="Bold"
                    active={editor.isActive('bold')}
                    onClick={() =>
                        editor.chain().focus().toggleBold().run()
                    }
                >
                    <Bold className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Italic"
                    active={editor.isActive('italic')}
                    onClick={() =>
                        editor.chain().focus().toggleItalic().run()
                    }
                >
                    <Italic className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Underline"
                    active={editor.isActive('underline')}
                    onClick={() =>
                        editor.chain().focus().toggleUnderline().run()
                    }
                >
                    <UnderlineIcon className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Strikethrough"
                    active={editor.isActive('strike')}
                    onClick={() =>
                        editor.chain().focus().toggleStrike().run()
                    }
                >
                    <Strikethrough className="size-4" />
                </ToolbarButton>

                <Separator
                    orientation="vertical"
                    className="mx-1 h-5 self-center"
                />

                <ToolbarButton
                    label="Bullet list"
                    active={editor.isActive('bulletList')}
                    onClick={() =>
                        editor.chain().focus().toggleBulletList().run()
                    }
                >
                    <List className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Numbered list"
                    active={editor.isActive('orderedList')}
                    onClick={() =>
                        editor.chain().focus().toggleOrderedList().run()
                    }
                >
                    <ListOrdered className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Quote"
                    active={editor.isActive('blockquote')}
                    onClick={() =>
                        editor.chain().focus().toggleBlockquote().run()
                    }
                >
                    <Quote className="size-4" />
                </ToolbarButton>

                <Separator
                    orientation="vertical"
                    className="mx-1 h-5 self-center"
                />

                <ToolbarButton
                    label="Align left"
                    active={editor.isActive({ textAlign: 'left' })}
                    onClick={() =>
                        editor.chain().focus().setTextAlign('left').run()
                    }
                >
                    <AlignLeft className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Align center"
                    active={editor.isActive({ textAlign: 'center' })}
                    onClick={() =>
                        editor.chain().focus().setTextAlign('center').run()
                    }
                >
                    <AlignCenter className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Align right"
                    active={editor.isActive({ textAlign: 'right' })}
                    onClick={() =>
                        editor.chain().focus().setTextAlign('right').run()
                    }
                >
                    <AlignRight className="size-4" />
                </ToolbarButton>

                <Separator
                    orientation="vertical"
                    className="mx-1 h-5 self-center"
                />

                <ToolbarButton
                    label="Link"
                    active={editor.isActive('link')}
                    onClick={addLink}
                >
                    <Link2 className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Insert image"
                    onClick={() => setPickerOpen(true)}
                >
                    <ImagePlus className="size-4" />
                </ToolbarButton>

                <div className="ml-auto flex items-center gap-0.5">
                    <ToolbarButton
                        label="Undo"
                        disabled={!editor.can().undo()}
                        onClick={() => editor.chain().focus().undo().run()}
                    >
                        <Undo2 className="size-4" />
                    </ToolbarButton>
                    <ToolbarButton
                        label="Redo"
                        disabled={!editor.can().redo()}
                        onClick={() => editor.chain().focus().redo().run()}
                    >
                        <Redo2 className="size-4" />
                    </ToolbarButton>
                </div>
            </div>

            <EditorContent editor={editor} />

            <MediaPicker
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                imagesOnly
                onSelect={(selection) => {
                    const media = selection[0];

                    if (!media) {
                        return;
                    }

                    editor
                        .chain()
                        .focus()
                        .setImage({
                            src: media.preview_url ?? media.url,
                            alt: media.alt_text ?? media.display_name,
                            'data-media-id': media.id,
                        } as never)
                        .run();
                }}
                title="Insert image"
                description="Images are tracked for usage across the site."
            />
        </div>
    );
}
