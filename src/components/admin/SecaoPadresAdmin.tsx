import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type DragEvent,
    type FormEvent,
} from "react";
import { Link } from "react-router-dom";
import {
    atualizarPadre,
    criarPadre,
    criarPadresEmLote,
    excluirPadre,
    listarTodosPadresAdmin,
} from "../../api/padres";
import { enviarImagem } from "../../api/upload";
import { PADRES_REFERENCIA, type PadreAdmin } from "../../types/padre";

export interface ResumoPadresAdmin {
    total: number;
    ativos: number;
}

interface SecaoPadresAdminProps {
    token: string | null;
    onNaoAutorizado: () => void;
    onResumoChange?: (resumo: ResumoPadresAdmin) => void;
}

export default function SecaoPadresAdmin({
    token,
    onNaoAutorizado,
    onResumoChange,
}: SecaoPadresAdminProps) {
    const [padres, setPadres] = useState<PadreAdmin[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [formularioAberto, setFormularioAberto] = useState(false);
    const [editandoPadre, setEditandoPadre] = useState<PadreAdmin | null>(null);

    const [nome, setNome] = useState("");
    const [periodo, setPeriodo] = useState("");
    const [descricao, setDescricao] = useState("");
    const [citacao, setCitacao] = useState("");
    const [informacaoExtra, setInformacaoExtra] = useState("");
    const [parocoAtual, setParocoAtual] = useState(false);
    const [ordem, setOrdem] = useState(0);

    const inputFotoRef = useRef<HTMLInputElement>(null);
    const [arrastandoFoto, setArrastandoFoto] = useState(false);
    const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
    const [previewFoto, setPreviewFoto] = useState<string | null>(null);

    const [salvando, setSalvando] = useState(false);
    const [importando, setImportando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

    async function carregar() {
        if (!token) return onNaoAutorizado();
        setCarregando(true);
        setErro(null);

        try {
            const lista = await listarTodosPadresAdmin(token);
            setPadres(lista);
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao carregar padres.");
        } finally {
            setCarregando(false);
        }
    }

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

        listarTodosPadresAdmin(token)
            .then((lista) => {
                if (!cancelado) setPadres(lista);
            })
            .catch((err) => {
                if (cancelado) return;
                if (err instanceof Error && err.message === "Não autorizado") {
                    onNaoAutorizado();
                    return;
                }
                setErro(err instanceof Error ? err.message : "Erro ao carregar padres.");
            })
            .finally(() => {
                if (!cancelado) setCarregando(false);
            });

        return () => {
            cancelado = true;
        };
    }, [token, onNaoAutorizado]);

    useEffect(() => {
        if (!onResumoChange) return;
        onResumoChange({
            total: padres.length,
            ativos: padres.filter((p) => p.ativo).length,
        });
    }, [padres, onResumoChange]);

    function limparFormulario() {
        setEditandoPadre(null);
        setNome("");
        setPeriodo("");
        setDescricao("");
        setCitacao("");
        setInformacaoExtra("");
        setParocoAtual(false);
        setOrdem(padres.length);
        setArquivoFoto(null);
        setPreviewFoto(null);
        setErro(null);
    }

    function abrirNovo() {
        limparFormulario();
        setMensagemSucesso(null);
        setFormularioAberto(true);
    }

    function iniciarEdicao(item: PadreAdmin) {
        setEditandoPadre(item);
        setNome(item.nome);
        setPeriodo(item.periodo);
        setDescricao(item.descricao);
        setCitacao(item.citacao ?? "");
        setInformacaoExtra(item.informacaoExtra ?? "");
        setParocoAtual(item.parocoAtual);
        setOrdem(item.ordem);
        setArquivoFoto(null);
        setPreviewFoto(item.foto);
        setErro(null);
        setMensagemSucesso(null);
        setFormularioAberto(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function fecharFormulario() {
        limparFormulario();
        setFormularioAberto(false);
    }

    useEffect(() => {
        return () => {
            if (previewFoto?.startsWith("blob:")) {
                URL.revokeObjectURL(previewFoto);
            }
        };
    }, [previewFoto]);

    function aplicarFoto(arquivo: File | null) {
        if (!arquivo) return;
        if (!arquivo.type.startsWith("image/")) {
            setErro("Selecione uma imagem válida (JPG, PNG, WEBP ou GIF).");
            return;
        }
        setErro(null);
        setArquivoFoto(arquivo);
        setPreviewFoto((anterior) => {
            if (anterior?.startsWith("blob:")) URL.revokeObjectURL(anterior);
            return URL.createObjectURL(arquivo);
        });
    }

    function handleInputFoto(e: ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0] ?? null;
        e.target.value = "";
        aplicarFoto(arquivo);
    }

    function handleDropFoto(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setArrastandoFoto(false);
        aplicarFoto(e.dataTransfer.files?.[0] ?? null);
    }

    async function handleSalvar(e: FormEvent) {
        e.preventDefault();
        if (!token) return onNaoAutorizado();

        setSalvando(true);
        setErro(null);
        setMensagemSucesso(null);

        try {
            let fotoUrl = previewFoto ? (editandoPadre?.foto ?? null) : null;
            if (arquivoFoto) {
                fotoUrl = await enviarImagem(arquivoFoto, token);
            }

            const payload = {
                nome: nome.trim(),
                periodo: periodo.trim(),
                descricao: descricao.trim(),
                citacao: citacao.trim() || null,
                informacaoExtra: informacaoExtra.trim() || null,
                foto: fotoUrl,
                parocoAtual,
                ordem: Number(ordem) || 0,
            };

            if (editandoPadre) {
                await atualizarPadre(editandoPadre.id, payload, token);
                setMensagemSucesso("Dados do padre atualizados com sucesso!");
            } else {
                await criarPadre({ ...payload, ativo: true }, token);
                setMensagemSucesso("Padre adicionado com sucesso!");
            }

            fecharFormulario();
            await carregar();
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao salvar padre.");
        } finally {
            setSalvando(false);
        }
    }

    async function handleImportarPadrao() {
        if (!token) return onNaoAutorizado();
        setImportando(true);
        setErro(null);
        setMensagemSucesso(null);

        try {
            await criarPadresEmLote(
                PADRES_REFERENCIA.map((p) => ({
                    nome: p.nome,
                    periodo: p.periodo,
                    descricao: p.descricao,
                    citacao: p.citacao,
                    informacaoExtra: p.informacaoExtra,
                    // Não grava URLs hasheadas locais do Vite no banco (o site usa a foto embutida como fallback até um upload real)
                    foto: p.foto && /^https?:\/\//i.test(p.foto) ? p.foto : null,
                    parocoAtual: p.parocoAtual,
                    ordem: p.ordem,
                    ativo: true,
                })),
                token
            );
            setMensagemSucesso("Pároco atual importado para o banco com sucesso!");
            await carregar();
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error ? err.message : "Não foi possível importar."
            );
        } finally {
            setImportando(false);
        }
    }

    async function handleAlternarAtivo(item: PadreAdmin) {
        if (!token) return onNaoAutorizado();
        setErro(null);

        try {
            const atualizado = await atualizarPadre(
                item.id,
                { ativo: !item.ativo },
                token
            );
            setPadres((lista) =>
                lista.map((p) => (p.id === item.id ? atualizado : p))
            );
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao atualizar status.");
        }
    }

    async function handleExcluir(item: PadreAdmin) {
        if (!token) return onNaoAutorizado();
        if (!window.confirm(`Deseja realmente remover "${item.nome}"?`)) return;
        setErro(null);

        try {
            await excluirPadre(item.id, token);
            setPadres((lista) => lista.filter((p) => p.id !== item.id));
            if (editandoPadre?.id === item.id) fecharFormulario();
            setMensagemSucesso("Registro removido.");
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao excluir.");
        }
    }

    return (
        <div className="flex flex-col gap-[24px]">
            {/* CABEÇALHO DA SEÇÃO */}
            <div className="bg-branco p-[22px] md:p-[26px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-wrap items-center justify-between gap-[14px]">
                <div>
                    <h2 className="text-marrom-escuro text-[22px] font-bold">
                        Padres e Párocos
                    </h2>
                    <p className="text-cinza-escuro text-[14px]">
                        Gerencie o pároco atual (exibido na Home e no topo) e a galeria histórica de párocos da paróquia.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-[10px]">
                    <Link
                        to="/padres"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-[14px] py-[10px] rounded-[8px] border border-marrom-escuro/25 text-marrom-escuro text-[14px] font-bold hover:bg-marrom-escuro/10"
                    >
                        Ver página de Padres
                    </Link>

                    {!formularioAberto ? (
                        <button
                            type="button"
                            onClick={abrirNovo}
                            className="px-[20px] py-[11px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] hover:bg-marrom-claro inline-flex items-center gap-[8px] cursor-pointer"
                        >
                            <i className="fa-solid fa-plus"></i>
                            Adicionar padre
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={fecharFormulario}
                            className="px-[16px] py-[10px] rounded-[8px] border border-marrom-escuro/30 text-marrom-escuro font-bold text-[14px] hover:bg-marrom-escuro/10 cursor-pointer"
                        >
                            Fechar formulário
                        </button>
                    )}
                </div>
            </div>

            {mensagemSucesso && (
                <div className="bg-green-50 border-l-[4px] border-green-600 text-green-800 px-[18px] py-[12px] rounded-[8px] text-[14px] font-medium flex items-center justify-between">
                    <span>{mensagemSucesso}</span>
                    <button
                        type="button"
                        onClick={() => setMensagemSucesso(null)}
                        className="font-bold cursor-pointer"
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

            {/* FORMULÁRIO DE ADIÇÃO / EDIÇÃO DE PADRE */}
            {formularioAberto && (
                <form
                    onSubmit={handleSalvar}
                    className="bg-branco p-[26px] md:p-[34px] rounded-[12px] shadow-[0_6px_22px_rgba(51,25,5,0.07)] border-t-[5px] border-mostarda grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-[28px] items-start"
                >
                    {/* Coluna da Foto */}
                    <div className="flex flex-col gap-[10px]">
                        <span className="text-marrom-escuro font-bold text-[15px]">
                            Foto do sacerdote
                        </span>

                        {previewFoto ? (
                            <div className="rounded-[12px] overflow-hidden border border-marrom-claro/30 bg-branco-amarelado/40">
                                <img
                                    src={previewFoto}
                                    alt={nome || "Foto do padre"}
                                    className="w-full h-[290px] object-cover"
                                />
                                <div className="p-[10px] bg-white flex items-center justify-between">
                                    <button
                                        type="button"
                                        onClick={() => inputFotoRef.current?.click()}
                                        className="text-[13px] font-bold text-marrom-escuro hover:text-mostarda cursor-pointer"
                                    >
                                        <i className="fa-solid fa-camera mr-[5px]"></i>
                                        Trocar foto
                                    </button>
                                    {arquivoFoto ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setArquivoFoto(null);
                                                setPreviewFoto((anterior) => {
                                                    if (anterior?.startsWith("blob:")) {
                                                        URL.revokeObjectURL(anterior);
                                                    }
                                                    return editandoPadre?.foto ?? null;
                                                });
                                            }}
                                            className="text-[12px] text-red-600 font-bold hover:underline cursor-pointer"
                                        >
                                            Desfazer
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setArquivoFoto(null);
                                                setPreviewFoto(null);
                                            }}
                                            className="text-[12px] text-red-600 font-bold hover:underline cursor-pointer"
                                        >
                                            Remover foto
                                        </button>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div
                                onClick={() => inputFotoRef.current?.click()}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setArrastandoFoto(true);
                                }}
                                onDragLeave={() => setArrastandoFoto(false)}
                                onDrop={handleDropFoto}
                                className={`h-[260px] rounded-[12px] border-2 border-dashed p-[20px] flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                                    arrastandoFoto
                                        ? "border-mostarda bg-mostarda/15"
                                        : "border-marrom-claro/40 bg-branco-amarelado/30 hover:border-mostarda"
                                }`}
                            >
                                <i className="fa-solid fa-user-plus text-[30px] text-marrom-claro mb-[10px]"></i>
                                <p className="text-[14px] font-bold text-marrom-escuro">
                                    Clique ou arraste a foto
                                </p>
                                <p className="text-[12px] text-cinza-escuro mt-[4px]">
                                    JPG, PNG ou WEBP
                                </p>
                            </div>
                        )}

                        <input
                            ref={inputFotoRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={handleInputFoto}
                            className="hidden"
                        />
                    </div>

                    {/* Coluna dos Campos */}
                    <div className="flex flex-col gap-[16px]">
                        <h3 className="text-marrom-escuro text-[22px] font-bold">
                            {editandoPadre ? "Editar Padre" : "Novo Padre"}
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Nome
                                </span>
                                <input
                                    value={nome}
                                    onChange={(e) => setNome(e.target.value)}
                                    required
                                    maxLength={150}
                                    placeholder="Ex: Pe. Gilberto Alvim"
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>

                            <label className="flex flex-col gap-[6px]">
                                <div className="flex items-center justify-between">
                                    <span className="text-marrom-escuro font-bold text-[14px]">
                                        Período ou Cargo
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPeriodo("Pároco Atual");
                                            setParocoAtual(true);
                                        }}
                                        className="text-[11px] font-bold text-marrom-claro hover:text-marrom-escuro underline cursor-pointer"
                                    >
                                        Usar "Pároco Atual"
                                    </button>
                                </div>
                                <input
                                    value={periodo}
                                    onChange={(e) => setPeriodo(e.target.value)}
                                    required
                                    maxLength={120}
                                    placeholder="Ex: Pároco Atual ou 2015 - 2020"
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>
                        </div>

                        <label className="flex flex-col gap-[6px]">
                            <span className="text-marrom-escuro font-bold text-[14px]">
                                Biografia / Descrição pastoral
                            </span>
                            <textarea
                                value={descricao}
                                onChange={(e) => setDescricao(e.target.value)}
                                required
                                rows={4}
                                placeholder="Conte sobre a trajetória e o ministério do sacerdote na paróquia..."
                                className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                            />
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Lema / Citação{" "}
                                    <span className="font-normal text-gray-500">
                                        (opcional)
                                    </span>
                                </span>
                                <input
                                    value={citacao}
                                    onChange={(e) => setCitacao(e.target.value)}
                                    maxLength={300}
                                    placeholder='Ex: "A serviço de Deus e do povo."'
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>

                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Ordem de exibição
                                </span>
                                <input
                                    type="number"
                                    min={0}
                                    value={ordem}
                                    onChange={(e) => setOrdem(Number(e.target.value))}
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>
                        </div>

                        <label className="flex flex-col gap-[6px]">
                            <span className="text-marrom-escuro font-bold text-[14px]">
                                Informação extra / Atendimento{" "}
                                <span className="font-normal text-gray-500">
                                    (opcional)
                                </span>
                            </span>
                            <input
                                value={informacaoExtra}
                                onChange={(e) => setInformacaoExtra(e.target.value)}
                                maxLength={300}
                                placeholder="Ex: Atendimento: Procure a secretaria para agendar."
                                className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                            />
                        </label>

                        <label className="flex items-start gap-[10px] p-[12px] rounded-[9px] bg-branco-amarelado/60 border border-marrom-claro/25 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={parocoAtual}
                                onChange={(e) => setParocoAtual(e.target.checked)}
                                className="mt-[3px]"
                            />
                            <div>
                                <span className="text-marrom-escuro font-bold text-[14px] block">
                                    É o Pároco Atual
                                </span>
                                <span className="text-cinza-escuro text-[12px]">
                                    Aparece em primeiro lugar na página de Padres e atualiza automaticamente a seção "Liderança Espiritual" na Home.
                                </span>
                            </div>
                        </label>

                        {erro && (
                            <p className="text-red-600 text-[14px] font-medium">
                                {erro}
                            </p>
                        )}

                        <div className="flex flex-wrap gap-[10px] pt-[4px]">
                            <button
                                type="submit"
                                disabled={salvando}
                                className="flex-1 py-[12px] px-[22px] rounded-[8px] bg-marrom-escuro text-branco font-bold hover:bg-marrom-claro disabled:opacity-60 cursor-pointer"
                            >
                                {salvando
                                    ? "Salvando..."
                                    : editandoPadre
                                      ? "Salvar alterações"
                                      : "Adicionar padre"}
                            </button>
                            <button
                                type="button"
                                onClick={fecharFormulario}
                                className="py-[12px] px-[18px] rounded-[8px] border border-marrom-escuro/30 text-marrom-escuro font-bold hover:bg-marrom-escuro/10 cursor-pointer"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                </form>
            )}

            {/* LISTA DE PADRES CADASTRADOS */}
            <section className="bg-branco p-[26px] md:p-[32px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-col gap-[18px]">
                <div className="flex flex-wrap items-center justify-between gap-[12px]">
                    <h3 className="text-marrom-escuro text-[20px] font-bold">
                        Sacerdotes cadastrados ({padres.length})
                    </h3>

                    {padres.length === 0 && (
                        <button
                            type="button"
                            disabled={importando}
                            onClick={handleImportarPadrao}
                            className="px-[14px] py-[8px] rounded-[8px] bg-mostarda/35 text-marrom-escuro font-bold text-[13px] hover:bg-mostarda/60 disabled:opacity-60 cursor-pointer"
                        >
                            {importando
                                ? "Importando..."
                                : "Importar pároco atual do site"}
                        </button>
                    )}
                </div>

                {carregando ? (
                    <p className="text-marrom-escuro">Carregando...</p>
                ) : padres.length === 0 ? (
                    <p className="text-cinza-escuro">
                        Nenhum padre salvo no banco ainda (o site está exibindo os dados padrão do Pe. Gilberto Alvim). Clique em{" "}
                        <strong>"Importar pároco atual do site"</strong> para editá-lo ou adicione novos párocos acima.
                    </p>
                ) : (
                    <ul className="flex flex-col gap-[12px] list-none p-0 m-0">
                        {padres.map((p) => (
                            <li
                                key={p.id}
                                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-[14px] p-[16px] rounded-[10px] border ${
                                    p.ativo
                                        ? "bg-branco-amarelado/80 border-marrom-claro/20"
                                        : "bg-gray-100 border-gray-300 opacity-65"
                                }`}
                            >
                                <div className="flex items-center gap-[14px] min-w-0">
                                    {p.foto ? (
                                        <img
                                            src={p.foto}
                                            alt={p.nome}
                                            className="w-[64px] h-[64px] rounded-full object-cover flex-shrink-0 border-2 border-mostarda"
                                        />
                                    ) : (
                                        <div className="w-[64px] h-[64px] rounded-full bg-marrom-escuro/10 text-marrom-escuro flex items-center justify-center text-[22px] flex-shrink-0">
                                            <i className="fa-solid fa-user"></i>
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-[8px]">
                                            <h4 className="text-marrom-escuro font-bold text-[18px]">
                                                {p.nome}
                                            </h4>
                                            {p.parocoAtual && (
                                                <span className="px-[8px] py-[2px] rounded-full bg-mostarda text-marrom-escuro text-[11px] font-bold uppercase">
                                                    Pároco Atual
                                                </span>
                                            )}
                                            {!p.ativo && (
                                                <span className="text-[11px] font-bold uppercase text-gray-600">
                                                    (Oculto)
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[13px] font-bold text-marrom-claro">
                                            {p.periodo}
                                        </p>
                                        <p className="text-[13px] text-cinza-escuro truncate max-w-[520px] mt-[2px]">
                                            {p.descricao}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-[8px] flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => iniciarEdicao(p)}
                                        className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold bg-mostarda/45 text-marrom-escuro hover:bg-mostarda cursor-pointer"
                                    >
                                        Editar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleAlternarAtivo(p)}
                                        className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold border border-marrom-escuro/30 text-marrom-escuro hover:bg-marrom-escuro/10 cursor-pointer"
                                    >
                                        {p.ativo ? "Ocultar" : "Ativar"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleExcluir(p)}
                                        className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                    >
                                        Excluir
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
