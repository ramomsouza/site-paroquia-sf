import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ChangeEvent,
    type KeyboardEvent,
    type ReactNode,
} from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { enviarImagem } from "../../api/upload";
import {
    CLASSES_CONTEUDO_ARTIGO,
    extrairTextoDeHtml,
} from "../../utils/estiloConteudoArtigo";
import "./editor-tiptap.css";

interface EditorArtigoProps {
    value: string;
    onChange: (html: string) => void;
    token: string | null;
    onNaoAutorizado: () => void;
}

const TIPOS_IMAGEM_ACEITOS = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
]);

export default function EditorArtigo({
    value,
    onChange,
    token,
    onNaoAutorizado,
}: EditorArtigoProps) {
    const inputImagemRef = useRef<HTMLInputElement>(null);
    const editorRef = useRef<Editor | null>(null);
    const subirImagemRef = useRef<(arquivo: File, editorAlvo: Editor) => Promise<void>>(
        async () => {}
    );

    const [enviandoImagem, setEnviandoImagem] = useState(false);
    const [erroUpload, setErroUpload] = useState<string | null>(null);
    const [telaCheia, setTelaCheia] = useState(false);

    // Barra inline de link (substitui window.prompt)
    const [barraLinkAberta, setBarraLinkAberta] = useState(false);
    const [urlLink, setUrlLink] = useState("");

    const subirEInserirImagem = useCallback(
        async (arquivo: File, editorAlvo: Editor) => {
            if (!TIPOS_IMAGEM_ACEITOS.has(arquivo.type)) {
                setErroUpload("Formato não suportado. Use JPG, PNG, WEBP ou GIF.");
                return;
            }
            if (!token) {
                onNaoAutorizado();
                return;
            }

            setEnviandoImagem(true);
            setErroUpload(null);

            try {
                const url = await enviarImagem(arquivo, token);
                editorAlvo.chain().focus().setImage({ src: url, alt: arquivo.name }).run();
            } catch (err) {
                if (err instanceof Error && err.message === "Não autorizado") {
                    onNaoAutorizado();
                    return;
                }
                setErroUpload(
                    err instanceof Error ? err.message : "Erro ao enviar imagem."
                );
            } finally {
                setEnviandoImagem(false);
            }
        },
        [token, onNaoAutorizado]
    );

    const editor = useEditor({
        // Garante atualização imediata do estado ativo (negrito, H2, listas...) na toolbar no TipTap v3
        shouldRerenderOnTransaction: true,
        extensions: [
            StarterKit,
            Image.configure({
                HTMLAttributes: { loading: "lazy" },
            }),
            Link.configure({ openOnClick: false, autolink: true }),
            Placeholder.configure({
                placeholder:
                    "Comece a escrever seu artigo... Dica: você também pode colar (Ctrl+V) ou arrastar imagens direto para cá.",
            }),
        ],
        content: value,
        onUpdate: ({ editor: inst }) => onChange(inst.getHTML()),
        editorProps: {
            attributes: {
                class: `px-[20px] md:px-[28px] py-[22px] focus:outline-none ${CLASSES_CONTEUDO_ARTIGO}`,
            },
            handlePaste: (_view, event) => {
                const itens = event.clipboardData?.items;
                const editorAtual = editorRef.current;
                if (!itens || !editorAtual) return false;

                for (const item of Array.from(itens)) {
                    if (item.type.startsWith("image/")) {
                        const arquivo = item.getAsFile();
                        if (arquivo) {
                            event.preventDefault();
                            void subirImagemRef.current(arquivo, editorAtual);
                            return true;
                        }
                    }
                }
                return false;
            },
            handleDrop: (_view, event, _slice, moved) => {
                const editorAtual = editorRef.current;
                if (moved || !editorAtual) return false;
                const arquivo = event.dataTransfer?.files?.[0];
                if (arquivo && arquivo.type.startsWith("image/")) {
                    event.preventDefault();
                    void subirImagemRef.current(arquivo, editorAtual);
                    return true;
                }
                return false;
            },
        },
    });

    // Mantém referências atualizadas para evitar closures obsoletas em paste/drop
    useEffect(() => {
        editorRef.current = editor;
    }, [editor]);

    useEffect(() => {
        subirImagemRef.current = subirEInserirImagem;
    }, [subirEInserirImagem]);

    // Sincroniza quando o formulário carrega um artigo para edição ou limpa os campos
    useEffect(() => {
        if (editor && value !== editor.getHTML()) {
            editor.commands.setContent(value, { emitUpdate: false });
        }
    }, [value, editor]);

    // Fecha modo tela cheia com tecla ESC
    useEffect(() => {
        if (!telaCheia) return;
        function aoPressionarTecla(e: globalThis.KeyboardEvent) {
            if (e.key === "Escape") setTelaCheia(false);
        }
        window.addEventListener("keydown", aoPressionarTecla);
        return () => window.removeEventListener("keydown", aoPressionarTecla);
    }, [telaCheia]);

    async function handleArquivoImagem(e: ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0] ?? null;
        e.target.value = "";
        if (!arquivo || !editor) return;
        await subirEInserirImagem(arquivo, editor);
    }

    function abrirOuFecharBarraLink() {
        if (!editor) return;
        if (barraLinkAberta) {
            setBarraLinkAberta(false);
            return;
        }
        const urlAtual = (editor.getAttributes("link").href as string | undefined) ?? "";
        setUrlLink(urlAtual || "https://");
        setBarraLinkAberta(true);
    }

    function aplicarLink() {
        if (!editor) return;
        const limpa = urlLink.trim();
        if (!limpa || limpa === "https://") {
            editor.chain().focus().unsetLink().run();
            setBarraLinkAberta(false);
            return;
        }

        const normalizada = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(limpa)
            ? limpa
            : `https://${limpa}`;

        let urlValida = false;
        try {
            const parsed = new URL(normalizada);
            urlValida =
                parsed.protocol === "https:" ||
                parsed.protocol === "http:" ||
                parsed.protocol === "mailto:";
        } catch {
            urlValida = false;
        }

        if (!urlValida) {
            setErroUpload("Informe um link válido começando com https://, http:// ou mailto:.");
            return;
        }

        setErroUpload(null);
        editor.chain().focus().extendMarkRange("link").setLink({ href: normalizada }).run();
        setBarraLinkAberta(false);
    }

    function removerLink() {
        if (!editor) return;
        editor.chain().focus().extendMarkRange("link").unsetLink().run();
        setBarraLinkAberta(false);
    }

    function handleKeyDownLink(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter") {
            e.preventDefault();
            aplicarLink();
        } else if (e.key === "Escape") {
            e.preventDefault();
            setBarraLinkAberta(false);
        }
    }

    const estatisticas = useMemo(() => {
        const texto = extrairTextoDeHtml(value);
        const palavras = texto ? texto.split(/\s+/).length : 0;
        const minutosLeitura = palavras === 0 ? 0 : Math.max(1, Math.ceil(palavras / 200));
        return { palavras, caracteres: texto.length, minutosLeitura };
    }, [value]);

    if (!editor) return null;

    const classesContainer = telaCheia
        ? "editor-tela-cheia fixed inset-0 z-50 bg-branco flex flex-col overflow-hidden"
        : "border border-marrom-claro/35 rounded-[12px] bg-white shadow-inner focus-within:border-mostarda focus-within:ring-2 focus-within:ring-mostarda/20 transition-all";

    return (
        <div className={classesContainer}>
            {/* BARRA DE FERRAMENTAS STICKY */}
            <div className="sticky top-0 z-20 bg-gray-50/95 backdrop-blur border-b border-gray-200 rounded-t-[12px]">
                <div className="flex flex-wrap items-center justify-between gap-[6px] px-[12px] py-[8px]">
                    <div className="flex flex-wrap items-center gap-[4px]">
                        <BotaoToolbar
                            ativo={editor.isActive("bold")}
                            onClick={() => editor.chain().focus().toggleBold().run()}
                            titulo="Negrito (Ctrl+B)"
                        >
                            <i className="fa-solid fa-bold"></i>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={editor.isActive("italic")}
                            onClick={() => editor.chain().focus().toggleItalic().run()}
                            titulo="Itálico (Ctrl+I)"
                        >
                            <i className="fa-solid fa-italic"></i>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={editor.isActive("strike")}
                            onClick={() => editor.chain().focus().toggleStrike().run()}
                            titulo="Tachado"
                        >
                            <i className="fa-solid fa-strikethrough"></i>
                        </BotaoToolbar>

                        <Separador />

                        <BotaoToolbar
                            ativo={editor.isActive("heading", { level: 2 })}
                            onClick={() =>
                                editor.chain().focus().toggleHeading({ level: 2 }).run()
                            }
                            titulo="Título de seção (H2)"
                        >
                            <span className="font-bold text-[13px]">Título</span>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={editor.isActive("heading", { level: 3 })}
                            onClick={() =>
                                editor.chain().focus().toggleHeading({ level: 3 }).run()
                            }
                            titulo="Subtítulo (H3)"
                        >
                            <span className="font-bold text-[13px]">Subtítulo</span>
                        </BotaoToolbar>

                        <Separador />

                        <BotaoToolbar
                            ativo={editor.isActive("bulletList")}
                            onClick={() => editor.chain().focus().toggleBulletList().run()}
                            titulo="Lista com marcadores"
                        >
                            <i className="fa-solid fa-list-ul"></i>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={editor.isActive("orderedList")}
                            onClick={() => editor.chain().focus().toggleOrderedList().run()}
                            titulo="Lista numerada"
                        >
                            <i className="fa-solid fa-list-ol"></i>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={editor.isActive("blockquote")}
                            onClick={() => editor.chain().focus().toggleBlockquote().run()}
                            titulo="Citação / Versículo em destaque"
                        >
                            <i className="fa-solid fa-quote-left"></i>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={false}
                            onClick={() =>
                                editor.chain().focus().setHorizontalRule().run()
                            }
                            titulo="Inserir linha divisória"
                        >
                            <i className="fa-solid fa-minus"></i>
                        </BotaoToolbar>

                        <Separador />

                        <BotaoToolbar
                            ativo={editor.isActive("link") || barraLinkAberta}
                            onClick={abrirOuFecharBarraLink}
                            titulo="Inserir ou editar link"
                        >
                            <i className="fa-solid fa-link"></i>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={false}
                            desabilitado={enviandoImagem}
                            onClick={() => inputImagemRef.current?.click()}
                            titulo="Inserir imagem no texto"
                        >
                            <i className="fa-regular fa-image"></i>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={false}
                            onClick={() =>
                                editor.chain().focus().unsetAllMarks().clearNodes().run()
                            }
                            titulo="Limpar formatação do trecho"
                        >
                            <i className="fa-solid fa-eraser"></i>
                        </BotaoToolbar>
                    </div>

                    {/* Ações à direita: Desfazer, Refazer e Modo Foco */}
                    <div className="flex items-center gap-[4px]">
                        <BotaoToolbar
                            ativo={false}
                            desabilitado={!editor.can().undo()}
                            onClick={() => editor.chain().focus().undo().run()}
                            titulo="Desfazer (Ctrl+Z)"
                        >
                            <i className="fa-solid fa-rotate-left"></i>
                        </BotaoToolbar>

                        <BotaoToolbar
                            ativo={false}
                            desabilitado={!editor.can().redo()}
                            onClick={() => editor.chain().focus().redo().run()}
                            titulo="Refazer (Ctrl+Y)"
                        >
                            <i className="fa-solid fa-rotate-right"></i>
                        </BotaoToolbar>

                        <Separador />

                        <BotaoToolbar
                            ativo={telaCheia}
                            onClick={() => setTelaCheia((v) => !v)}
                            titulo={
                                telaCheia
                                    ? "Sair da tela cheia (Esc)"
                                    : "Expandir editor em tela cheia"
                            }
                        >
                            <i
                                className={`fa-solid ${
                                    telaCheia ? "fa-compress" : "fa-expand"
                                }`}
                            ></i>
                        </BotaoToolbar>
                    </div>
                </div>

                {/* BARRA INLINE DE LINK */}
                {barraLinkAberta && (
                    <div className="px-[12px] py-[8px] bg-branco-amarelado/70 border-t border-marrom-claro/20 flex flex-wrap items-center gap-[8px]">
                        <i className="fa-solid fa-link text-marrom-claro text-[13px]"></i>
                        <input
                            type="url"
                            value={urlLink}
                            onChange={(e) => setUrlLink(e.target.value)}
                            onKeyDown={handleKeyDownLink}
                            autoFocus
                            placeholder="https://exemplo.com"
                            className="flex-1 min-w-[200px] px-[10px] py-[6px] rounded-[6px] border border-marrom-claro/30 bg-white text-[14px] focus:outline-none focus:border-mostarda"
                        />
                        <button
                            type="button"
                            onClick={aplicarLink}
                            className="px-[12px] py-[6px] rounded-[6px] bg-marrom-escuro text-branco text-[13px] font-bold hover:bg-marrom-claro cursor-pointer"
                        >
                            Aplicar
                        </button>
                        {editor.isActive("link") && (
                            <button
                                type="button"
                                onClick={removerLink}
                                className="px-[10px] py-[6px] rounded-[6px] bg-red-600 text-white text-[13px] font-bold hover:bg-red-700 cursor-pointer"
                            >
                                Remover
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setBarraLinkAberta(false)}
                            className="px-[10px] py-[6px] text-[13px] text-cinza-escuro font-bold cursor-pointer"
                        >
                            Fechar
                        </button>
                    </div>
                )}

                {/* BANNER DE UPLOAD DE IMAGEM EM ANDAMENTO / ERRO */}
                {enviandoImagem && (
                    <div className="px-[14px] py-[8px] bg-mostarda/25 border-t border-mostarda/40 text-marrom-escuro text-[13px] font-bold flex items-center gap-[8px]">
                        <i className="fa-solid fa-spinner animate-spin"></i>
                        Enviando e otimizando imagem para o artigo...
                    </div>
                )}

                {erroUpload && (
                    <div className="px-[14px] py-[8px] bg-red-50 border-t border-red-200 text-red-700 text-[13px] flex items-center justify-between gap-[8px]">
                        <span>{erroUpload}</span>
                        <button
                            type="button"
                            onClick={() => setErroUpload(null)}
                            className="font-bold underline cursor-pointer"
                        >
                            Fechar
                        </button>
                    </div>
                )}
            </div>

            {/* ÁREA DE ESCRITA */}
            <div
                className={
                    telaCheia
                        ? "flex-1 overflow-y-auto max-w-[820px] w-full mx-auto bg-white shadow-sm my-[16px] rounded-[10px]"
                        : ""
                }
            >
                <EditorContent editor={editor} />
            </div>

            {/* RODAPÉ COM CONTAGEM E TEMPO DE LEITURA */}
            <div className="px-[16px] py-[8px] bg-gray-50 border-t border-gray-200 rounded-b-[12px] flex flex-wrap items-center justify-between gap-[8px] text-[12px] text-cinza-escuro">
                <span>
                    {estatisticas.palavras}{" "}
                    {estatisticas.palavras === 1 ? "palavra" : "palavras"} •{" "}
                    {estatisticas.caracteres} caracteres
                    {estatisticas.minutosLeitura > 0 &&
                        ` • ~${estatisticas.minutosLeitura} min de leitura`}
                </span>
                <span className="text-cinza-escuro/75">
                    Dica: arraste ou cole (Ctrl+V) fotos direto no texto
                </span>
            </div>

            <input
                ref={inputImagemRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleArquivoImagem}
                className="hidden"
            />
        </div>
    );
}

function BotaoToolbar({
    ativo,
    desabilitado = false,
    onClick,
    titulo,
    children,
}: {
    ativo: boolean;
    desabilitado?: boolean;
    onClick: () => void;
    titulo: string;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            title={titulo}
            aria-label={titulo}
            aria-pressed={ativo}
            disabled={desabilitado}
            onClick={onClick}
            className={
                "min-w-[34px] h-[34px] px-[8px] flex items-center justify-center rounded-[7px] text-[14px] transition-colors duration-150 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed " +
                (ativo
                    ? "bg-marrom-escuro text-branco shadow-sm"
                    : "text-marrom-escuro hover:bg-gray-200/80")
            }
        >
            {children}
        </button>
    );
}

function Separador() {
    return <div className="w-px h-[20px] bg-gray-300 mx-[3px]" />;
}
