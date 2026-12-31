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
    atualizarEvento,
    criarEvento,
    excluirEvento,
    listarTodosEventosAdmin,
} from "../../api/eventos";
import { enviarImagem } from "../../api/upload";
import type { Evento } from "../../types/evento";

export interface ResumoEventosAdmin {
    total: number;
    publicados: number;
}

interface SecaoEventosAdminProps {
    token: string | null;
    onNaoAutorizado: () => void;
    onResumoChange?: (resumo: ResumoEventosAdmin) => void;
}

function isoParaInputLocal(iso: string | null): string {
    if (!iso) return "";
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
        d.getHours()
    )}:${pad(d.getMinutes())}`;
}

function inputLocalParaIso(valor: string): string | null {
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return null;
    return data.toISOString();
}

function formatarDataCurta(iso: string): string {
    return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(iso));
}

export default function SecaoEventosAdmin({
    token,
    onNaoAutorizado,
    onResumoChange,
}: SecaoEventosAdminProps) {
    const [eventos, setEventos] = useState<Evento[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [formularioAberto, setFormularioAberto] = useState(false);
    const [editandoEvento, setEditandoEvento] = useState<Evento | null>(null);

    const [titulo, setTitulo] = useState("");
    const [descricao, setDescricao] = useState("");
    const [inicio, setInicio] = useState("");
    const [fim, setFim] = useState("");
    const [local, setLocal] = useState("");
    const [publicado, setPublicado] = useState(true);

    const inputCapaRef = useRef<HTMLInputElement>(null);
    const [arrastandoCapa, setArrastandoCapa] = useState(false);
    const [arquivoCapa, setArquivoCapa] = useState<File | null>(null);
    const [previewCapa, setPreviewCapa] = useState<string | null>(null);

    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

    async function carregar() {
        if (!token) return onNaoAutorizado();
        setCarregando(true);
        setErro(null);

        try {
            const lista = await listarTodosEventosAdmin(token);
            setEventos(lista);
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao carregar eventos.");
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

        listarTodosEventosAdmin(token)
            .then((lista) => {
                if (!cancelado) setEventos(lista);
            })
            .catch((err) => {
                if (cancelado) return;
                if (err instanceof Error && err.message === "Não autorizado") {
                    onNaoAutorizado();
                    return;
                }
                setErro(err instanceof Error ? err.message : "Erro ao carregar eventos.");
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
            total: eventos.length,
            publicados: eventos.filter((ev) => ev.publicado).length,
        });
    }, [eventos, onResumoChange]);

    function limparFormulario() {
        setEditandoEvento(null);
        setTitulo("");
        setDescricao("");
        setInicio("");
        setFim("");
        setLocal("");
        setPublicado(true);
        setArquivoCapa(null);
        setPreviewCapa(null);
        setErro(null);
    }

    function abrirNovo() {
        limparFormulario();
        setMensagemSucesso(null);
        setFormularioAberto(true);
    }

    function iniciarEdicao(item: Evento) {
        setEditandoEvento(item);
        setTitulo(item.titulo);
        setDescricao(item.descricao);
        setInicio(isoParaInputLocal(item.inicio));
        setFim(isoParaInputLocal(item.fim));
        setLocal(item.local ?? "");
        setPublicado(item.publicado);
        setArquivoCapa(null);
        setPreviewCapa(item.imagemCapa);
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
            if (previewCapa?.startsWith("blob:")) {
                URL.revokeObjectURL(previewCapa);
            }
        };
    }, [previewCapa]);

    function aplicarCapa(arquivo: File | null) {
        if (!arquivo) return;
        if (!arquivo.type.startsWith("image/")) {
            setErro("Selecione uma imagem válida (JPG, PNG, WEBP ou GIF).");
            return;
        }
        setErro(null);
        setArquivoCapa(arquivo);
        setPreviewCapa((anterior) => {
            if (anterior?.startsWith("blob:")) URL.revokeObjectURL(anterior);
            return URL.createObjectURL(arquivo);
        });
    }

    function handleInputCapa(e: ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0] ?? null;
        e.target.value = "";
        aplicarCapa(arquivo);
    }

    function handleDropCapa(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setArrastandoCapa(false);
        aplicarCapa(e.dataTransfer.files?.[0] ?? null);
    }

    async function handleSalvar(e: FormEvent) {
        e.preventDefault();
        if (!token) return onNaoAutorizado();

        if (titulo.trim().length < 3) {
            setErro("Informe um título com pelo menos 3 caracteres.");
            return;
        }

        if (!inicio) {
            setErro("Informe a data e hora de início.");
            return;
        }

        const inicioIso = inputLocalParaIso(inicio);
        const fimIso = fim ? inputLocalParaIso(fim) : null;
        if (!inicioIso || (fim && !fimIso)) {
            setErro("Data/hora informada é inválida.");
            return;
        }

        if (fimIso && new Date(fimIso) < new Date(inicioIso)) {
            setErro("A data de término deve ser igual ou posterior à data de início.");
            return;
        }

        setSalvando(true);
        setErro(null);
        setMensagemSucesso(null);

        try {
            let capaUrl = previewCapa ? (editandoEvento?.imagemCapa ?? null) : null;
            if (arquivoCapa) {
                capaUrl = await enviarImagem(arquivoCapa, token);
            }

            const payload = {
                titulo: titulo.trim(),
                descricao: descricao.trim(),
                inicio: inicioIso,
                fim: fimIso,
                local: local.trim() || null,
                imagemCapa: capaUrl,
                publicado,
            };

            if (editandoEvento) {
                await atualizarEvento(editandoEvento.id, payload, token);
                setMensagemSucesso("Evento atualizado com sucesso!");
            } else {
                await criarEvento(payload, token);
                setMensagemSucesso("Evento criado com sucesso!");
            }

            fecharFormulario();
            await carregar();
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao salvar evento.");
        } finally {
            setSalvando(false);
        }
    }

    async function handleAlternarPublicado(item: Evento) {
        if (!token) return onNaoAutorizado();
        setErro(null);

        try {
            const atualizado = await atualizarEvento(
                item.id,
                { publicado: !item.publicado },
                token
            );
            setEventos((lista) =>
                lista.map((ev) => (ev.id === item.id ? atualizado : ev))
            );
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao atualizar status.");
        }
    }

    async function handleExcluir(item: Evento) {
        if (!token) return onNaoAutorizado();
        if (!window.confirm(`Deseja realmente excluir o evento "${item.titulo}"?`)) {
            return;
        }
        setErro(null);

        try {
            await excluirEvento(item.id, token);
            setEventos((lista) => lista.filter((ev) => ev.id !== item.id));
            if (editandoEvento?.id === item.id) fecharFormulario();
            setMensagemSucesso("Evento excluído.");
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao excluir evento.");
        }
    }

    return (
        <div className="flex flex-col gap-[24px]">
            {/* CABEÇALHO DA SEÇÃO */}
            <div className="bg-branco p-[22px] md:p-[26px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-wrap items-center justify-between gap-[14px]">
                <div>
                    <h2 className="text-marrom-escuro text-[22px] font-bold">
                        Agenda e Eventos Paroquiais
                    </h2>
                    <p className="text-cinza-escuro text-[14px]">
                        Cadastre festas do padroeiro, retiros, quermesses e encontros com data, horário e local.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-[10px]">
                    <Link
                        to="/eventos"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-[14px] py-[10px] rounded-[8px] border border-marrom-escuro/25 text-marrom-escuro text-[14px] font-bold hover:bg-marrom-escuro/10"
                    >
                        Ver página de Eventos
                    </Link>

                    {!formularioAberto ? (
                        <button
                            type="button"
                            onClick={abrirNovo}
                            className="px-[20px] py-[11px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] hover:bg-marrom-claro inline-flex items-center gap-[8px] cursor-pointer"
                        >
                            <i className="fa-solid fa-plus"></i>
                            Novo evento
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

            {/* FORMULÁRIO */}
            {formularioAberto && (
                <form
                    onSubmit={handleSalvar}
                    className="bg-branco p-[26px] md:p-[34px] rounded-[12px] shadow-[0_6px_22px_rgba(51,25,5,0.07)] border-t-[5px] border-mostarda grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-[28px] items-start"
                >
                    {/* Imagem de capa */}
                    <div className="flex flex-col gap-[10px]">
                        <span className="text-marrom-escuro font-bold text-[15px]">
                            Imagem de capa{" "}
                            <span className="font-normal text-gray-500 text-[13px]">
                                (opcional)
                            </span>
                        </span>

                        {previewCapa ? (
                            <div className="rounded-[12px] overflow-hidden border border-marrom-claro/30 bg-branco-amarelado/40">
                                <img
                                    src={previewCapa}
                                    alt={titulo || "Capa do evento"}
                                    className="w-full h-[200px] object-cover"
                                />
                                <div className="p-[10px] bg-white flex items-center justify-between">
                                    <button
                                        type="button"
                                        onClick={() => inputCapaRef.current?.click()}
                                        className="text-[13px] font-bold text-marrom-escuro hover:text-mostarda cursor-pointer"
                                    >
                                        <i className="fa-solid fa-camera mr-[5px]"></i>
                                        Trocar capa
                                    </button>
                                    {arquivoCapa ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setArquivoCapa(null);
                                                setPreviewCapa((anterior) => {
                                                    if (anterior?.startsWith("blob:")) {
                                                        URL.revokeObjectURL(anterior);
                                                    }
                                                    return editandoEvento?.imagemCapa ?? null;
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
                                                setArquivoCapa(null);
                                                setPreviewCapa(null);
                                            }}
                                            className="text-[12px] text-red-600 font-bold hover:underline cursor-pointer"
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
                                className={`h-[200px] rounded-[12px] border-2 border-dashed p-[20px] flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                                    arrastandoCapa
                                        ? "border-mostarda bg-mostarda/15"
                                        : "border-marrom-claro/40 bg-branco-amarelado/30 hover:border-mostarda"
                                }`}
                            >
                                <i className="fa-regular fa-image text-[30px] text-marrom-claro mb-[10px]"></i>
                                <p className="text-[14px] font-bold text-marrom-escuro">
                                    Clique ou arraste a capa
                                </p>
                                <p className="text-[12px] text-cinza-escuro mt-[4px]">
                                    JPG, PNG ou WEBP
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

                    {/* Campos */}
                    <div className="flex flex-col gap-[16px]">
                        <h3 className="text-marrom-escuro text-[22px] font-bold">
                            {editandoEvento ? "Editar Evento" : "Novo Evento"}
                        </h3>

                        <label className="flex flex-col gap-[6px]">
                            <span className="text-marrom-escuro font-bold text-[14px]">
                                Título do evento
                            </span>
                            <input
                                value={titulo}
                                onChange={(e) => setTitulo(e.target.value)}
                                required
                                maxLength={200}
                                placeholder="Ex: Festa de São Fidélis 2027"
                                className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                            />
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Início
                                </span>
                                <input
                                    type="datetime-local"
                                    value={inicio}
                                    onChange={(e) => setInicio(e.target.value)}
                                    required
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>

                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Término{" "}
                                    <span className="font-normal text-gray-500">
                                        (opcional)
                                    </span>
                                </span>
                                <input
                                    type="datetime-local"
                                    value={fim}
                                    onChange={(e) => setFim(e.target.value)}
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>
                        </div>

                        <label className="flex flex-col gap-[6px]">
                            <span className="text-marrom-escuro font-bold text-[14px]">
                                Local{" "}
                                <span className="font-normal text-gray-500">
                                    (opcional)
                                </span>
                            </span>
                            <input
                                value={local}
                                onChange={(e) => setLocal(e.target.value)}
                                maxLength={200}
                                placeholder="Ex: Santuário São Fidélis / Salão Paroquial"
                                className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                            />
                        </label>

                        <label className="flex flex-col gap-[6px]">
                            <span className="text-marrom-escuro font-bold text-[14px]">
                                Descrição / Programação
                            </span>
                            <textarea
                                value={descricao}
                                onChange={(e) => setDescricao(e.target.value)}
                                required
                                rows={5}
                                placeholder="Descreva a programação, horários de missas, atrações e orientações..."
                                className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                            />
                        </label>

                        <label className="flex items-start gap-[10px] p-[12px] rounded-[9px] bg-branco-amarelado/60 border border-marrom-claro/25 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={publicado}
                                onChange={(e) => setPublicado(e.target.checked)}
                                className="mt-[3px]"
                            />
                            <div>
                                <span className="text-marrom-escuro font-bold text-[14px] block">
                                    Publicar imediatamente na Agenda
                                </span>
                                <span className="text-cinza-escuro text-[12px]">
                                    Eventos não publicados ficam salvos como rascunho apenas no painel.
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
                                    : editandoEvento
                                      ? "Salvar alterações"
                                      : "Criar evento"}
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

            {/* LISTA */}
            <section className="bg-branco p-[26px] md:p-[32px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-col gap-[18px]">
                <h3 className="text-marrom-escuro text-[20px] font-bold">
                    Eventos cadastrados ({eventos.length})
                </h3>

                {carregando ? (
                    <p className="text-marrom-escuro">Carregando...</p>
                ) : eventos.length === 0 ? (
                    <p className="text-cinza-escuro">
                        Nenhum evento cadastrado ainda. Clique em{" "}
                        <strong>"Novo evento"</strong> para adicionar o primeiro.
                    </p>
                ) : (
                    <ul className="flex flex-col gap-[12px] list-none p-0 m-0">
                        {eventos.map((ev) => (
                            <li
                                key={ev.id}
                                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-[14px] p-[16px] rounded-[10px] border ${
                                    ev.publicado
                                        ? "bg-branco-amarelado/80 border-marrom-claro/20"
                                        : "bg-gray-100 border-gray-300 opacity-75"
                                }`}
                            >
                                <div className="flex items-center gap-[14px] min-w-0">
                                    {ev.imagemCapa ? (
                                        <img
                                            src={ev.imagemCapa}
                                            alt={ev.titulo}
                                            className="w-[72px] h-[56px] rounded-[8px] object-cover flex-shrink-0 border border-marrom-claro/30"
                                        />
                                    ) : (
                                        <div className="w-[72px] h-[56px] rounded-[8px] bg-marrom-escuro/10 text-marrom-escuro flex items-center justify-center text-[20px] flex-shrink-0">
                                            <i className="fa-regular fa-calendar-days"></i>
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-[8px]">
                                            <h4 className="text-marrom-escuro font-bold text-[17px]">
                                                {ev.titulo}
                                            </h4>
                                            {ev.publicado ? (
                                                <span className="px-[8px] py-[2px] rounded-full bg-green-100 text-green-800 text-[11px] font-bold uppercase">
                                                    Publicado
                                                </span>
                                            ) : (
                                                <span className="px-[8px] py-[2px] rounded-full bg-gray-200 text-gray-700 text-[11px] font-bold uppercase">
                                                    Rascunho
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[13px] font-bold text-marrom-claro mt-[2px]">
                                            {formatarDataCurta(ev.inicio)}
                                            {ev.fim ? ` até ${formatarDataCurta(ev.fim)}` : ""}
                                        </p>
                                        {ev.local && (
                                            <p className="text-[12px] text-cinza-escuro truncate max-w-[480px]">
                                                {ev.local}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-[8px] flex-shrink-0">
                                    {ev.publicado && (
                                        <Link
                                            to={`/eventos/${ev.slug}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-[10px] py-[6px] rounded-[6px] text-[13px] font-bold border border-marrom-escuro/25 text-marrom-escuro hover:bg-marrom-escuro/10"
                                        >
                                            Ver
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => iniciarEdicao(ev)}
                                        className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold bg-mostarda/45 text-marrom-escuro hover:bg-mostarda cursor-pointer"
                                    >
                                        Editar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleAlternarPublicado(ev)}
                                        className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold border border-marrom-escuro/30 text-marrom-escuro hover:bg-marrom-escuro/10 cursor-pointer"
                                    >
                                        {ev.publicado ? "Ocultar" : "Publicar"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleExcluir(ev)}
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
