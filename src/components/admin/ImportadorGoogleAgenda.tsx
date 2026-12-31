import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { criarHorariosEmLote, lerGoogleAgendaIcs } from "../../api/horarios";
import {
    extrairHorariosDaSemanaDoIcs,
    GOOGLE_CALENDAR_ID_PAROQUIA,
    obterDomingoDaSemanaISO,
    somarDiasISO,
    type HorarioExtraidoGoogle,
} from "../../utils/googleCalendarParser";
import {
    LOCAIS_PAROQUIA,
    NOMES_DIAS_SEMANA,
    TIPOS_HORARIO,
    type CriarHorarioInput,
    type HorarioAdmin,
    type TipoHorario,
} from "../../types/horario";

interface ImportadorGoogleAgendaProps {
    token: string | null;
    horariosExistentes: HorarioAdmin[];
    onNaoAutorizado: () => void;
    onImportacaoConcluida: (mensagem: string) => Promise<void>;
}

const CHAVE_FONTE_SALVA = "paroquia_google_agenda_fonte";

function formatarDataCurtaBR(dataISO: string): string {
    const [, mes, dia] = dataISO.split("-");
    return `${dia}/${mes}`;
}

function chaveComparacaoExistente(item: {
    diaSemana: number;
    horaInicio: string;
    tipo: TipoHorario;
    local?: string | null;
}): string {
    return `${item.diaSemana}|${item.horaInicio}|${item.tipo}|${(item.local ?? "").trim().toLowerCase()}`;
}

