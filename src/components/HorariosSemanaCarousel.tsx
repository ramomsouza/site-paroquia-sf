import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { listarHorarios } from "../api/horarios";
import {
    formatarHoraAtualHHMM,
    ICONES_TIPO_HORARIO,
    NOMES_CURTOS_DIAS_SEMANA,
    normalizarSemanaCompleta,
    obterSemanaReferencia,
    ROTULOS_TIPO_HORARIO,
    TIPOS_HORARIO,
    type DiaHorarios,
    type HorarioPublico,
    type TipoHorario,
} from "../types/horario";

const ESTILOS_BADGE_TIPO: Record<TipoHorario, string> = {
    MISSA: "bg-marrom-escuro text-branco",
    CONFISSAO: "bg-marrom-claro text-branco",
    ADORACAO: "bg-mostarda text-marrom-escuro",
    SECRETARIA: "bg-branco text-marrom-escuro border border-marrom-claro/40",
    OUTRO: "bg-cinza-escuro text-branco",
};

export default function HorariosSemanaCarousel() {
    const diaHoje = useMemo(() => new Date().getDay(), []);
    const [horaAtual, setHoraAtual] = useState(() => formatarHoraAtualHHMM());

    const [semanaBase, setSemanaBase] = useState<DiaHorarios[]>([]);
    const [usandoReferencia, setUsandoReferencia] = useState(false);
    const [carregando, setCarregando] = useState(true);

    const [tipoFiltro, setTipoFiltro] = useState<TipoHorario | "">("");
    const [diaAtivo, setDiaAtivo] = useState<number>(diaHoje);
    const [podeVoltar, setPodeVoltar] = useState(false);
    const [podeAvancar, setPodeAvancar] = useState(true);

    const trilhoRef = useRef<HTMLDivElement | null>(null);
    const cardsRef = useRef<Array<HTMLElement | null>>([]);
    const jaCentralizouHojeRef = useRef(false);

    // Atualiza o relógio a cada minuto para destacar "Agora" / "Próximo"
    useEffect(() => {
        const timer = window.setInterval(() => {
            setHoraAtual(formatarHoraAtualHHMM());
        }, 60_000);
        return () => window.clearInterval(timer);
    }, []);

    // Carrega toda a semana uma única vez e filtra instantaneamente no cliente
    useEffect(() => {
        let cancelado = false;
        setCarregando(true);

        listarHorarios({ semanaCompleta: true })
            .then((res) => {
                if (cancelado) return;
                const normalizada = normalizarSemanaCompleta(res.dias);
                const totalCadastrados = normalizada.reduce(
                    (acc, d) => acc + d.horarios.length,
                    0
                );

                if (totalCadastrados > 0) {
                    setSemanaBase(normalizada);
                    setUsandoReferencia(false);
                } else {
                    setSemanaBase(obterSemanaReferencia());
                    setUsandoReferencia(true);
                }
            })
            .catch(() => {
                if (cancelado) return;
                setSemanaBase(obterSemanaReferencia());
                setUsandoReferencia(true);
            })
            .finally(() => {
                if (!cancelado) setCarregando(false);
            });

        return () => {
            cancelado = true;
        };
    }, []);

    // Aplica o filtro de tipo sem nova requisição
    const diasExibidos = useMemo(() => {
        if (!tipoFiltro) return semanaBase;
        return semanaBase.map((dia) => ({
            ...dia,
            horarios: dia.horarios.filter((h) => h.tipo === tipoFiltro),
        }));
    }, [semanaBase, tipoFiltro]);

    // Rola apenas horizontalmente o trilho até um dia específico (sem rolar a página verticalmente)
    const irParaDia = useCallback((indiceDia: number, suave = true) => {
        const trilho = trilhoRef.current;
        const card = cardsRef.current[indiceDia];
        if (!trilho || !card) return;

        const destino =
            card.offsetLeft - trilho.clientWidth / 2 + card.clientWidth / 2;

        trilho.scrollTo({
            left: Math.max(0, destino),
            behavior: suave ? "smooth" : "auto",
        });
        setDiaAtivo(indiceDia);
    }, []);

    // Centraliza automaticamente no dia de HOJE quando termina de carregar
    useEffect(() => {
        if (carregando || jaCentralizouHojeRef.current || diasExibidos.length === 0) {
            return;
        }
        jaCentralizouHojeRef.current = true;
        // Aguarda o layout pintar para calcular offsetLeft com precisão
        const id = window.requestAnimationFrame(() => {
            irParaDia(diaHoje, false);
        });
        return () => window.cancelAnimationFrame(id);
    }, [carregando, diaHoje, diasExibidos.length, irParaDia]);

    // Atualiza estado das setas e qual card está mais próximo do centro durante o scroll
    const atualizarEstadoScroll = useCallback(() => {
        const trilho = trilhoRef.current;
        if (!trilho) return;

        const maxScroll = trilho.scrollWidth - trilho.clientWidth;
        setPodeVoltar(trilho.scrollLeft > 8);
        setPodeAvancar(trilho.scrollLeft < maxScroll - 8);

        const centroVisivel = trilho.scrollLeft + trilho.clientWidth / 2;
        let menorDistancia = Number.POSITIVE_INFINITY;
        let maisProximo = 0;

        cardsRef.current.forEach((card, idx) => {
            if (!card) return;
            const centroCard = card.offsetLeft + card.clientWidth / 2;
            const dist = Math.abs(centroCard - centroVisivel);
            if (dist < menorDistancia) {
                menorDistancia = dist;
                maisProximo = idx;
            }
        });

        setDiaAtivo(maisProximo);
    }, []);

    useEffect(() => {
        atualizarEstadoScroll();
        window.addEventListener("resize", atualizarEstadoScroll);
        return () => window.removeEventListener("resize", atualizarEstadoScroll);
    }, [atualizarEstadoScroll, diasExibidos]);

    function rolarPorCartao(direcao: -1 | 1) {
        const trilho = trilhoRef.current;
        if (!trilho) return;
        const larguraCard = cardsRef.current[0]?.clientWidth ?? 320;
        trilho.scrollBy({
            left: direcao * (larguraCard + 20),
            behavior: "smooth",
        });
    }

    function statusNoDiaDeHoje(
        horariosDoDia: HorarioPublico[],
        horario: HorarioPublico
    ): "agora" | "proximo" | null {
        if (
            horario.horaFim &&
            horario.horaInicio <= horaAtual &&
            horaAtual <= horario.horaFim
        ) {
            return "agora";
        }

        const proximo = horariosDoDia.find((h) => h.horaInicio > horaAtual);
        if (proximo && proximo.id === horario.id) {
            return "proximo";
        }
        return null;
    }

    // Filtro só com os tipos relevantes na Home (esconde OUTRO se não houver itens dele)
    const temTipoOutro = useMemo(
        () => semanaBase.some((d) => d.horarios.some((h) => h.tipo === "OUTRO")),
        [semanaBase]
    );
    const abasTipos = useMemo(
        () =>
            TIPOS_HORARIO.filter(
                (t) => t.valor !== "OUTRO" || temTipoOutro
            ),
        [temTipoOutro]
    );

    return (
        <section
            id="horarios"
            className="py-[60px] px-[20px] max-w-[1250px] mx-auto"
        >
            {/* CABEÇALHO DA SEÇÃO */}
            <div className="text-center max-w-[750px] mx-auto mb-[28px]">
                <span className="text-marrom-claro font-bold text-[13px] uppercase tracking-[0.2em] block mb-[8px]">
                    Programação Paroquial
                </span>
                <h2 className="text-marrom-escuro text-[32px] md:text-[38px] font-bold mb-[10px]">
                    Horários da Semana
                </h2>
                <div className="w-[70px] h-[4px] bg-mostarda rounded-full mx-auto mb-[14px]"></div>
                <p className="text-cinza-escuro text-[17px]">
                    Deslize pelos dias da semana para conferir as missas, confissões e atendimentos da paróquia.
                </p>
            </div>

            {/* FILTROS RÁPIDOS POR TIPO */}
            <div className="flex flex-wrap justify-center gap-[8px] mb-[22px]">
                <button
                    type="button"
                    onClick={() => setTipoFiltro("")}
                    className={`px-[16px] py-[8px] rounded-full text-[14px] font-bold transition-all cursor-pointer ${
                        tipoFiltro === ""
                            ? "bg-marrom-escuro text-branco shadow-sm"
                            : "bg-branco text-marrom-escuro border border-marrom-claro/30 hover:bg-mostarda/25"
                    }`}
                >
                    Todos
                </button>

                {abasTipos.map((t) => (
                    <button
                        key={t.valor}
                        type="button"
                        onClick={() =>
                            setTipoFiltro((atual) => (atual === t.valor ? "" : t.valor))
                        }
                        className={`px-[16px] py-[8px] rounded-full text-[14px] font-bold transition-all inline-flex items-center gap-[7px] cursor-pointer ${
                            tipoFiltro === t.valor
                                ? "bg-marrom-escuro text-branco shadow-sm"
                                : "bg-branco text-marrom-escuro border border-marrom-claro/30 hover:bg-mostarda/25"
                        }`}
                    >
                        <i className={`${t.icone} text-[13px]`}></i>
                        {t.rotuloPlural}
                    </button>
                ))}
            </div>

            {/* SELETOR RÁPIDO DOS 7 DIAS DA SEMANA */}
            <div className="flex items-center justify-center gap-[6px] sm:gap-[10px] mb-[24px] flex-wrap">
                {NOMES_CURTOS_DIAS_SEMANA.map((rotuloCurto, idx) => {
                    const ehHoje = idx === diaHoje;
                    const estaFocado = idx === diaAtivo;
                    const qtd = diasExibidos[idx]?.horarios.length ?? 0;

                    return (
                        <button
                            key={rotuloCurto}
                            type="button"
                            onClick={() => irParaDia(idx)}
                            className={`relative px-[13px] sm:px-[16px] py-[8px] rounded-[10px] text-[14px] font-bold transition-all cursor-pointer flex items-center gap-[6px] ${
                                estaFocado
                                    ? "bg-mostarda text-marrom-escuro shadow-sm scale-[1.03]"
                                    : ehHoje
                                      ? "bg-branco text-marrom-escuro border-2 border-mostarda"
                                      : "bg-branco/80 text-cinza-escuro border border-marrom-claro/20 hover:bg-branco"
                            }`}
                        >
                            <span>{rotuloCurto}</span>
                            {ehHoje && (
                                <span className="text-[10px] uppercase px-[5px] py-[1px] rounded bg-marrom-escuro text-branco">
                                    Hoje
                                </span>
                            )}
                            {!ehHoje && qtd > 0 && (
                                <span
                                    className={`w-[6px] h-[6px] rounded-full ${
                                        estaFocado ? "bg-marrom-escuro" : "bg-mostarda"
                                    }`}
                                    aria-hidden="true"
                                />
                            )}
                        </button>
                    );
                })}
            </div>

            {/* CONTAINER DO CARROSSEL HORIZONTAL */}
            <div className="relative">
                {/* Seta Esquerda (Desktop) */}
                <button
                    type="button"
                    onClick={() => rolarPorCartao(-1)}
                    disabled={!podeVoltar}
                    aria-label="Dia anterior"
                    className="hidden md:flex items-center justify-center w-[44px] h-[44px] rounded-full bg-marrom-escuro text-branco shadow-lg absolute left-[-14px] top-1/2 -translate-y-1/2 z-10 transition-all hover:bg-marrom-claro disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                >
                    <i className="fa-solid fa-chevron-left"></i>
                </button>

                {/* Seta Direita (Desktop) */}
                <button
                    type="button"
                    onClick={() => rolarPorCartao(1)}
                    disabled={!podeAvancar}
                    aria-label="Próximo dia"
                    className="hidden md:flex items-center justify-center w-[44px] h-[44px] rounded-full bg-marrom-escuro text-branco shadow-lg absolute right-[-14px] top-1/2 -translate-y-1/2 z-10 transition-all hover:bg-marrom-claro disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                >
                    <i className="fa-solid fa-chevron-right"></i>
                </button>

                {carregando ? (
                    <div className="flex gap-[20px] overflow-hidden py-[8px] px-[4px]">
                        {[0, 1, 2, 3].map((n) => (
                            <div
                                key={n}
                                className="w-[84vw] sm:w-[310px] md:w-[330px] h-[300px] flex-shrink-0 rounded-[14px] bg-branco/70 animate-pulse p-[22px] flex flex-col gap-[14px]"
                            >
                                <div className="h-[24px] w-1/2 bg-marrom-claro/20 rounded" />
                                <div className="h-[64px] w-full bg-marrom-claro/15 rounded-[10px]" />
                                <div className="h-[64px] w-full bg-marrom-claro/15 rounded-[10px]" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div
                        ref={trilhoRef}
                        onScroll={atualizarEstadoScroll}
                        className="flex gap-[20px] overflow-x-auto snap-x snap-mandatory scroll-smooth py-[10px] px-[6px] md:px-[24px]"
                    >
                        {diasExibidos.map((dia, idx) => {
                            const ehHoje = dia.diaSemana === diaHoje;

                            return (
                                <article
                                    key={dia.diaSemana}
                                    ref={(el) => {
                                        cardsRef.current[idx] = el;
                                    }}
                                    className={`w-[84vw] sm:w-[310px] md:w-[335px] flex-shrink-0 snap-center rounded-[14px] bg-branco shadow-[0_6px_18px_rgba(51,25,5,0.08)] flex flex-col overflow-hidden transition-transform duration-300 ${
                                        ehHoje
                                            ? "ring-2 ring-mostarda shadow-[0_10px_25px_rgba(208,169,51,0.22)]"
                                            : "border border-marrom-claro/20"
                                    }`}
                                >
                                    {/* Cabeçalho do Card do Dia */}
                                    <header
                                        className={`px-[22px] py-[16px] flex items-center justify-between ${
                                            ehHoje
                                                ? "bg-gradient-to-r from-marrom-escuro to-marrom-claro text-branco"
                                                : "bg-marrom-escuro/5 border-b border-marrom-claro/20 text-marrom-escuro"
                                        }`}
                                    >
                                        <div>
                                            <h3 className="text-[20px] font-bold leading-tight">
                                                {dia.nome}
                                            </h3>
                                            <span
                                                className={`text-[12px] ${
                                                    ehHoje
                                                        ? "text-branco/85"
                                                        : "text-cinza-escuro"
                                                }`}
                                            >
                                                {dia.horarios.length === 0
                                                    ? "Sem horários neste filtro"
                                                    : `${dia.horarios.length} ${
                                                          dia.horarios.length === 1
                                                              ? "horário"
                                                              : "horários"
                                                      }`}
                                            </span>
                                        </div>

                                        {ehHoje && (
                                            <span className="px-[10px] py-[4px] rounded-full bg-mostarda text-marrom-escuro text-[11px] font-bold uppercase tracking-wider">
                                                Hoje
                                            </span>
                                        )}
                                    </header>

                                    {/* Lista de Horários do Dia */}
                                    <div className="p-[18px] flex-1 flex flex-col gap-[12px]">
                                        {dia.horarios.length === 0 ? (
                                            <div className="flex-1 min-h-[170px] flex flex-col items-center justify-center text-center px-[12px] text-cinza-escuro/75">
                                                <i className="fa-regular fa-calendar text-[26px] text-marrom-claro/50 mb-[10px]"></i>
                                                <p className="text-[15px]">
                                                    Nenhum horário fixo cadastrado para este dia.
                                                </p>
                                            </div>
                                        ) : (
                                            dia.horarios.map((h) => {
                                                const statusHoje = ehHoje
                                                    ? statusNoDiaDeHoje(dia.horarios, h)
                                                    : null;

                                                return (
                                                    <div
                                                        key={h.id}
                                                        className={`p-[14px] rounded-[10px] bg-branco-amarelado/85 border transition-colors ${
                                                            statusHoje === "agora"
                                                                ? "border-green-600/60 bg-green-50/60"
                                                                : statusHoje === "proximo"
                                                                  ? "border-mostarda"
                                                                  : "border-marrom-claro/15"
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-[8px] mb-[6px]">
                                                            <span className="text-marrom-escuro font-bold text-[18px] flex items-center gap-[6px]">
                                                                <i className="fa-regular fa-clock text-marrom-claro text-[14px]"></i>
                                                                {h.horaInicio}
                                                                {h.horaFim ? ` às ${h.horaFim}` : ""}
                                                            </span>

                                                            <span
                                                                className={`px-[9px] py-[2px] rounded-full text-[11px] font-bold uppercase tracking-wide inline-flex items-center gap-[5px] ${
                                                                    ESTILOS_BADGE_TIPO[h.tipo]
                                                                }`}
                                                            >
                                                                <i
                                                                    className={`${ICONES_TIPO_HORARIO[h.tipo]} text-[10px]`}
                                                                ></i>
                                                                {ROTULOS_TIPO_HORARIO[h.tipo]}
                                                            </span>
                                                        </div>

                                                        {h.local && (
                                                            <p className="text-marrom-escuro font-medium text-[14px] flex items-center gap-[6px]">
                                                                <i className="fa-solid fa-location-dot text-marrom-claro text-[12px]"></i>
                                                                {h.local}
                                                            </p>
                                                        )}

                                                        {h.observacao && (
                                                            <p className="text-cinza-escuro text-[13px] mt-[4px] leading-snug">
                                                                {h.observacao}
                                                            </p>
                                                        )}

                                                        {statusHoje && (
                                                            <div className="mt-[8px]">
                                                                {statusHoje === "agora" ? (
                                                                    <span className="inline-flex items-center gap-[5px] text-[11px] font-bold text-green-800 bg-green-200/80 px-[8px] py-[2px] rounded-full">
                                                                        <span className="w-[6px] h-[6px] rounded-full bg-green-700 animate-pulse" />
                                                                        Acontecendo agora
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-flex items-center gap-[5px] text-[11px] font-bold text-marrom-escuro bg-mostarda/40 px-[8px] py-[2px] rounded-full">
                                                                        Próximo horário de hoje
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* CONTROLES MOBILE + RODAPÉ COM LINK PARA PÁGINA COMPLETA */}
            <div className="mt-[22px] flex flex-col items-center gap-[14px]">
                <div className="flex md:hidden items-center gap-[12px]">
                    <button
                        type="button"
                        onClick={() => rolarPorCartao(-1)}
                        disabled={!podeVoltar}
                        aria-label="Dia anterior"
                        className="px-[16px] py-[8px] rounded-full bg-branco border border-marrom-claro/30 text-marrom-escuro font-bold text-[14px] disabled:opacity-40"
                    >
                        <i className="fa-solid fa-chevron-left mr-[6px]"></i>
                        Anterior
                    </button>
                    <button
                        type="button"
                        onClick={() => irParaDia(diaHoje)}
                        className="px-[16px] py-[8px] rounded-full bg-mostarda/30 text-marrom-escuro font-bold text-[14px]"
                    >
                        Ir para hoje
                    </button>
                    <button
                        type="button"
                        onClick={() => rolarPorCartao(1)}
                        disabled={!podeAvancar}
                        aria-label="Próximo dia"
                        className="px-[16px] py-[8px] rounded-full bg-branco border border-marrom-claro/30 text-marrom-escuro font-bold text-[14px] disabled:opacity-40"
                    >
                        Próximo
                        <i className="fa-solid fa-chevron-right ml-[6px]"></i>
                    </button>
                </div>

                {usandoReferencia && (
                    <p className="text-[13px] text-cinza-escuro/80 text-center">
                        Exibindo horários fixos de referência da paróquia. Confirme celebrações especiais nas redes sociais.
                    </p>
                )}

                <Link
                    to="/horarios"
                    className="inline-flex items-center gap-[8px] px-[26px] py-[12px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[16px] transition-colors duration-300 hover:bg-marrom-claro shadow-sm"
                >
                    <i className="fa-regular fa-calendar-days"></i>
                    Ver quadro completo de horários
                </Link>
            </div>
        </section>
    );
}
