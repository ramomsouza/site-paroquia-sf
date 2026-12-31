import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type ChangeEvent,
    type DragEvent,
    type FormEvent,
} from "react";
import { Link } from "react-router-dom";
import {
    atualizarIgreja,
    criarIgreja,
    criarIgrejasEmLote,
    excluirIgreja,
    listarTodasIgrejasAdmin,
} from "../../api/igrejas";
import { enviarImagem } from "../../api/upload";
import { gerarSlugPrevia } from "../../utils/estiloConteudoArtigo";
import {
    extrairSrcMapaEmbed,
    IGREJAS_REFERENCIA,
    obterUrlPaginaIgreja,
    type IgrejaAdmin,
} from "../../types/igreja";

export interface ResumoIgrejasAdmin {
    total: number;
    ativas: number;
}

interface SecaoIgrejasAdminProps {
    token: string | null;
    onNaoAutorizado: () => void;
    onResumoChange?: (resumo: ResumoIgrejasAdmin) => void;
}

export default function SecaoIgrejasAdmin({
    token,
    onNaoAutorizado,
    onResumoChange,
}: SecaoIgrejasAdminProps) {
    const [igrejas, setIgrejas] = useState<IgrejaAdmin[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [formularioAberto, setFormularioAberto] = useState(false);
    const [editandoIgreja, setEditandoIgreja] = useState<IgrejaAdmin | null>(null);

    // Campos do formulário
    const [nome, setNome] = useState("");
    const [resumoCard, setResumoCard] = useState("");
    const [descricao, setDescricao] = useState("");
    const [historia, setHistoria] = useState("");
    const [horarioMissa, setHorarioMissa] = useState("");
    const [endereco, setEndereco] = useState("");
    const [distanciaSantuario, setDistanciaSantuario] = useState("");
    const [mapaEmbedInput, setMapaEmbedInput] = useState("");
    const [oracaoFinal, setOracaoFinal] = useState("");
    const [ehMatriz, setEhMatriz] = useState(false);
    const [ordem, setOrdem] = useState(0);

    // Imagem de capa (card da Home)
    const inputCapaRef = useRef<HTMLInputElement>(null);
    const [arrastandoCapa, setArrastandoCapa] = useState(false);
    const [arquivoCapa, setArquivoCapa] = useState<File | null>(null);
    const [previewCapa, setPreviewCapa] = useState<string | null>(null);

    // Galeria de fotos adicionais (fachada, interior, imagem do padroeiro)
    const inputGaleriaRef = useRef<HTMLInputElement>(null);
    const [galeriaUrls, setGaleriaUrls] = useState<string[]>([]);
    const [enviandoGaleria, setEnviandoGaleria] = useState(false);

    // Feedback e busca
    const [busca, setBusca] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [importando, setImportando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

    async function carregar() {
        if (!token) return onNaoAutorizado();
        setCarregando(true);
        setErro(null);

        try {
            const lista = await listarTodasIgrejasAdmin(token);
            setIgrejas(lista);
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao carregar igrejas.");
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

        listarTodasIgrejasAdmin(token)
            .then((lista) => {
                if (!cancelado) setIgrejas(lista);
            })
            .catch((err) => {
                if (cancelado) return;
                if (err instanceof Error && err.message === "Não autorizado") {
                    onNaoAutorizado();
                    return;
                }
                setErro(err instanceof Error ? err.message : "Erro ao carregar igrejas.");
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
            total: igrejas.length,
            ativas: igrejas.filter((i) => i.ativo).length,
        });
    }, [igrejas, onResumoChange]);

    function limparFormulario() {
        setEditandoIgreja(null);
        setNome("");
        setResumoCard("");
        setDescricao("");
        setHistoria("");
        setHorarioMissa("Verificar na Agenda Semanal");
        setEndereco("");
        setDistanciaSantuario("");
        setMapaEmbedInput("");
        setOracaoFinal("");
        setEhMatriz(false);
        setOrdem(igrejas.length);
        setArquivoCapa(null);
        setPreviewCapa(null);
        setGaleriaUrls([]);
        setErro(null);
    }

    function abrirNovaIgreja() {
        limparFormulario();
        setMensagemSucesso(null);
        setFormularioAberto(true);
    }

    function iniciarEdicao(item: IgrejaAdmin) {
        setEditandoIgreja(item);
        setNome(item.nome);
        setResumoCard(item.resumoCard);
        setDescricao(item.descricao);
        setHistoria(item.historia ?? "");
        setHorarioMissa(item.horarioMissa ?? "");
        setEndereco(item.endereco ?? "");
        setDistanciaSantuario(item.distanciaSantuario ?? "");
        setMapaEmbedInput(item.mapaEmbedUrl ?? "");
        setOracaoFinal(item.oracaoFinal ?? "");
        setEhMatriz(item.ehMatriz);
        setOrdem(item.ordem);
        setArquivoCapa(null);
        setPreviewCapa(item.imagemCapa);
        setGaleriaUrls(item.galeria ?? []);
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

    function aplicarArquivoCapa(arquivo: File | null) {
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
        aplicarArquivoCapa(arquivo);
    }

    function handleDropCapa(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setArrastandoCapa(false);
        aplicarArquivoCapa(e.dataTransfer.files?.[0] ?? null);
    }

    async function handleUploadGaleria(e: ChangeEvent<HTMLInputElement>) {
        const arquivos = Array.from(e.target.files ?? []);
        e.target.value = "";
        if (arquivos.length === 0) return;
        if (!token) return onNaoAutorizado();

        const imagensValidas = arquivos.filter((arq) => arq.type.startsWith("image/"));
        const ignorados = arquivos.length - imagensValidas.length;
        const vagasDisponiveis = Math.max(0, 20 - galeriaUrls.length);

        if (vagasDisponiveis === 0) {
            setErro("A galeria já atingiu o limite máximo de 20 fotos.");
            return;
        }

        if (imagensValidas.length === 0) {
            setErro("Selecione arquivos de imagem válidos (JPG, PNG, WEBP ou GIF).");
            return;
        }

        const loteParaEnviar = imagensValidas.slice(0, vagasDisponiveis);
        const excedentes = imagensValidas.length - loteParaEnviar.length;

        setEnviandoGaleria(true);
        setErro(null);

        try {
            const novasUrls: string[] = [];
            for (const arq of loteParaEnviar) {
                const url = await enviarImagem(arq, token);
                novasUrls.push(url);
            }
            setGaleriaUrls((atuais) => [...atuais, ...novasUrls]);
            if (ignorados > 0 || excedentes > 0) {
                const avisos: string[] = [];
                if (ignorados > 0) avisos.push(`${ignorados} arquivo(s) não eram imagem`);
                if (excedentes > 0) avisos.push(`${excedentes} foto(s) excederam o limite de 20`);
                setErro(`Alguns arquivos não foram enviados: ${avisos.join("; ")}.`);
            }
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error
                    ? err.message
                    : "Erro ao enviar fotos da galeria."
            );
        } finally {
            setEnviandoGaleria(false);
        }
    }

    function removerDaGaleria(indice: number) {
        setGaleriaUrls((atuais) => atuais.filter((_, idx) => idx !== indice));
    }

    const urlMapaExtraida = useMemo(
        () => extrairSrcMapaEmbed(mapaEmbedInput),
        [mapaEmbedInput]
    );
    const mapaValido = urlMapaExtraida.startsWith("https://www.google.com/maps/embed");

    async function handleSalvar(e: FormEvent) {
        e.preventDefault();
        if (!token) return onNaoAutorizado();

        if (urlMapaExtraida && !mapaValido) {
            setErro(
                'Link do mapa inválido. No Google Maps, clique em "Compartilhar" → "Incorporar um mapa" e cole o código ou link aqui.'
            );
            return;
        }

        setSalvando(true);
        setErro(null);
        setMensagemSucesso(null);

        try {
            let capaFinal = previewCapa ? (editandoIgreja?.imagemCapa ?? null) : null;
            if (arquivoCapa) {
                capaFinal = await enviarImagem(arquivoCapa, token);
            }

            // Só pré-popula a galeria com a capa ao criar uma nova igreja sem galeria
            const galeriaFinal =
                !editandoIgreja && galeriaUrls.length === 0 && capaFinal
                    ? [capaFinal]
                    : galeriaUrls;

            const payload = {
                nome: nome.trim(),
                resumoCard: resumoCard.trim(),
                descricao: descricao.trim(),
                historia: historia.trim() || null,
                horarioMissa: horarioMissa.trim() || null,
                endereco: endereco.trim() || null,
                distanciaSantuario: distanciaSantuario.trim() || null,
                mapaEmbedUrl: urlMapaExtraida || null,
                imagemCapa: capaFinal,
                galeria: galeriaFinal,
                oracaoFinal: oracaoFinal.trim() || null,
                ehMatriz,
                ordem: Number(ordem) || 0,
            };

            if (editandoIgreja) {
                await atualizarIgreja(editandoIgreja.id, payload, token);
                setMensagemSucesso("Igreja/capela atualizada com sucesso!");
            } else {
                await criarIgreja({ ...payload, ativo: true }, token);
                setMensagemSucesso("Nova igreja/capela adicionada com sucesso!");
            }

            fecharFormulario();
            await carregar();
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao salvar igreja.");
        } finally {
            setSalvando(false);
        }
    }

    async function handleImportarPadrao() {
        if (!token) return onNaoAutorizado();
        if (
            igrejas.length > 0 &&
            !window.confirm(
                "Isso atualizará/importará as 12 igrejas base do site (mantendo eventuais capelas extras que você tenha criado). Confirmar?"
            )
        ) {
            return;
        }

        setImportando(true);
        setErro(null);
        setMensagemSucesso(null);

        try {
            await criarIgrejasEmLote(
                IGREJAS_REFERENCIA.map((ig) => ({
                    nome: ig.nome,
                    slug: ig.slug,
                    resumoCard: ig.resumoCard,
                    descricao: ig.descricao,
                    historia: ig.historia,
                    horarioMissa: ig.horarioMissa,
                    endereco: ig.endereco,
                    distanciaSantuario: ig.distanciaSantuario,
                    mapaEmbedUrl: ig.mapaEmbedUrl,
                    // Não grava hashes locais do Vite no banco (o site usa as fotos embutidas de referência até o admin subir novas no Storage)
                    imagemCapa:
                        ig.imagemCapa && /^https?:\/\//i.test(ig.imagemCapa)
                            ? ig.imagemCapa
                            : null,
                    galeria: ig.galeria.filter((u) => /^https?:\/\//i.test(u)),
                    oracaoFinal: ig.oracaoFinal,
                    ehMatriz: ig.ehMatriz,
                    ordem: ig.ordem,
                    ativo: true,
                })),
                token
            );
            setMensagemSucesso("As 12 igrejas do site foram importadas para edição!");
            await carregar();
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error
                    ? err.message
                    : "Não foi possível importar as igrejas."
            );
        } finally {
            setImportando(false);
        }
    }

    async function handleAlternarAtivo(item: IgrejaAdmin) {
        if (!token) return onNaoAutorizado();
        setErro(null);

        try {
            const atualizada = await atualizarIgreja(
                item.id,
                { ativo: !item.ativo },
                token
            );
            setIgrejas((lista) =>
                lista.map((i) => (i.id === item.id ? atualizada : i))
            );
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao atualizar status.");
        }
    }

    async function handleExcluir(item: IgrejaAdmin) {
        if (!token) return onNaoAutorizado();
        if (
            !window.confirm(
                `Deseja realmente excluir "${item.nome}"? Esta ação removerá o card da Home e a página da comunidade.`
            )
        ) {
            return;
        }
        setErro(null);

        try {
            await excluirIgreja(item.id, token);
            setIgrejas((lista) => lista.filter((i) => i.id !== item.id));
            if (editandoIgreja?.id === item.id) fecharFormulario();
            setMensagemSucesso("Comunidade excluída.");
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao excluir.");
        }
    }

    const igrejasFiltradas = useMemo(() => {
        const termo = busca.trim().toLowerCase();
        if (!termo) return igrejas;
        return igrejas.filter(
            (i) =>
                i.nome.toLowerCase().includes(termo) ||
                i.resumoCard.toLowerCase().includes(termo)
        );
    }, [igrejas, busca]);

    const slugPrevia = editandoIgreja?.slug ?? gerarSlugPrevia(nome);

    return (
        <div className="flex flex-col gap-[24px]">
            {/* CABEÇALHO DA SEÇÃO */}
            <div className="bg-branco p-[22px] md:p-[26px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-wrap items-center justify-between gap-[14px]">
                <div>
                    <h2 className="text-marrom-escuro text-[22px] font-bold">
                        Nossas Igrejas e Capelas
                    </h2>
                    <p className="text-cinza-escuro text-[14px]">
                        Adicione novas comunidades ou edite fotos, horários de missa, endereço e mapa das capelas existentes.
                    </p>
                </div>

                {!formularioAberto ? (
                    <button
                        type="button"
                        onClick={abrirNovaIgreja}
                        className="px-[20px] py-[11px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] hover:bg-marrom-claro inline-flex items-center gap-[8px] cursor-pointer"
                    >
                        <i className="fa-solid fa-plus"></i>
                        Adicionar igreja / capela
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={fecharFormulario}
                        className="px-[16px] py-[10px] rounded-[8px] border border-marrom-escuro/30 text-marrom-escuro font-bold text-[14px] hover:bg-marrom-escuro/10 cursor-pointer"
                    >
                        Voltar para a lista
                    </button>
                )}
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

            {/* FORMULÁRIO COMPLETO DE IGREJA / CAPELA */}
            {formularioAberto && (
                <form
                    onSubmit={handleSalvar}
                    className="bg-branco p-[26px] md:p-[34px] rounded-[12px] shadow-[0_6px_22px_rgba(51,25,5,0.07)] border-t-[5px] border-mostarda flex flex-col gap-[22px]"
                >
                    <div className="flex flex-wrap items-center justify-between gap-[12px]">
                        <div>
                            <h3 className="text-marrom-escuro text-[24px] font-bold">
                                {editandoIgreja
                                    ? `Editar: ${editandoIgreja.nome}`
                                    : "Nova Igreja ou Capela"}
                            </h3>
                            {slugPrevia && (
                                <p className="text-[12px] text-cinza-escuro mt-[2px]">
                                    Página no site:{" "}
                                    <strong className="text-marrom-escuro">
                                        {obterUrlPaginaIgreja(slugPrevia)}
                                    </strong>
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={fecharFormulario}
                            className="text-[14px] font-bold text-cinza-escuro hover:text-marrom-escuro cursor-pointer"
                        >
                            Cancelar
                        </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-[28px] items-start">
                        {/* COLUNA PRINCIPAL */}
                        <div className="flex flex-col gap-[16px]">
                            <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-[14px]">
                                <label className="flex flex-col gap-[6px]">
                                    <span className="text-marrom-escuro font-bold text-[14px]">
                                        Nome da Igreja / Capela
                                    </span>
                                    <input
                                        value={nome}
                                        onChange={(e) => setNome(e.target.value)}
                                        required
                                        maxLength={180}
                                        placeholder="Ex: Capela São José"
                                        className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                    />
                                </label>

                                <label className="flex flex-col gap-[6px]">
                                    <span className="text-marrom-escuro font-bold text-[14px]">
                                        Ordem na Home
                                    </span>
                                    <input
                                        type="number"
                                        min={0}
                                        value={ordem}
                                        onChange={(e) =>
                                            setOrdem(Number(e.target.value))
                                        }
                                        className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                    />
                                </label>
                            </div>

                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Resumo curto{" "}
                                    <span className="font-normal text-gray-500">
                                        (aparece no card da Home)
                                    </span>
                                </span>
                                <input
                                    value={resumoCard}
                                    onChange={(e) => setResumoCard(e.target.value)}
                                    required
                                    maxLength={300}
                                    placeholder="Ex: Comunidade localizada em Ernesto Machado."
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>

                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Texto de boas-vindas{" "}
                                    <span className="font-normal text-gray-500">
                                        (cabeçalho da página da igreja)
                                    </span>
                                </span>
                                <textarea
                                    value={descricao}
                                    onChange={(e) => setDescricao(e.target.value)}
                                    required
                                    rows={3}
                                    placeholder="Apresentação acolhedora da comunidade..."
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
                                <label className="flex flex-col gap-[6px]">
                                    <span className="text-marrom-escuro font-bold text-[14px]">
                                        Horário de Missa
                                    </span>
                                    <input
                                        value={horarioMissa}
                                        onChange={(e) =>
                                            setHorarioMissa(e.target.value)
                                        }
                                        maxLength={200}
                                        placeholder="Ex: Domingos, às 10 horas"
                                        className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                    />
                                </label>

                                <label className="flex flex-col gap-[6px]">
                                    <span className="text-marrom-escuro font-bold text-[14px]">
                                        Distância do Santuário{" "}
                                        <span className="font-normal text-gray-500">
                                            (opcional)
                                        </span>
                                    </span>
                                    <input
                                        value={distanciaSantuario}
                                        onChange={(e) =>
                                            setDistanciaSantuario(e.target.value)
                                        }
                                        maxLength={120}
                                        placeholder="Ex: A 1,8 km do Santuário."
                                        className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                    />
                                </label>
                            </div>

                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Endereço{" "}
                                    <span className="font-normal text-gray-500">
                                        (opcional)
                                    </span>
                                </span>
                                <textarea
                                    value={endereco}
                                    onChange={(e) => setEndereco(e.target.value)}
                                    rows={2}
                                    maxLength={300}
                                    placeholder={"R. Exemplo, Bairro\nSão Fidélis, RJ, 28400-000"}
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>

                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Mapa do Google{" "}
                                    <span className="font-normal text-gray-500">
                                        (cole o código &lt;iframe&gt; ou link de "Incorporar um mapa")
                                    </span>
                                </span>
                                <input
                                    value={mapaEmbedInput}
                                    onChange={(e) =>
                                        setMapaEmbedInput(e.target.value)
                                    }
                                    placeholder='Cole aqui o <iframe src="https://www.google.com/maps/embed?..." ...>'
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 text-[13px] focus:outline-none focus:border-mostarda"
                                />
                                {urlMapaExtraida && mapaValido && (
                                    <div className="mt-[6px] rounded-[8px] overflow-hidden border border-marrom-claro/30 h-[180px]">
                                        <iframe
                                            src={urlMapaExtraida}
                                            className="w-full h-full border-0"
                                            loading="lazy"
                                            title="Pré-visualização do mapa"
                                        />
                                    </div>
                                )}
                            </label>

                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    História / Texto complementar{" "}
                                    <span className="font-normal text-gray-500">
                                        (opcional — exibido na página da comunidade)
                                    </span>
                                </span>
                                <textarea
                                    value={historia}
                                    onChange={(e) => setHistoria(e.target.value)}
                                    rows={4}
                                    placeholder="Se desejar, conte aqui a história da fundação desta comunidade, padroeiro e festas..."
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>

                            <label className="flex flex-col gap-[6px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Jaculatória / Oração final{" "}
                                    <span className="font-normal text-gray-500">
                                        (opcional)
                                    </span>
                                </span>
                                <textarea
                                    value={oracaoFinal}
                                    onChange={(e) => setOracaoFinal(e.target.value)}
                                    rows={2}
                                    maxLength={400}
                                    placeholder={'"São José, rogai por nós!"\n"São Fidélis de Sigmaringa, rogai por nós!"'}
                                    className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                                />
                            </label>
                        </div>

                        {/* COLUNA LATERAL DE FOTOS */}
                        <aside className="flex flex-col gap-[20px] bg-branco-amarelado/55 p-[20px] rounded-[12px] border border-marrom-claro/20">
                            {/* Foto do Card / Capa */}
                            <div className="flex flex-col gap-[8px]">
                                <span className="text-marrom-escuro font-bold text-[15px]">
                                    Foto principal (card da Home)
                                </span>

                                {previewCapa ? (
                                    <div className="rounded-[10px] overflow-hidden border border-marrom-claro/30 bg-white">
                                        <img
                                            src={previewCapa}
                                            alt={nome || "Capa da igreja"}
                                            className="w-full h-[170px] object-cover"
                                        />
                                        <div className="p-[10px] flex items-center justify-between">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    inputCapaRef.current?.click()
                                                }
                                                className="text-[13px] font-bold text-marrom-escuro hover:text-mostarda cursor-pointer"
                                            >
                                                <i className="fa-solid fa-camera mr-[5px]"></i>
                                                Trocar foto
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
                                                            return (
                                                                editandoIgreja?.imagemCapa ??
                                                                null
                                                            );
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
                                                    Remover foto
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
                                        className={`rounded-[10px] border-2 border-dashed p-[20px] text-center cursor-pointer transition-colors ${
                                            arrastandoCapa
                                                ? "border-mostarda bg-mostarda/15"
                                                : "border-marrom-claro/40 bg-white hover:border-mostarda"
                                        }`}
                                    >
                                        <i className="fa-solid fa-church text-[26px] text-marrom-claro mb-[8px]"></i>
                                        <p className="text-[13px] font-bold text-marrom-escuro">
                                            Clique ou arraste a foto da fachada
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

                            {/* Galeria de fotos internas / padroeiro */}
                            <div className="flex flex-col gap-[8px]">
                                <div className="flex items-center justify-between">
                                    <span className="text-marrom-escuro font-bold text-[15px]">
                                        Galeria da página ({galeriaUrls.length})
                                    </span>
                                    <button
                                        type="button"
                                        disabled={enviandoGaleria}
                                        onClick={() =>
                                            inputGaleriaRef.current?.click()
                                        }
                                        className="text-[12px] font-bold text-marrom-escuro bg-mostarda/40 hover:bg-mostarda px-[10px] py-[4px] rounded-full cursor-pointer"
                                    >
                                        {enviandoGaleria
                                            ? "Enviando..."
                                            : "+ Adicionar fotos"}
                                    </button>
                                </div>
                                <p className="text-[12px] text-cinza-escuro">
                                    A 1ª foto aparece em destaque na largura total e as demais lado a lado (interior, imagem do padroeiro).
                                </p>

                                {galeriaUrls.length > 0 && (
                                    <div className="grid grid-cols-3 gap-[8px] mt-[4px]">
                                        {galeriaUrls.map((url, idx) => (
                                            <div
                                                key={`${url}-${idx}`}
                                                className="relative rounded-[7px] overflow-hidden border border-marrom-claro/30 h-[76px] bg-white group"
                                            >
                                                <img
                                                    src={url}
                                                    alt={`Galeria ${idx + 1}`}
                                                    className="w-full h-full object-cover"
                                                />
                                                <button
                                                    type="button"
                                                    title="Remover foto"
                                                    onClick={() =>
                                                        removerDaGaleria(idx)
                                                    }
                                                    className="absolute top-[3px] right-[3px] w-[20px] h-[20px] rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center shadow cursor-pointer"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <input
                                    ref={inputGaleriaRef}
                                    type="file"
                                    multiple
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    onChange={handleUploadGaleria}
                                    className="hidden"
                                />
                            </div>

                            <label className="flex items-start gap-[10px] p-[12px] rounded-[9px] bg-white border border-marrom-claro/25 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={ehMatriz}
                                    onChange={(e) => setEhMatriz(e.target.checked)}
                                    className="mt-[3px]"
                                />
                                <div>
                                    <span className="text-marrom-escuro font-bold text-[14px] block">
                                        É a Igreja Matriz / Santuário
                                    </span>
                                    <span className="text-cinza-escuro text-[12px]">
                                        Mantém como primeiro card na Home.
                                    </span>
                                </div>
                            </label>
                        </aside>
                    </div>

                    {erro && (
                        <p className="text-red-600 text-[14px] font-medium">{erro}</p>
                    )}

                    <div className="flex flex-wrap gap-[12px] pt-[6px] border-t border-marrom-claro/20">
                        <button
                            type="submit"
                            disabled={salvando || enviandoGaleria}
                            className="flex-1 py-[13px] px-[24px] rounded-[8px] bg-marrom-escuro text-branco font-bold hover:bg-marrom-claro disabled:opacity-60 cursor-pointer"
                        >
                            {salvando
                                ? "Salvando..."
                                : editandoIgreja
                                  ? "Salvar alterações"
                                  : "Criar igreja / capela"}
                        </button>
                        <button
                            type="button"
                            onClick={fecharFormulario}
                            className="py-[13px] px-[20px] rounded-[8px] border border-marrom-escuro/30 text-marrom-escuro font-bold hover:bg-marrom-escuro/10 cursor-pointer"
                        >
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            {/* LISTA DE IGREJAS CADASTRADAS */}
            <section className="bg-branco p-[26px] md:p-[32px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-col gap-[18px]">
                <div className="flex flex-wrap items-center justify-between gap-[12px]">
                    <h3 className="text-marrom-escuro text-[20px] font-bold">
                        Comunidades cadastradas ({igrejas.length})
                    </h3>

                    <div className="flex flex-wrap items-center gap-[10px]">
                        {igrejas.length > 0 && (
                            <input
                                type="search"
                                value={busca}
                                onChange={(e) => setBusca(e.target.value)}
                                placeholder="Buscar comunidade..."
                                className="px-[12px] py-[7px] rounded-[8px] border border-gray-300 text-[13px] focus:outline-none focus:border-mostarda"
                            />
                        )}

                        <button
                            type="button"
                            disabled={importando}
                            onClick={handleImportarPadrao}
                            className="px-[14px] py-[8px] rounded-[8px] bg-mostarda/35 text-marrom-escuro font-bold text-[13px] hover:bg-mostarda/60 disabled:opacity-60 cursor-pointer"
                        >
                            {importando
                                ? "Importando..."
                                : "Importar as 12 igrejas do site"}
                        </button>
                    </div>
                </div>

                {carregando ? (
                    <p className="text-marrom-escuro">Carregando...</p>
                ) : igrejas.length === 0 ? (
                    <p className="text-cinza-escuro">
                        Nenhuma igreja salva no banco ainda (o site está exibindo as 12 igrejas padrão). Clique em{" "}
                        <strong>"Importar as 12 igrejas do site"</strong> para editá-las livremente ou adicione novas capelas acima.
                    </p>
                ) : igrejasFiltradas.length === 0 ? (
                    <p className="text-cinza-escuro">
                        Nenhuma comunidade encontrada para essa busca.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                        {igrejasFiltradas.map((ig) => (
                            <div
                                key={ig.id}
                                className={`p-[14px] rounded-[10px] border flex items-center justify-between gap-[12px] ${
                                    ig.ativo
                                        ? "bg-branco-amarelado/80 border-marrom-claro/20"
                                        : "bg-gray-100 border-gray-300 opacity-65"
                                }`}
                            >
                                <div className="flex items-center gap-[12px] min-w-0">
                                    {ig.imagemCapa ? (
                                        <img
                                            src={ig.imagemCapa}
                                            alt={ig.nome}
                                            className="w-[64px] h-[54px] rounded-[7px] object-cover flex-shrink-0"
                                        />
                                    ) : (
                                        <div className="w-[64px] h-[54px] rounded-[7px] bg-marrom-escuro/10 text-marrom-escuro flex items-center justify-center flex-shrink-0">
                                            <i className="fa-solid fa-church"></i>
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-[6px]">
                                            <h4 className="text-marrom-escuro font-bold text-[15px] truncate">
                                                {ig.nome}
                                            </h4>
                                            {ig.ehMatriz && (
                                                <span className="px-[7px] py-[1px] rounded-full bg-mostarda text-marrom-escuro text-[10px] font-bold uppercase">
                                                    Matriz
                                                </span>
                                            )}
                                            {!ig.ativo && (
                                                <span className="text-[10px] font-bold uppercase text-gray-600">
                                                    (Oculta)
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[12px] text-cinza-escuro truncate">
                                            {ig.horarioMissa || ig.resumoCard}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-[6px] flex-shrink-0">
                                    {ig.ativo && (
                                        <Link
                                            to={obterUrlPaginaIgreja(ig.slug)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-[9px] py-[5px] rounded-[6px] text-[12px] font-bold border border-marrom-escuro/25 text-marrom-escuro hover:bg-marrom-escuro/10"
                                        >
                                            Ver
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => iniciarEdicao(ig)}
                                        className="px-[10px] py-[5px] rounded-[6px] text-[12px] font-bold bg-mostarda/45 text-marrom-escuro hover:bg-mostarda cursor-pointer"
                                    >
                                        Editar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleAlternarAtivo(ig)}
                                        className="px-[9px] py-[5px] rounded-[6px] text-[12px] font-bold border border-marrom-escuro/25 text-marrom-escuro hover:bg-marrom-escuro/10 cursor-pointer"
                                    >
                                        {ig.ativo ? "Ocultar" : "Ativar"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleExcluir(ig)}
                                        aria-label={`Excluir ${ig.nome}`}
                                        title={`Excluir ${ig.nome}`}
                                        className="px-[9px] py-[5px] rounded-[6px] text-[12px] font-bold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
