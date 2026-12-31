import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type DragEvent,
} from "react";
import { Link } from "react-router-dom";
import {
    atualizarArtigo,
    buscarArtigoAdminPorId,
    criarArtigo,
    excluirArtigo,
    listarCategorias,
    listarTodosArtigosAdmin,
} from "../../api/artigos";
import { enviarImagem } from "../../api/upload";
import ArticleCard from "../ArticleCard";
import EditorArtigo from "./EditorArtigo";
import { formatarData } from "../../utils/formatarData";
import {
    CLASSES_CONTEUDO_ARTIGO,
    extrairTextoDeHtml,
    gerarSlugPrevia,
} from "../../utils/estiloConteudoArtigo";
import { sanitizarHtml } from "../../utils/sanitizarHtml";
import {
    CATEGORIAS_PADRAO,
    type ArtigoAdmin,
    type ArtigoAdminResumo,
    type CategoriaArtigo,
    type CategoriaOption,
    type FiltroStatusArtigo,
    type ResumoArtigosAdmin,
} from "../../types/artigo";

export type { ResumoArtigosAdmin };

interface SecaoArtigosAdminProps {
    token: string | null;
    onNaoAutorizado: () => void;
    onResumoChange?: (resumo: ResumoArtigosAdmin) => void;
}

type AbaEstudio = "escrever" | "preview";

const POR_PAGINA_ADMIN = 15;

interface RascunhoLocal {
    titulo: string;
    resumo: string;
    conteudo: string;
    categoria: CategoriaArtigo;
    destaque: boolean;
    salvoEm: string;
}

const CHAVE_RASCUNHO_LOCAL = "paroquia_rascunho_novo_artigo";

const VALORES_CATEGORIA_VALIDOS = new Set<string>(
    CATEGORIAS_PADRAO.map((c) => c.valor)
);

const ROTULOS_POR_VALOR = Object.fromEntries(
    CATEGORIAS_PADRAO.map((c) => [c.valor, c.rotulo])
);

function carregarRascunhoLocal(): RascunhoLocal | null {
    try {
        const bruto = localStorage.getItem(CHAVE_RASCUNHO_LOCAL);
        if (!bruto) return null;
        const dados = JSON.parse(bruto) as RascunhoLocal;
        if (dados.titulo?.trim() || extrairTextoDeHtml(dados.conteudo)) {
            return dados;
        }
    } catch {
        // Ignora JSON inválido
    }
    return null;
}