export default function ImportadorGoogleAgenda({
    token,
    horariosExistentes,
    onNaoAutorizado,
    onImportacaoConcluida,
}: ImportadorGoogleAgendaProps) {
    const [aberto, setAberto] = useState(false);
    const [fonte, setFonte] = useState<string>(
        () => localStorage.getItem(CHAVE_FONTE_SALVA) || GOOGLE_CALENDAR_ID_PAROQUIA
    );
    const [domingoSemanaISO, setDomingoSemanaISO] = useState<string>(() =>
        obterDomingoDaSemanaISO()
    );

    const [icsCarregado, setIcsCarregado] = useState<string | null>(null);
    const [edicoesPorChave, setEdicoesPorChave] = useState<
        Record<string, Partial<Pick<HorarioExtraidoGoogle, "tipo" | "local" | "observacao">>>
    >({});
    const [selecoesUsuario, setSelecoesUsuario] = useState<Set<string> | null>(null);
    const [modoSubstituir, setModoSubstituir] = useState(false);

    const [buscando, setBuscando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);

    const inputArquivoRef = useRef<HTMLInputElement>(null);

    const chavesJaCadastradas = useMemo(() => {
        return new Set(horariosExistentes.map((h) => chaveComparacaoExistente(h)));
    }, [horariosExistentes]);

    // Deriva os horários extraídos sempre que o .ics ou a semana escolhida mudam
    const resultadoExtracao = useMemo(() => {
        if (!icsCarregado) return null;
        return extrairHorariosDaSemanaDoIcs(icsCarregado, domingoSemanaISO);
    }, [icsCarregado, domingoSemanaISO]);

    const nomeAgenda = resultadoExtracao?.nomeAgenda ?? "";

    const itensPreview = useMemo(() => {
        const base = resultadoExtracao?.horarios ?? [];
        return base.map((item) => {
            const edicao = edicoesPorChave[item.chaveUnica];
            return edicao ? { ...item, ...edicao } : item;
        });
    }, [resultadoExtracao, edicoesPorChave]);

    // Marca por padrão todos (se modoSubstituir) ou apenas os ainda não cadastrados
    const selecionadosPadrao = useMemo(() => {
        const novasSelecoes = new Set<string>();
        for (const item of resultadoExtracao?.horarios ?? []) {
            const jaExiste = chavesJaCadastradas.has(chaveComparacaoExistente(item));
            if (modoSubstituir || !jaExiste) {
                novasSelecoes.add(item.chaveUnica);
            }
        }
        return novasSelecoes;
    }, [resultadoExtracao, chavesJaCadastradas, modoSubstituir]);

    const selecionados = selecoesUsuario ?? selecionadosPadrao;

    async function handleBuscarDoGoogle() {
        if (!token) return onNaoAutorizado();
        if (!fonte.trim()) {
            setErro("Informe o link ou ID do Google Agenda.");
            return;
        }

        setBuscando(true);
        setErro(null);

        try {
            const { ics } = await lerGoogleAgendaIcs(fonte.trim(), token);
            localStorage.setItem(CHAVE_FONTE_SALVA, fonte.trim());
            setIcsCarregado(ics);
            setEdicoesPorChave({});
            setSelecoesUsuario(null);
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error
                    ? err.message
                    : "Não foi possível buscar a agenda do Google."
            );
        } finally {
            setBuscando(false);
        }
    }

    async function handleArquivoIcs(e: ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0];
        e.target.value = "";
        if (!arquivo) return;

        setErro(null);
        try {
            const texto = await arquivo.text();
            if (!texto.includes("BEGIN:VCALENDAR")) {
                setErro("O arquivo selecionado não é um calendário .ics válido.");
                return;
            }
            setIcsCarregado(texto);
            setEdicoesPorChave({});
            setSelecoesUsuario(null);
        } catch {
            setErro("Não foi possível ler o arquivo .ics selecionado.");
        }
    }

    function alternarSelecao(chave: string) {
        setSelecoesUsuario((atual) => {
            const copia = new Set(atual ?? selecionadosPadrao);
            if (copia.has(chave)) copia.delete(chave);
            else copia.add(chave);
            return copia;
        });
    }

    function atualizarItemPreview(
        chaveUnica: string,
        parcial: Partial<Pick<HorarioExtraidoGoogle, "tipo" | "local" | "observacao">>
    ) {
        setEdicoesPorChave((atual) => ({
            ...atual,
            [chaveUnica]: {
                ...atual[chaveUnica],
                ...parcial,
            },
        }));
    }

    async function handleConfirmarImportacao() {
        if (!token) return onNaoAutorizado();

        const escolhidos = itensPreview.filter((i) => selecionados.has(i.chaveUnica));
        if (escolhidos.length === 0) {
            setErro("Selecione pelo menos um horário da lista para importar.");
            return;
        }

        if (
            modoSubstituir &&
            horariosExistentes.length > 0 &&
            !window.confirm(
                `Isso substituirá todos os ${horariosExistentes.length} horários atuais pelos ${escolhidos.length} horários selecionados do Google Agenda. Confirmar?`
            )
        ) {
            return;
        }

        setSalvando(true);
        setErro(null);

        try {
            const payload: CriarHorarioInput[] = escolhidos.map((h) => ({
                tipo: h.tipo,
                diaSemana: h.diaSemana,
                horaInicio: h.horaInicio,
                horaFim: h.horaFim ?? null,
                local: h.local?.trim() || null,
                observacao: h.observacao?.trim() || null,
                ativo: true,
            }));

            await criarHorariosEmLote(payload, token, {
                substituirExistentes: modoSubstituir,
            });

            setIcsCarregado(null);
            setEdicoesPorChave({});
            setSelecoesUsuario(null);
            setAberto(false);
            await onImportacaoConcluida(
                `${payload.length} ${
                    payload.length === 1 ? "horário importado" : "horários importados"
                } do Google Agenda com sucesso!`
            );
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error
                    ? err.message
                    : "Não foi possível salvar os horários importados."
            );
        } finally {
            setSalvando(false);
        }
    }

    const sabadoSemanaISO = somarDiasISO(domingoSemanaISO, 6);
    const ehSemanaAtual = domingoSemanaISO === obterDomingoDaSemanaISO();

    return (
        <div className="bg-branco rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] border border-mostarda/40 overflow-hidden">
            {/* CABEÇALHO DO CARD DO GOOGLE AGENDA */}
            <div className="p-[20px] md:p-[24px] bg-gradient-to-r from-mostarda/20 to-branco flex flex-wrap items-center justify-between gap-[14px]">
                <div className="flex items-center gap-[14px]">
                    <div className="w-[44px] h-[44px] rounded-[10px] bg-marrom-escuro text-mostarda flex items-center justify-center text-[20px] flex-shrink-0">
                        <i className="fa-regular fa-calendar-check"></i>
                    </div>
                    <div>
                        <h3 className="text-marrom-escuro text-[18px] font-bold">
                            Importar do Google Agenda
                        </h3>
                        <p className="text-cinza-escuro text-[13px]">
                            Puxe automaticamente as missas, confissões e celebrações da semana cadastradas no Google Agenda da paróquia.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setAberto((v) => !v)}
                    className={`px-[18px] py-[10px] rounded-[8px] font-bold text-[14px] inline-flex items-center gap-[8px] transition-colors cursor-pointer ${
                        aberto
                            ? "border border-marrom-escuro/30 text-marrom-escuro hover:bg-marrom-escuro/10"
                            : "bg-marrom-escuro text-branco hover:bg-marrom-claro shadow-sm"
                    }`}
                >
                    <i
                        className={`fa-solid ${
                            aberto ? "fa-chevron-up" : "fa-cloud-arrow-down"
                        }`}
                    ></i>
                    {aberto ? "Fechar importador" : "Sincronizar com Google Agenda"}
                </button>
            </div>

            {aberto && (
                <div className="p-[22px] md:p-[28px] border-t border-marrom-claro/20 flex flex-col gap-[20px]">
                    {/* PASSO 1: LINK / AGENDA + SEMANA */}
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-[16px] items-end">
                        <div className="flex flex-col gap-[6px]">
                            <div className="flex flex-wrap items-center justify-between gap-[8px]">
                                <span className="text-marrom-escuro font-bold text-[14px]">
                                    Link ou ID do Google Agenda
                                </span>
                                {fonte !== GOOGLE_CALENDAR_ID_PAROQUIA && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFonte(GOOGLE_CALENDAR_ID_PAROQUIA)
                                        }
                                        className="text-[12px] font-bold text-marrom-claro hover:text-marrom-escuro underline cursor-pointer"
                                    >
                                        Usar agenda oficial da Paróquia
                                    </button>
                                )}
                            </div>
                            <input
                                value={fonte}
                                onChange={(e) => setFonte(e.target.value)}
                                placeholder="Cole o link do Google Agenda, link iCal (.ics) ou ID (@group.calendar.google.com)"
                                className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 text-[14px] focus:outline-none focus:border-mostarda"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-[8px]">
                            <button
                                type="button"
                                disabled={buscando}
                                onClick={handleBuscarDoGoogle}
                                className="px-[20px] py-[10px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] hover:bg-marrom-claro disabled:opacity-60 inline-flex items-center gap-[7px] cursor-pointer"
                            >
                                {buscando ? (
                                    <>
                                        <i className="fa-solid fa-spinner animate-spin"></i>
                                        Buscando...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa-solid fa-magnifying-glass"></i>
                                        Buscar horários
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => inputArquivoRef.current?.click()}
                                title="Para agendas privadas, exporte o arquivo .ics no Google Agenda e envie aqui"
                                className="px-[14px] py-[10px] rounded-[8px] border border-marrom-escuro/30 text-marrom-escuro font-bold text-[13px] hover:bg-branco-amarelado inline-flex items-center gap-[6px] cursor-pointer"
                            >
                                <i className="fa-solid fa-file-arrow-up"></i>
                                Arquivo .ics
                            </button>

                            <input
                                ref={inputArquivoRef}
                                type="file"
                                accept=".ics,text/calendar"
                                onChange={handleArquivoIcs}
                                className="hidden"
                            />
                        </div>
                    </div>

                    {/* SELETOR DE SEMANA */}
                    <div className="flex flex-wrap items-center justify-between gap-[12px] p-[12px] rounded-[9px] bg-branco-amarelado/65 border border-marrom-claro/20">
                        <div className="flex items-center gap-[8px] text-[14px]">
                            <i className="fa-regular fa-calendar text-marrom-claro"></i>
                            <span className="text-cinza-escuro">Semana consultada:</span>
                            <strong className="text-marrom-escuro">
                                {formatarDataCurtaBR(domingoSemanaISO)} a{" "}
                                {formatarDataCurtaBR(sabadoSemanaISO)}
                            </strong>
                            {ehSemanaAtual && (
                                <span className="px-[8px] py-[1px] rounded-full bg-mostarda text-marrom-escuro text-[11px] font-bold">
                                    Semana atual
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-[6px]">
                            <button
                                type="button"
                                onClick={() => {
                                    setDomingoSemanaISO((d) => somarDiasISO(d, -7));
                                    setEdicoesPorChave({});
                                    setSelecoesUsuario(null);
                                }}
                                className="px-[10px] py-[5px] rounded-[6px] bg-branco border border-marrom-claro/30 text-marrom-escuro text-[13px] font-bold hover:bg-mostarda/25 cursor-pointer"
                            >
                                ← Anterior
                            </button>
                            {!ehSemanaAtual && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDomingoSemanaISO(obterDomingoDaSemanaISO());
                                        setEdicoesPorChave({});
                                        setSelecoesUsuario(null);
                                    }}
                                    className="px-[10px] py-[5px] rounded-[6px] bg-mostarda/35 text-marrom-escuro text-[13px] font-bold hover:bg-mostarda/60 cursor-pointer"
                                >
                                    Esta semana
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    setDomingoSemanaISO((d) => somarDiasISO(d, 7));
                                    setEdicoesPorChave({});
                                    setSelecoesUsuario(null);
                                }}
                                className="px-[10px] py-[5px] rounded-[6px] bg-branco border border-marrom-claro/30 text-marrom-escuro text-[13px] font-bold hover:bg-mostarda/25 cursor-pointer"
                            >
                                Próxima →
                            </button>
                        </div>
                    </div>

                    {erro && (
                        <div className="bg-red-50 border-l-[4px] border-red-600 text-red-800 px-[14px] py-[10px] rounded-[7px] text-[13px] font-medium">
                            {erro}
                        </div>
                    )}

                    {/* PASSO 2: PRÉ-VISUALIZAÇÃO INTERATIVA DOS HORÁRIOS ENCONTRADOS */}
                    {icsCarregado && (
                        <div className="flex flex-col gap-[16px] pt-[6px] border-t border-marrom-claro/20">
                            <div className="flex flex-wrap items-center justify-between gap-[12px]">
                                <div>
                                    <h4 className="text-marrom-escuro font-bold text-[16px]">
                                        Agenda encontrada: {nomeAgenda}
                                    </h4>
                                    <p className="text-cinza-escuro text-[13px]">
                                        {itensPreview.length === 0
                                            ? "Nenhum evento com horário encontrado nesta semana. Tente navegar para outra semana acima."
                                            : `${itensPreview.length} horários identificados nesta semana (${selecionados.size} marcados para importar).`}
                                    </p>
                                </div>

                                {itensPreview.length > 0 && (
                                    <div className="flex items-center gap-[10px] text-[13px]">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelecoesUsuario(
                                                    new Set(
                                                        itensPreview.map(
                                                            (i) => i.chaveUnica
                                                        )
                                                    )
                                                )
                                            }
                                            className="font-bold text-marrom-escuro underline cursor-pointer"
                                        >
                                            Marcar todos
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSelecoesUsuario(new Set())}
                                            className="font-bold text-cinza-escuro underline cursor-pointer"
                                        >
                                            Desmarcar todos
                                        </button>
                                    </div>
                                )}
                            </div>

                            {itensPreview.length > 0 && (
                                <>
                                    {/* Lista editável dos horários detectados */}
                                    <div className="max-h-[380px] overflow-y-auto pr-[4px] flex flex-col gap-[8px]">
                                        {itensPreview.map((item) => {
                                            const marcado = selecionados.has(
                                                item.chaveUnica
                                            );
                                            const jaExiste = chavesJaCadastradas.has(
                                                chaveComparacaoExistente(item)
                                            );

                                            return (
                                                <div
                                                    key={item.chaveUnica}
                                                    className={`p-[12px] rounded-[9px] border flex flex-col md:flex-row md:items-center justify-between gap-[10px] transition-colors ${
                                                        marcado
                                                            ? "bg-branco-amarelado/85 border-mostarda"
                                                            : "bg-gray-50 border-gray-200 opacity-70"
                                                    }`}
                                                >
                                                    <label className="flex items-start sm:items-center gap-[10px] cursor-pointer min-w-0">
                                                        <input
                                                            type="checkbox"
                                                            checked={marcado}
                                                            onChange={() =>
                                                                alternarSelecao(
                                                                    item.chaveUnica
                                                                )
                                                            }
                                                        />
                                                        <div className="min-w-0">
                                                            <div className="flex flex-wrap items-center gap-[7px]">
                                                                <span className="font-bold text-marrom-escuro text-[14px]">
                                                                    {
                                                                        NOMES_DIAS_SEMANA[
                                                                            item.diaSemana
                                                                        ]
                                                                    }
                                                                </span>
                                                                <span className="font-bold text-marrom-escuro text-[14px]">
                                                                    • {item.horaInicio}
                                                                    {item.horaFim
                                                                        ? `–${item.horaFim}`
                                                                        : ""}
                                                                </span>
                                                                <span className="text-[11px] px-[7px] py-[1px] rounded-full bg-white border border-marrom-claro/30 text-cinza-escuro">
                                                                    {item.recorrente
                                                                        ? item.frequencia === "MONTHLY"
                                                                            ? "Mensal"
                                                                            : item.frequencia === "DAILY"
                                                                              ? "Diário"
                                                                              : "Fixo semanal"
                                                                        : `Data ${formatarDataCurtaBR(item.dataOcorrenciaISO)}`}
                                                                </span>
                                                                {jaExiste && (
                                                                    <span className="text-[11px] px-[7px] py-[1px] rounded-full bg-green-100 text-green-800 font-bold">
                                                                        Já cadastrado
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-[12px] text-cinza-escuro truncate mt-[2px]">
                                                                Evento original:{" "}
                                                                <em>{item.tituloOriginal}</em>
                                                            </p>
                                                        </div>
                                                    </label>

                                                    {/* Ajuste rápido de Tipo e Local antes de importar */}
                                                    <div className="flex flex-wrap items-center gap-[8px] flex-shrink-0">
                                                        <select
                                                            value={item.tipo}
                                                            onChange={(e) =>
                                                                atualizarItemPreview(
                                                                    item.chaveUnica,
                                                                    {
                                                                        tipo: e.target
                                                                            .value as TipoHorario,
                                                                    }
                                                                )
                                                            }
                                                            className="px-[10px] py-[6px] rounded-[6px] border border-marrom-claro/30 bg-white text-[13px] font-bold text-marrom-escuro"
                                                        >
                                                            {TIPOS_HORARIO.map((t) => (
                                                                <option
                                                                    key={t.valor}
                                                                    value={t.valor}
                                                                >
                                                                    {t.rotulo}
                                                                </option>
                                                            ))}
                                                        </select>

                                                        <input
                                                            list="locais-paroquia-google"
                                                            value={item.local ?? ""}
                                                            onChange={(e) =>
                                                                atualizarItemPreview(
                                                                    item.chaveUnica,
                                                                    {
                                                                        local: e.target
                                                                            .value,
                                                                    }
                                                                )
                                                            }
                                                            placeholder="Comunidade / Local"
                                                            className="px-[10px] py-[6px] rounded-[6px] border border-marrom-claro/30 bg-white text-[13px] w-[195px]"
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <datalist id="locais-paroquia-google">
                                        {LOCAIS_PAROQUIA.map((loc) => (
                                            <option key={loc} value={loc} />
                                        ))}
                                    </datalist>

                                    {/* Modo de aplicação + Botão Confirmar */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[14px] pt-[12px] border-t border-marrom-claro/20">
                                        <label className="flex items-center gap-[8px] text-[13px] text-marrom-escuro cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={modoSubstituir}
                                                onChange={(e) => {
                                                    setModoSubstituir(e.target.checked);
                                                    setSelecoesUsuario(null);
                                                }}
                                            />
                                            <span>
                                                <strong>Substituir</strong> todos os horários atuais pelos selecionados
                                            </span>
                                        </label>

                                        <button
                                            type="button"
                                            disabled={salvando || selecionados.size === 0}
                                            onClick={handleConfirmarImportacao}
                                            className="px-[22px] py-[11px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] hover:bg-marrom-claro disabled:opacity-50 inline-flex items-center justify-center gap-[8px] cursor-pointer"
                                        >
                                            {salvando ? (
                                                <>
                                                    <i className="fa-solid fa-spinner animate-spin"></i>
                                                    Importando...
                                                </>
                                            ) : (
                                                <>
                                                    <i className="fa-solid fa-check"></i>
                                                    Importar {selecionados.size}{" "}
                                                    {selecionados.size === 1
                                                        ? "horário"
                                                        : "horários"}
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