export default function SecaoArtigosAdmin({
    token,
    onNaoAutorizado,
    onResumoChange,
}: SecaoArtigosAdminProps) {
    const [artigos, setArtigos] = useState<ArtigoAdminResumo[]>([]);
    const [resumoContadores, setResumoContadores] = useState<ResumoArtigosAdmin>({
        total: 0,
        publicados: 0,
        rascunhos: 0,
        destaques: 0,
    });
    const [totalFiltrado, setTotalFiltrado] = useState(0);
    const [pagina, setPagina] = useState(1);
    const [reloadTick, setReloadTick] = useState(0);
    const [chaveCarregada, setChaveCarregada] = useState<string | null>(null);
    const [carregandoEdicaoId, setCarregandoEdicaoId] = useState<string | null>(null);
    const [categorias, setCategorias] = useState<CategoriaOption[]>(CATEGORIAS_PADRAO);

    // Controle do estúdio de escrita
    const [formularioAberto, setFormularioAberto] = useState(false);
    const [abaEstudio, setAbaEstudio] = useState<AbaEstudio>("escrever");
    const [editandoArtigo, setEditandoArtigo] = useState<ArtigoAdmin | null>(null);

    // Campos do artigo
    const [titulo, setTitulo] = useState("");
    const [resumo, setResumo] = useState("");
    const [conteudo, setConteudo] = useState("");
    const [categoria, setCategoria] = useState<CategoriaArtigo>("Noticias");
    const [destaque, setDestaque] = useState(false);

    // Imagem de capa (Drag & Drop + input)
    const inputCapaRef = useRef<HTMLInputElement>(null);
    const [arrastandoCapa, setArrastandoCapa] = useState(false);
    const [arquivoImagem, setArquivoImagem] = useState<File | null>(null);
    const [previewImagem, setPreviewImagem] = useState<string | null>(null);

    // Rascunho local salvo no navegador (leitura síncrona inicial)
    const [rascunhoPendente, setRascunhoPendente] = useState<RascunhoLocal | null>(
        carregarRascunhoLocal
    );
    const [horaAutoSave, setHoraAutoSave] = useState<string | null>(null);

    // Feedback e envio
    const [acaoSalvando, setAcaoSalvando] = useState<"rascunho" | "publicar" | null>(null);
    const [erro, setErro] = useState<string | null>(null);
    const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

    // Filtros da listagem (busca com debounce para a API)
    const [filtroStatus, setFiltroStatus] = useState<FiltroStatusArtigo>("todos");
    const [busca, setBusca] = useState("");
    const [buscaDebounced, setBuscaDebounced] = useState("");

    const chaveAtual = `${pagina}|${filtroStatus}|${buscaDebounced}|${reloadTick}`;
    const carregandoLista = chaveCarregada !== chaveAtual;

    // Carrega categorias públicas uma única vez
    useEffect(() => {
        listarCategorias()
            .then(setCategorias)
            .catch(() => {
                // Usa CATEGORIAS_PADRAO
            });
    }, []);

    // Debounce da busca na listagem administrativa
    useEffect(() => {
        const timer = window.setTimeout(() => {
            const termo = busca.trim();
            setBuscaDebounced((atual) => {
                if (atual === termo) return atual;
                setPagina(1);
                return termo;
            });
        }, 300);

        return () => window.clearTimeout(timer);
    }, [busca]);

    // Busca listagem paginada do admin no backend (sem conteudo)
    useEffect(() => {
        let cancelado = false;

        if (!token) {
            Promise.resolve().then(() => {
                if (!cancelado) onNaoAutorizado();
            });
            return () => {
                cancelado = true;
            };
        }

        listarTodosArtigosAdmin(token, {
            pagina,
            porPagina: POR_PAGINA_ADMIN,
            status: filtroStatus,
            busca: buscaDebounced || undefined,
        })
            .then((resp) => {
                if (cancelado) return;
                if (resp.artigos.length === 0 && pagina > 1 && resp.total > 0) {
                    setPagina((p) => Math.max(1, p - 1));
                    return;
                }
                setArtigos(resp.artigos);
                setTotalFiltrado(resp.total);
                setResumoContadores(resp.resumo);
                onResumoChange?.(resp.resumo);
                setErro(null);
                setChaveCarregada(chaveAtual);
            })
            .catch((err) => {
                if (cancelado) return;
                if (err instanceof Error && err.message === "Não autorizado") {
                    onNaoAutorizado();
                    return;
                }
                setErro(
                    err instanceof Error
                        ? err.message
                        : "Não foi possível carregar os artigos."
                );
                setChaveCarregada(chaveAtual);
            });

        return () => {
            cancelado = true;
        };
    }, [token, pagina, filtroStatus, buscaDebounced, reloadTick, chaveAtual, onNaoAutorizado, onResumoChange]);

    // Auto-save local enquanto cria um NOVO artigo
    useEffect(() => {
        if (!formularioAberto || editandoArtigo) return;

        const textoConteudo = extrairTextoDeHtml(conteudo);
        if (!titulo.trim() && !resumo.trim() && !textoConteudo) return;

        const timer = window.setTimeout(() => {
            const dados: RascunhoLocal = {
                titulo,
                resumo,
                conteudo,
                categoria,
                destaque,
                salvoEm: new Date().toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                }),
            };
            try {
                localStorage.setItem(CHAVE_RASCUNHO_LOCAL, JSON.stringify(dados));
                setHoraAutoSave(dados.salvoEm);
            } catch {
                // Ignora quota cheia
            }
        }, 800);

        return () => window.clearTimeout(timer);
    }, [formularioAberto, editandoArtigo, titulo, resumo, conteudo, categoria, destaque]);

    function limparCampos() {
        setEditandoArtigo(null);
        setAbaEstudio("escrever");
        setTitulo("");
        setResumo("");
        setConteudo("");
        setCategoria("Noticias");
        setDestaque(false);
        setArquivoImagem(null);
        setPreviewImagem(null);
        setHoraAutoSave(null);
        setErro(null);
    }

    function abrirNovoArtigo() {
        limparCampos();
        setMensagemSucesso(null);
        setFormularioAberto(true);
    }

    function restaurarRascunhoLocal() {
        if (!rascunhoPendente) return;
        limparCampos();
        setTitulo(rascunhoPendente.titulo);
        setResumo(rascunhoPendente.resumo);
        setConteudo(rascunhoPendente.conteudo);
        setCategoria(rascunhoPendente.categoria);
        setDestaque(rascunhoPendente.destaque);
        setHoraAutoSave(rascunhoPendente.salvoEm);
        setRascunhoPendente(null);
        setMensagemSucesso(null);
        setFormularioAberto(true);
    }

    function descartarRascunhoLocal() {
        localStorage.removeItem(CHAVE_RASCUNHO_LOCAL);
        setRascunhoPendente(null);
        setHoraAutoSave(null);
    }

    async function iniciarEdicao(artigoResumo: ArtigoAdminResumo) {
        if (!token) return onNaoAutorizado();
        setCarregandoEdicaoId(artigoResumo.id);
        setErro(null);
        setMensagemSucesso(null);

        try {
            const artigo = await buscarArtigoAdminPorId(artigoResumo.id, token);
            setEditandoArtigo(artigo);
            setAbaEstudio("escrever");
            setTitulo(artigo.titulo);
            setResumo(artigo.resumo ?? "");
            setConteudo(artigo.conteudo);
            setCategoria(
                VALORES_CATEGORIA_VALIDOS.has(artigo.categoria)
                    ? (artigo.categoria as CategoriaArtigo)
                    : "Noticias"
            );
            setDestaque(Boolean(artigo.destaque));
            setArquivoImagem(null);
            setPreviewImagem(artigo.imagemCapa);
            setHoraAutoSave(null);
            setFormularioAberto(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error
                    ? err.message
                    : "Não foi possível abrir o artigo para edição."
            );
        } finally {
            setCarregandoEdicaoId(null);
        }
    }

    function pedirFecharFormulario() {
        const temConteudoDigitado = editandoArtigo
            ? titulo.trim() !== editandoArtigo.titulo ||
              resumo.trim() !== (editandoArtigo.resumo ?? "") ||
              conteudo !== editandoArtigo.conteudo ||
              categoria !== (editandoArtigo.categoria as CategoriaArtigo) ||
              destaque !== Boolean(editandoArtigo.destaque) ||
              Boolean(arquivoImagem)
            : Boolean(titulo.trim() || extrairTextoDeHtml(conteudo));

        if (
            temConteudoDigitado &&
            !window.confirm(
                editandoArtigo
                    ? "Descartar as alterações não salvas deste artigo?"
                    : "Fechar o editor? (Seu texto continuará salvo como rascunho neste navegador.)"
            )
        ) {
            return;
        }
        limparCampos();
        setFormularioAberto(false);
        if (!editandoArtigo) {
            try {
                const salvo = localStorage.getItem(CHAVE_RASCUNHO_LOCAL);
                if (salvo) setRascunhoPendente(JSON.parse(salvo) as RascunhoLocal);
            } catch {
                // ignora
            }
        }
    }

    function aplicarArquivoCapa(arquivo: File | null) {
        if (!arquivo) return;
        if (!arquivo.type.startsWith("image/")) {
            setErro("Selecione um arquivo de imagem válido (JPG, PNG, WEBP ou GIF).");
            return;
        }
        setErro(null);
        setArquivoImagem(arquivo);
        setPreviewImagem((anterior) => {
            if (anterior?.startsWith("blob:")) URL.revokeObjectURL(anterior);
            return URL.createObjectURL(arquivo);
        });
    }

    function handleInputCapa(e: ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0] ?? null;
        e.target.value = "";
        aplicarArquivoCapa(arquivo);
    }

    function handleDropCapa(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setArrastandoCapa(false);
        const arquivo = e.dataTransfer.files?.[0] ?? null;
        aplicarArquivoCapa(arquivo);
    }

    function removerNovaCapaSelecionada() {
        setArquivoImagem(null);
        setPreviewImagem((anterior) => {
            if (anterior?.startsWith("blob:")) URL.revokeObjectURL(anterior);
            return editandoArtigo?.imagemCapa ?? null;
        });
    }

    function removerCapaAtual() {
        setArquivoImagem(null);
        setPreviewImagem((anterior) => {
            if (anterior?.startsWith("blob:")) URL.revokeObjectURL(anterior);
            return null;
        });
    }

    useEffect(() => {
        return () => {
            if (previewImagem?.startsWith("blob:")) {
                URL.revokeObjectURL(previewImagem);
            }
        };
    }, [previewImagem]);

    function gerarResumoAutomatico() {
        const texto = extrairTextoDeHtml(conteudo);
        if (!texto) {
            setErro("Escreva o conteúdo do artigo primeiro para gerar o resumo.");
            return;
        }
        setErro(null);
        if (texto.length <= 210) {
            setResumo(texto);
            return;
        }
        const corte = texto.slice(0, 210);
        const ultimoEspaco = corte.lastIndexOf(" ");
        setResumo(`${(ultimoEspaco > 100 ? corte.slice(0, ultimoEspaco) : corte).trim()}...`);
    }

    const salvarArtigo = useCallback(
        async (publicarDestino: boolean) => {
            if (!token) {
                onNaoAutorizado();
                return;
            }
            if (titulo.trim().length < 3) {
                setErro("Informe um título com pelo menos 3 caracteres.");
                setAbaEstudio("escrever");
                return;
            }

            const conteudoSemTags = extrairTextoDeHtml(conteudo);
            if (!conteudoSemTags) {
                setErro("O conteúdo do artigo não pode ficar vazio.");
                setAbaEstudio("escrever");
                return;
            }

            setAcaoSalvando(publicarDestino ? "publicar" : "rascunho");
            setErro(null);
            setMensagemSucesso(null);

            try {
                let imagemCapa: string | null | undefined;
                if (arquivoImagem) {
                    imagemCapa = await enviarImagem(arquivoImagem, token);
                } else if (editandoArtigo && !previewImagem && editandoArtigo.imagemCapa) {
                    imagemCapa = null;
                }

                if (editandoArtigo) {
                    await atualizarArtigo(
                        editandoArtigo.id,
                        {
                            titulo: titulo.trim(),
                            resumo: resumo.trim() || null,
                            conteudo,
                            categoria,
                            publicado: publicarDestino,
                            destaque,
                            ...(imagemCapa !== undefined ? { imagemCapa } : {}),
                        },
                        token
                    );
                    setMensagemSucesso(
                        publicarDestino
                            ? "Artigo atualizado e publicado no site!"
                            : "Artigo salvo como rascunho."
                    );
                } else {
                    await criarArtigo(
                        {
                            titulo: titulo.trim(),
                            resumo: resumo.trim() || undefined,
                            conteudo,
                            categoria,
                            publicado: publicarDestino,
                            destaque,
                            imagemCapa,
                        },
                        token
                    );
                    localStorage.removeItem(CHAVE_RASCUNHO_LOCAL);
                    setRascunhoPendente(null);
                    setMensagemSucesso(
                        publicarDestino
                            ? "Artigo publicado com sucesso no site!"
                            : "Rascunho salvo com sucesso!"
                    );
                }

                limparCampos();
                setFormularioAberto(false);
                setReloadTick((t) => t + 1);
            } catch (err) {
                if (err instanceof Error && err.message === "Não autorizado") {
                    onNaoAutorizado();
                    return;
                }
                setErro(err instanceof Error ? err.message : "Erro ao salvar artigo.");
            } finally {
                setAcaoSalvando(null);
            }
        },
        [
            token,
            titulo,
            resumo,
            conteudo,
            categoria,
            destaque,
            arquivoImagem,
            previewImagem,
            editandoArtigo,
            onNaoAutorizado,
        ]
    );

    // Atalho Ctrl+S / Cmd+S enquanto o estúdio estiver aberto
    useEffect(() => {
        if (!formularioAberto) return;
        function aoAtalhoSalvar(e: globalThis.KeyboardEvent) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                if (acaoSalvando) return;
                const manterPublicado = editandoArtigo ? editandoArtigo.publicado : false;
                void salvarArtigo(manterPublicado);
            }
        }
        window.addEventListener("keydown", aoAtalhoSalvar);
        return () => window.removeEventListener("keydown", aoAtalhoSalvar);
    }, [formularioAberto, acaoSalvando, editandoArtigo, salvarArtigo]);

    async function handleAlternarPublicado(artigo: ArtigoAdminResumo) {
        if (!token) return onNaoAutorizado();
        setErro(null);

        try {
            await atualizarArtigo(
                artigo.id,
                { publicado: !artigo.publicado },
                token
            );
            setReloadTick((t) => t + 1);
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error
                    ? err.message
                    : "Não foi possível alterar o status de publicação."
            );
        }
    }

    async function handleAlternarDestaque(artigo: ArtigoAdminResumo) {
        if (!token) return onNaoAutorizado();
        setErro(null);

        try {
            await atualizarArtigo(
                artigo.id,
                { destaque: !artigo.destaque },
                token
            );
            setReloadTick((t) => t + 1);
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error
                    ? err.message
                    : "Não foi possível alterar o destaque."
            );
        }
    }

    async function handleExcluir(artigo: ArtigoAdminResumo) {
        if (!token) return onNaoAutorizado();
        if (
            !window.confirm(
                `Deseja realmente excluir o artigo "${artigo.titulo}"? Esta ação não pode ser desfeita.`
            )
        ) {
            return;
        }
        setErro(null);

        try {
            await excluirArtigo(artigo.id, token);
            if (editandoArtigo?.id === artigo.id) {
                limparCampos();
                setFormularioAberto(false);
            }
            setMensagemSucesso("Artigo excluído.");
            setReloadTick((t) => t + 1);
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao excluir artigo.");
        }
    }

    const totalPaginas = Math.max(1, Math.ceil(totalFiltrado / POR_PAGINA_ADMIN));

    const slugPrevia = editandoArtigo?.slug ?? gerarSlugPrevia(titulo);
    const dataHojeFormatada = formatarData(new Date().toISOString());

    return (
        <div className="flex flex-col gap-[24px]">
            {/* CABEÇALHO DA SEÇÃO */}
            <div className="bg-branco p-[22px] md:p-[26px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-wrap items-center justify-between gap-[14px]">
                <div>
                    <h2 className="text-marrom-escuro text-[22px] font-bold">
                        Artigos e Publicações
                    </h2>
                    <p className="text-cinza-escuro text-[14px]">
                        Escreva notícias, homilias e avisos com pré-visualização em tempo real antes de publicar.
                    </p>
                </div>

                {!formularioAberto ? (
                    <button
                        type="button"
                        onClick={abrirNovoArtigo}
                        className="px-[22px] py-[12px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[15px] hover:bg-marrom-claro transition-colors inline-flex items-center gap-[8px] shadow-sm cursor-pointer"
                    >
                        <i className="fa-solid fa-pen-nib"></i>
                        Escrever novo artigo
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={pedirFecharFormulario}
                        className="px-[16px] py-[10px] rounded-[8px] border border-marrom-escuro/30 text-marrom-escuro font-bold text-[14px] hover:bg-marrom-escuro/10 transition-colors cursor-pointer"
                    >
                        Voltar para a lista
                    </button>
                )}
            </div>

            {/* BANNER DE RASCUNHO LOCAL RECUPERÁVEL */}
            {!formularioAberto && rascunhoPendente && (
                <div className="bg-mostarda/20 border-l-[5px] border-mostarda p-[18px] rounded-[10px] flex flex-wrap items-center justify-between gap-[12px]">
                    <div>
                        <p className="text-marrom-escuro font-bold text-[15px]">
                            <i className="fa-regular fa-floppy-disk mr-[7px]"></i>
                            Você tem um rascunho não enviado salvo neste navegador
                        </p>
                        <p className="text-cinza-escuro text-[13px] mt-[2px]">
                            {rascunhoPendente.titulo
                                ? `"${rascunhoPendente.titulo}"`
                                : "(Sem título)"}{" "}
                            • salvo às {rascunhoPendente.salvoEm}
                        </p>
                    </div>

                    <div className="flex items-center gap-[8px]">
                        <button
                            type="button"
                            onClick={restaurarRascunhoLocal}
                            className="px-[14px] py-[8px] rounded-[7px] bg-marrom-escuro text-branco text-[13px] font-bold hover:bg-marrom-claro cursor-pointer"
                        >
                            Continuar escrevendo
                        </button>
                        <button
                            type="button"
                            onClick={descartarRascunhoLocal}
                            className="px-[12px] py-[8px] rounded-[7px] text-cinza-escuro hover:text-red-700 text-[13px] font-bold cursor-pointer"
                        >
                            Descartar
                        </button>
                    </div>
                </div>
            )}

            {mensagemSucesso && (
                <div className="bg-green-50 border-l-[4px] border-green-600 text-green-800 px-[18px] py-[12px] rounded-[8px] text-[14px] font-medium flex items-center justify-between">
                    <span>{mensagemSucesso}</span>
                    <button
                        type="button"
                        onClick={() => setMensagemSucesso(null)}
                        className="text-green-800 font-bold cursor-pointer"
                    >
                        ✕
                    </button>
                </div>
            )}

            {erro && !formularioAberto && (
                <div className="bg-red-50 border-l-[4px] border-red-600 text-red-800 px-[18px] py-[12px] rounded-[8px] text-[14px] font-medium">
                    {erro}
                </div>
            )}

            {/* =========================================================
                ESTÚDIO DE CRIAÇÃO E EDIÇÃO DE ARTIGO
            ========================================================= */}
            {formularioAberto && (
                <div className="bg-branco rounded-[14px] shadow-[0_8px_28px_rgba(51,25,5,0.08)] border-t-[5px] border-mostarda overflow-hidden">
                    {/* Barra Superior do Estúdio: Modo Escrever / Pré-visualizar + Ações */}
                    <div className="px-[22px] md:px-[30px] py-[16px] bg-branco-amarelado/55 border-b border-marrom-claro/20 flex flex-wrap items-center justify-between gap-[14px]">
                        <div className="flex items-center gap-[12px] flex-wrap">
                            {/* Seletor Escrever vs Pré-visualizar */}
                            <div className="inline-flex rounded-[9px] bg-branco p-[4px] border border-marrom-claro/25">
                                <button
                                    type="button"
                                    onClick={() => setAbaEstudio("escrever")}
                                    className={`px-[14px] py-[7px] rounded-[6px] text-[14px] font-bold inline-flex items-center gap-[6px] transition-colors cursor-pointer ${
                                        abaEstudio === "escrever"
                                            ? "bg-marrom-escuro text-branco"
                                            : "text-marrom-escuro hover:bg-branco-amarelado"
                                    }`}
                                >
                                    <i className="fa-solid fa-pen"></i>
                                    Escrever
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAbaEstudio("preview")}
                                    className={`px-[14px] py-[7px] rounded-[6px] text-[14px] font-bold inline-flex items-center gap-[6px] transition-colors cursor-pointer ${
                                        abaEstudio === "preview"
                                            ? "bg-marrom-escuro text-branco"
                                            : "text-marrom-escuro hover:bg-branco-amarelado"
                                    }`}
                                >
                                    <i className="fa-regular fa-eye"></i>
                                    Pré-visualizar
                                </button>
                            </div>

                            {editandoArtigo ? (
                                <span
                                    className={`px-[10px] py-[4px] rounded-full text-[12px] font-bold uppercase ${
                                        editandoArtigo.publicado
                                            ? "bg-green-100 text-green-800"
                                            : "bg-gray-200 text-gray-700"
                                    }`}
                                >
                                    Editando:{" "}
                                    {editandoArtigo.publicado ? "Publicado" : "Rascunho"}
                                </span>
                            ) : (
                                horaAutoSave && (
                                    <span className="text-[12px] text-cinza-escuro flex items-center gap-[5px]">
                                        <i className="fa-solid fa-check text-green-700"></i>
                                        Rascunho salvo localmente às {horaAutoSave}
                                    </span>
                                )
                            )}
                        </div>

                        {/* Botões claros: Salvar Rascunho vs Publicar */}
                        <div className="flex flex-wrap items-center gap-[10px]">
                            <button
                                type="button"
                                disabled={acaoSalvando !== null}
                                onClick={() => void salvarArtigo(false)}
                                className="px-[16px] py-[10px] rounded-[8px] bg-white border border-marrom-escuro/30 text-marrom-escuro font-bold text-[14px] hover:bg-branco-amarelado disabled:opacity-60 transition-colors cursor-pointer"
                            >
                                {acaoSalvando === "rascunho" ? (
                                    <>
                                        <i className="fa-solid fa-spinner animate-spin mr-[6px]"></i>
                                        Salvando...
                                    </>
                                ) : editandoArtigo?.publicado ? (
                                    "Mover para Rascunho"
                                ) : (
                                    "Salvar Rascunho"
                                )}
                            </button>

                            <button
                                type="button"
                                disabled={acaoSalvando !== null}
                                onClick={() => void salvarArtigo(true)}
                                className="px-[20px] py-[10px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] hover:bg-marrom-claro disabled:opacity-60 transition-colors shadow-sm inline-flex items-center gap-[7px] cursor-pointer"
                            >
                                {acaoSalvando === "publicar" ? (
                                    <>
                                        <i className="fa-solid fa-spinner animate-spin"></i>
                                        Publicando...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa-solid fa-paper-plane text-[12px]"></i>
                                        {editandoArtigo?.publicado
                                            ? "Atualizar Publicação"
                                            : "Publicar Agora"}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {erro && (
                        <div className="mx-[22px] md:mx-[30px] mt-[18px] bg-red-50 border-l-[4px] border-red-600 text-red-800 px-[16px] py-[12px] rounded-[8px] text-[14px] font-medium">
                            {erro}
                        </div>
                    )}

                    {/* ABA 1: MODO ESCREVER (mantido montado para preservar histórico de Undo/Redo do TipTap) */}
                    <div
                        className={
                            abaEstudio === "escrever"
                                ? "p-[22px] md:p-[30px] grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-[28px] items-start"
                                : "hidden"
                        }
                    >
                            {/* COLUNA PRINCIPAL: TÍTULO + EDITOR */}
                            <div className="flex flex-col gap-[16px] min-w-0">
                                <div>
                                    <input
                                        value={titulo}
                                        onChange={(e) => setTitulo(e.target.value)}
                                        maxLength={250}
                                        placeholder="Digite o título do artigo aqui..."
                                        className="w-full px-[16px] py-[14px] rounded-[10px] border border-marrom-claro/35 bg-white text-marrom-escuro text-[22px] md:text-[26px] font-bold placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:border-mostarda focus:ring-2 focus:ring-mostarda/20"
                                    />
                                    {slugPrevia && (
                                        <p className="text-[12px] text-cinza-escuro mt-[6px] px-[4px] truncate">
                                            <i className="fa-solid fa-link text-marrom-claro mr-[5px]"></i>
                                            Endereço no site:{" "}
                                            <span className="font-semibold text-marrom-escuro">
                                                /artigos/{slugPrevia}
                                            </span>
                                        </p>
                                    )}
                                </div>

                                <EditorArtigo
                                    value={conteudo}
                                    onChange={setConteudo}
                                    token={token}
                                    onNaoAutorizado={onNaoAutorizado}
                                />
                            </div>

                            {/* COLUNA LATERAL: CAPA, CATEGORIA, RESUMO E DESTAQUE */}
                            <aside className="flex flex-col gap-[20px] bg-branco-amarelado/55 p-[20px] rounded-[12px] border border-marrom-claro/20">
                                {/* 1. Imagem de Capa com Drag & Drop */}
                                <div className="flex flex-col gap-[8px]">
                                    <span className="text-marrom-escuro font-bold text-[15px]">
                                        Imagem de capa
                                    </span>

                                    {previewImagem ? (
                                        <div className="relative rounded-[10px] overflow-hidden border border-marrom-claro/30 bg-white group">
                                            <img
                                                src={previewImagem}
                                                alt="Pré-visualização da capa"
                                                className="w-full h-[170px] object-cover"
                                            />
                                            <div className="p-[10px] bg-white flex items-center justify-between gap-[8px]">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        inputCapaRef.current?.click()
                                                    }
                                                    className="text-[13px] font-bold text-marrom-escuro hover:text-mostarda cursor-pointer"
                                                >
                                                    <i className="fa-solid fa-camera mr-[5px]"></i>
                                                    Trocar imagem
                                                </button>

                                                {arquivoImagem ? (
                                                    <button
                                                        type="button"
                                                        onClick={removerNovaCapaSelecionada}
                                                        className="text-[12px] font-bold text-red-600 hover:underline cursor-pointer"
                                                    >
                                                        Desfazer troca
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={removerCapaAtual}
                                                        className="text-[12px] font-bold text-red-600 hover:underline cursor-pointer"
                                                    >
                                                        Remover capa
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div
                                            onClick={() => inputCapaRef.current?.click()}
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                setArrastandoCapa(true);
                                            }}
                                            onDragLeave={() => setArrastandoCapa(false)}
                                            onDrop={handleDropCapa}
                                            className={`rounded-[10px] border-2 border-dashed p-[22px] text-center cursor-pointer transition-colors ${
                                                arrastandoCapa
                                                    ? "border-mostarda bg-mostarda/15"
                                                    : "border-marrom-claro/40 bg-white hover:border-mostarda"
                                            }`}
                                        >
                                            <i className="fa-regular fa-image text-[28px] text-marrom-claro mb-[8px]"></i>
                                            <p className="text-[14px] font-bold text-marrom-escuro">
                                                Clique ou arraste uma foto
                                            </p>
                                            <p className="text-[12px] text-cinza-escuro mt-[2px]">
                                                JPG, PNG, WEBP ou GIF (otimizada automaticamente)
                                            </p>
                                        </div>
                                    )}

                                    <input
                                        ref={inputCapaRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        onChange={handleInputCapa}
                                        className="hidden"
                                    />
                                </div>

                                {/* 2. Categoria em Pílulas Visuais */}
                                <div className="flex flex-col gap-[8px]">
                                    <span className="text-marrom-escuro font-bold text-[15px]">
                                        Categoria
                                    </span>
                                    <div className="flex flex-wrap gap-[7px]">
                                        {categorias.map((cat) => (
                                            <button
                                                key={cat.valor}
                                                type="button"
                                                onClick={() => setCategoria(cat.valor)}
                                                className={`px-[12px] py-[6px] rounded-full text-[13px] font-bold transition-colors cursor-pointer ${
                                                    categoria === cat.valor
                                                        ? "bg-marrom-escuro text-branco"
                                                        : "bg-white text-marrom-escuro border border-marrom-claro/30 hover:bg-mostarda/25"
                                                }`}
                                            >
                                                {cat.rotulo}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* 3. Resumo com botão de geração automática */}
                                <div className="flex flex-col gap-[6px]">
                                    <div className="flex items-center justify-between gap-[8px]">
                                        <span className="text-marrom-escuro font-bold text-[15px]">
                                            Resumo
                                        </span>
                                        <button
                                            type="button"
                                            onClick={gerarResumoAutomatico}
                                            className="text-[12px] font-bold text-marrom-escuro bg-mostarda/35 hover:bg-mostarda/60 px-[9px] py-[3px] rounded-full transition-colors cursor-pointer"
                                        >
                                            <i className="fa-solid fa-wand-magic-sparkles mr-[4px]"></i>
                                            Gerar do texto
                                        </button>
                                    </div>

                                    <textarea
                                        value={resumo}
                                        onChange={(e) => setResumo(e.target.value)}
                                        rows={4}
                                        maxLength={500}
                                        placeholder="Breve chamada que aparece na listagem de artigos..."
                                        className="px-[12px] py-[10px] rounded-[8px] border border-marrom-claro/35 bg-white text-[14px] focus:outline-none focus:border-mostarda"
                                    />
                                    <span className="text-[11px] text-cinza-escuro text-right">
                                        {resumo.length}/500 caracteres
                                    </span>
                                </div>

                                {/* 4. Destaque */}
                                <label className="flex items-start gap-[10px] p-[12px] rounded-[9px] bg-white border border-marrom-claro/25 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={destaque}
                                        onChange={(e) => setDestaque(e.target.checked)}
                                        className="mt-[3px]"
                                    />
                                    <div>
                                        <span className="text-marrom-escuro font-bold text-[14px] block">
                                            Destacar publicação
                                        </span>
                                        <span className="text-cinza-escuro text-[12px]">
                                            Exibe o selo dourado de destaque na listagem.
                                        </span>
                                    </div>
                                </label>

                                <p className="text-[12px] text-cinza-escuro/80 text-center">
                                    Atalho: pressione <strong>Ctrl + S</strong> para salvar rapidamente.
                                </p>
                            </aside>
                    </div>

                    {/* ABA 2: PRÉ-VISUALIZAÇÃO FIEL AO SITE */}
                    {abaEstudio === "preview" && (
                        <div className="p-[22px] md:p-[36px] bg-branco-amarelado/40 flex flex-col gap-[32px]">
                            {/* Prévia do Card na Listagem */}
                            <div
                                className="max-w-[780px] w-full mx-auto"
                                onClick={(e) => e.preventDefault()}
                            >
                                <span className="text-[12px] font-bold uppercase tracking-wider text-marrom-claro block mb-[10px]">
                                    1. Como aparecerá na lista de artigos
                                </span>
                                <ArticleCard
                                    titulo={titulo.trim() || "Título do seu artigo"}
                                    descricao={
                                        resumo.trim() ||
                                        extrairTextoDeHtml(conteudo).slice(0, 180) ||
                                        "O resumo do artigo aparecerá aqui..."
                                    }
                                    data={dataHojeFormatada}
                                    linkUrl="/artigos"
                                    imagem={previewImagem}
                                    categoria={categoria}
                                    destaque={destaque}
                                />
                            </div>

                            {/* Prévia da Página Completa do Artigo */}
                            <div className="max-w-[780px] w-full mx-auto">
                                <span className="text-[12px] font-bold uppercase tracking-wider text-marrom-claro block mb-[10px]">
                                    2. Como aparecerá na leitura completa
                                </span>
                                <article className="bg-branco p-[30px] md:p-[48px] rounded-[10px] shadow-[0_4px_15px_rgba(0,0,0,0.05)]">
                                    <span className="text-marrom-claro text-[14px] font-bold uppercase tracking-widest mb-[15px] block">
                                        {ROTULOS_POR_VALOR[categoria] ?? categoria} · Publicado em{" "}
                                        {dataHojeFormatada}
                                    </span>

                                    <h1 className="text-marrom-escuro text-[30px] md:text-[40px] font-bold mb-[24px] leading-tight">
                                        {titulo.trim() || "Título do seu artigo"}
                                    </h1>

                                    {previewImagem && (
                                        <img
                                            src={previewImagem}
                                            alt={titulo || "Capa"}
                                            className="w-full max-h-[400px] object-cover rounded-[8px] mb-[32px]"
                                        />
                                    )}

                                    {extrairTextoDeHtml(conteudo) ? (
                                        <div
                                            className={CLASSES_CONTEUDO_ARTIGO}
                                            dangerouslySetInnerHTML={{
                                                __html: sanitizarHtml(conteudo),
                                            }}
                                        />
                                    ) : (
                                        <p className="text-cinza-escuro/60 italic">
                                            Ainda não há conteúdo escrito para pré-visualizar.
                                        </p>
                                    )}
                                </article>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* =========================================================
                LISTAGEM E GERENCIAMENTO DOS ARTIGOS EXISTENTES
            ========================================================= */}
            <section className="bg-branco p-[26px] md:p-[32px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-col gap-[20px]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-[14px]">
                    <div className="flex flex-wrap gap-[8px]">
                        {(
                            [
                                { id: "todos", rotulo: `Todos (${resumoContadores.total})` },
                                {
                                    id: "publicados",
                                    rotulo: `Publicados (${resumoContadores.publicados})`,
                                },
                                {
                                    id: "rascunhos",
                                    rotulo: `Rascunhos (${resumoContadores.rascunhos})`,
                                },
                                {
                                    id: "destaques",
                                    rotulo: `Destaques (${resumoContadores.destaques})`,
                                },
                            ] as Array<{ id: FiltroStatusArtigo; rotulo: string }>
                        ).map((aba) => (
                            <button
                                key={aba.id}
                                type="button"
                                onClick={() => {
                                    setFiltroStatus(aba.id);
                                    setPagina(1);
                                }}
                                className={`px-[14px] py-[7px] rounded-full text-[13px] font-bold transition-colors cursor-pointer ${
                                    filtroStatus === aba.id
                                        ? "bg-marrom-escuro text-branco"
                                        : "bg-branco-amarelado text-marrom-escuro hover:bg-mostarda/30"
                                }`}
                            >
                                {aba.rotulo}
                            </button>
                        ))}
                    </div>

                    <input
                        type="search"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Filtrar por título..."
                        className="px-[14px] py-[8px] rounded-[8px] border border-gray-300 text-[14px] focus:outline-none focus:border-mostarda md:w-[240px]"
                    />
                </div>

                {carregandoLista ? (
                    <p className="text-marrom-escuro">Carregando artigos...</p>
                ) : resumoContadores.total === 0 ? (
                    <div className="text-center py-[28px] text-cinza-escuro">
                        <p className="mb-[12px]">Nenhum artigo cadastrado ainda.</p>
                        {!formularioAberto && (
                            <button
                                type="button"
                                onClick={abrirNovoArtigo}
                                className="px-[20px] py-[10px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] cursor-pointer"
                            >
                                Criar primeiro artigo
                            </button>
                        )}
                    </div>
                ) : artigos.length === 0 ? (
                    <p className="text-cinza-escuro">
                        Nenhum artigo encontrado para o filtro selecionado.
                    </p>
                ) : (
                    <>
                        <ul className="flex flex-col gap-[12px] list-none p-0 m-0">
                            {artigos.map((artigo) => (
                                <li
                                    key={artigo.id}
                                    className="flex flex-col md:flex-row md:items-center justify-between gap-[14px] p-[16px] rounded-[10px] bg-branco-amarelado/80 border border-marrom-claro/20"
                                >
                                    <div className="flex items-start gap-[14px] min-w-0">
                                        {artigo.imagemCapa && (
                                            <img
                                                src={artigo.imagemCapa}
                                                alt={artigo.titulo}
                                                className="w-[72px] h-[56px] object-cover rounded-[6px] flex-shrink-0 hidden sm:block"
                                            />
                                        )}

                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-[8px] mb-[4px]">
                                                <span
                                                    className={`px-[8px] py-[2px] rounded-full text-[11px] font-bold uppercase ${
                                                        artigo.publicado
                                                            ? "bg-green-700 text-white"
                                                            : "bg-gray-500 text-white"
                                                    }`}
                                                >
                                                    {artigo.publicado ? "Publicado" : "Rascunho"}
                                                </span>

                                                <span className="px-[8px] py-[2px] rounded-full bg-branco text-marrom-escuro border border-marrom-claro/30 text-[11px] font-bold uppercase">
                                                    {ROTULOS_POR_VALOR[artigo.categoria] ??
                                                        artigo.categoria}
                                                </span>

                                                {artigo.destaque && (
                                                    <span className="px-[8px] py-[2px] rounded-full bg-mostarda text-marrom-escuro text-[11px] font-bold uppercase">
                                                        Destaque
                                                    </span>
                                                )}
                                            </div>

                                            <h4 className="text-marrom-escuro font-bold text-[17px] leading-snug">
                                                {artigo.titulo}
                                            </h4>

                                            <p className="text-[12px] text-cinza-escuro mt-[2px]">
                                                {artigo.dataPublicacao
                                                    ? `Publicado em ${formatarData(artigo.dataPublicacao)}`
                                                    : `Criado em ${formatarData(artigo.criadoEm)}`}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-[8px] flex-shrink-0">
                                        {artigo.publicado && (
                                            <Link
                                                to={`/artigos/${artigo.slug}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-[11px] py-[6px] rounded-[6px] text-[13px] font-bold border border-marrom-escuro/25 text-marrom-escuro hover:bg-marrom-escuro/10"
                                            >
                                                Ver
                                            </Link>
                                        )}

                                        <button
                                            type="button"
                                            disabled={carregandoEdicaoId === artigo.id}
                                            onClick={() => void iniciarEdicao(artigo)}
                                            className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold bg-mostarda/45 text-marrom-escuro hover:bg-mostarda disabled:opacity-60 cursor-pointer"
                                        >
                                            {carregandoEdicaoId === artigo.id
                                                ? "Abrindo..."
                                                : "Editar"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleAlternarPublicado(artigo)}
                                            className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold border border-marrom-escuro/30 text-marrom-escuro hover:bg-marrom-escuro/10 cursor-pointer"
                                        >
                                            {artigo.publicado ? "Despublicar" : "Publicar"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleAlternarDestaque(artigo)}
                                            title="Alternar destaque"
                                            className={`px-[10px] py-[6px] rounded-[6px] text-[13px] font-bold cursor-pointer ${
                                                artigo.destaque
                                                    ? "bg-mostarda text-marrom-escuro"
                                                    : "border border-marrom-escuro/25 text-marrom-escuro hover:bg-mostarda/25"
                                            }`}
                                        >
                                            <i className="fa-solid fa-star"></i>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleExcluir(artigo)}
                                            className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                        >
                                            Excluir
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        {totalPaginas > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-[12px] pt-[12px] border-t border-marrom-claro/20">
                                <span className="text-[13px] text-cinza-escuro">
                                    Página {pagina} de {totalPaginas} ({totalFiltrado}{" "}
                                    {totalFiltrado === 1 ? "artigo" : "artigos"})
                                </span>
                                <div className="flex items-center gap-[8px]">
                                    <button
                                        type="button"
                                        disabled={pagina <= 1}
                                        onClick={() => setPagina((p) => Math.max(1, p - 1))}
                                        className="px-[14px] py-[7px] rounded-[7px] border border-marrom-escuro/30 text-marrom-escuro text-[13px] font-bold hover:bg-marrom-escuro/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        Anterior
                                    </button>
                                    <button
                                        type="button"
                                        disabled={pagina >= totalPaginas}
                                        onClick={() =>
                                            setPagina((p) => Math.min(totalPaginas, p + 1))
                                        }
                                        className="px-[14px] py-[7px] rounded-[7px] border border-marrom-escuro/30 text-marrom-escuro text-[13px] font-bold hover:bg-marrom-escuro/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        Próxima
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </section>
        </div>
    );
}
