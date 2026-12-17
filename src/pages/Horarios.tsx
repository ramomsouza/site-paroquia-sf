import { useEffect, useMemo, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { listarHorarios } from "../api/horarios";
import {
    ICONES_TIPO_HORARIO,
    normalizarSemanaCompleta,
    obterSemanaReferencia,
    ROTULOS_TIPO_HORARIO,
    TIPOS_HORARIO,
    type DiaHorarios,
    type TipoHorario,
} from "../types/horario";

export default function Horarios() {
    const diaHoje = useMemo(() => new Date().getDay(), []);

    const [semanaBase, setSemanaBase] = useState<DiaHorarios[]>([]);
    const [usandoReferencia, setUsandoReferencia] = useState(false);
    const [carregando, setCarregando] = useState(true);

    const [tipoSelecionado, setTipoSelecionado] = useState<TipoHorario | "">("");
    const [localSelecionado, setLocalSelecionado] = useState<string>("");
    const [apenasHoje, setApenasHoje] = useState(false);

    useEffect(() => {
        let cancelado = false;
        setCarregando(true);

        listarHorarios({ semanaCompleta: true })
            .then((data) => {
                if (cancelado) return;
                const normalizada = normalizarSemanaCompleta(data.dias);
                const total = normalizada.reduce((acc, d) => acc + d.horarios.length, 0);

                if (total > 0) {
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

    // Locais distintos disponíveis nos horários carregados
    const locaisDisponiveis = useMemo(() => {
        const conjunto = new Set<string>();
        for (const dia of semanaBase) {
            for (const h of dia.horarios) {
                if (h.local) conjunto.add(h.local);
            }
        }
        return Array.from(conjunto).sort((a, b) => a.localeCompare(b, "pt-BR"));
    }, [semanaBase]);

    const diasFiltrados = useMemo(() => {
        return semanaBase
            .filter((dia) => !apenasHoje || dia.diaSemana === diaHoje)
            .map((dia) => ({
                ...dia,
                horarios: dia.horarios.filter((h) => {
                    if (tipoSelecionado && h.tipo !== tipoSelecionado) return false;
                    if (localSelecionado && h.local !== localSelecionado) return false;
                    return true;
                }),
            }))
            .filter((dia) => dia.horarios.length > 0);
    }, [semanaBase, apenasHoje, diaHoje, tipoSelecionado, localSelecionado]);

    const temFiltro = Boolean(tipoSelecionado || localSelecionado || apenasHoje);

    function limparFiltros() {
        setTipoSelecionado("");
        setLocalSelecionado("");
        setApenasHoje(false);
    }

    return (
        <>
            <Header />

            <main className="bg-branco-amarelado min-h-screen pb-[80px]">
                {/* CABEÇALHO */}
                <section className="bg-gradient-to-b from-marrom-escuro to-marrom-claro text-branco text-center py-[80px] px-[20px]">
                    <div className="max-w-[800px] mx-auto">
                        <h1 className="text-[40px] md:text-[48px] font-bold mb-[15px] [text-shadow:1px_1px_3px_rgba(0,0,0,0.3)]">
                            Horários da Paróquia
                        </h1>
                        <p className="text-[20px] text-branco/90">
                            Confira os horários semanais de missas, confissões, adoração e atendimento da secretaria em nossas comunidades.
                        </p>
                    </div>
                </section>

                {/* FILTROS */}
                <section className="max-w-[950px] mx-auto mt-[40px] px-[20px] flex flex-col gap-[18px]">
                    {/* Pílulas de Tipo */}
                    <div className="flex flex-wrap justify-center gap-[10px]">
                        <button
                            type="button"
                            onClick={() => setTipoSelecionado("")}
                            className={`px-[18px] py-[9px] rounded-full text-[14px] font-bold transition-colors cursor-pointer ${
                                tipoSelecionado === ""
                                    ? "bg-marrom-escuro text-branco"
                                    : "bg-branco text-marrom-escuro border border-marrom-claro/30 hover:bg-mostarda/30"
                            }`}
                        >
                            Todos
                        </button>

                        {TIPOS_HORARIO.map((tipo) => (
                            <button
                                key={tipo.valor}
                                type="button"
                                onClick={() =>
                                    setTipoSelecionado((atual) =>
                                        atual === tipo.valor ? "" : tipo.valor
                                    )
                                }
                                className={`px-[18px] py-[9px] rounded-full text-[14px] font-bold transition-colors inline-flex items-center gap-[7px] cursor-pointer ${
                                    tipoSelecionado === tipo.valor
                                        ? "bg-marrom-escuro text-branco"
                                        : "bg-branco text-marrom-escuro border border-marrom-claro/30 hover:bg-mostarda/30"
                                }`}
                            >
                                <i className={`${tipo.icone} text-[13px]`}></i>
                                {tipo.rotulo}
                            </button>
                        ))}
                    </div>

                    {/* Filtro por Comunidade / Hoje */}
                    <div className="flex flex-wrap items-center justify-center gap-[12px]">
                        {locaisDisponiveis.length > 0 && (
                            <select
                                value={localSelecionado}
                                onChange={(e) => setLocalSelecionado(e.target.value)}
                                aria-label="Filtrar por comunidade ou local"
                                className="px-[16px] py-[9px] rounded-[8px] bg-branco border border-marrom-claro/30 text-marrom-escuro font-medium text-[14px] focus:outline-none focus:border-mostarda"
                            >
                                <option value="">Todas as comunidades e locais</option>
                                {locaisDisponiveis.map((loc) => (
                                    <option key={loc} value={loc}>
                                        {loc}
                                    </option>
                                ))}
                            </select>
                        )}

                        <button
                            type="button"
                            onClick={() => setApenasHoje((v) => !v)}
                            className={`px-[16px] py-[9px] rounded-[8px] text-[14px] font-bold transition-colors cursor-pointer ${
                                apenasHoje
                                    ? "bg-mostarda text-marrom-escuro"
                                    : "bg-branco text-marrom-escuro border border-marrom-claro/30 hover:bg-mostarda/25"
                            }`}
                        >
                            <i className="fa-regular fa-calendar-check mr-[6px]"></i>
                            {apenasHoje ? "Mostrando só hoje" : "Ver apenas hoje"}
                        </button>

                        {temFiltro && (
                            <button
                                type="button"
                                onClick={limparFiltros}
                                className="px-[14px] py-[9px] rounded-[8px] text-[14px] font-bold text-marrom-escuro underline cursor-pointer"
                            >
                                Limpar filtros
                            </button>
                        )}
                    </div>
                </section>

                {/* LISTA POR DIA */}
                <section className="max-w-[950px] mx-auto mt-[36px] px-[20px] flex flex-col gap-[24px]">
                    {carregando && (
                        <p className="text-center text-marrom-escuro">Carregando horários...</p>
                    )}

                    {!carregando && diasFiltrados.length === 0 && (
                        <div className="bg-branco rounded-[10px] p-[32px] text-center shadow-sm">
                            <p className="text-marrom-escuro text-[18px] font-bold mb-[8px]">
                                Nenhum horário encontrado para este filtro.
                            </p>
                            {temFiltro && (
                                <button
                                    type="button"
                                    onClick={limparFiltros}
                                    className="mt-[8px] px-[20px] py-[10px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] cursor-pointer"
                                >
                                    Mostrar todos os horários
                                </button>
                            )}
                        </div>
                    )}

                    {!carregando &&
                        diasFiltrados.map((dia) => {
                            const ehHoje = dia.diaSemana === diaHoje;

                            return (
                                <div
                                    key={dia.diaSemana}
                                    className={`bg-branco rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] p-[24px] md:p-[30px] ${
                                        ehHoje
                                            ? "border-l-[6px] border-mostarda ring-2 ring-mostarda/50"
                                            : "border-l-[6px] border-marrom-claro"
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-[12px] mb-[16px]">
                                        <h2 className="text-marrom-escuro text-[24px] font-bold">
                                            {dia.nome}
                                        </h2>
                                        {ehHoje && (
                                            <span className="px-[12px] py-[4px] rounded-full bg-mostarda text-marrom-escuro text-[12px] font-bold uppercase tracking-wider">
                                                Hoje
                                            </span>
                                        )}
                                    </div>

                                    <ul className="flex flex-col gap-[12px] list-none p-0 m-0">
                                        {dia.horarios.map((h) => (
                                            <li
                                                key={h.id}
                                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-[8px] p-[14px] rounded-[8px] bg-branco-amarelado"
                                            >
                                                <div className="flex flex-wrap items-center gap-[10px]">
                                                    <span className="text-marrom-escuro font-bold text-[18px]">
                                                        {h.horaInicio}
                                                        {h.horaFim ? ` às ${h.horaFim}` : ""}
                                                    </span>

                                                    <span className="px-[10px] py-[3px] rounded-full bg-marrom-escuro text-branco text-[12px] font-bold uppercase tracking-wide inline-flex items-center gap-[5px]">
                                                        <i
                                                            className={`${ICONES_TIPO_HORARIO[h.tipo]} text-[11px]`}
                                                        ></i>
                                                        {ROTULOS_TIPO_HORARIO[h.tipo]}
                                                    </span>

                                                    {h.local && (
                                                        <span className="text-marrom-escuro font-medium text-[15px] inline-flex items-center gap-[5px]">
                                                            <i className="fa-solid fa-location-dot text-marrom-claro text-[13px]"></i>
                                                            {h.local}
                                                        </span>
                                                    )}
                                                </div>

                                                {h.observacao && (
                                                    <p className="text-cinza-escuro text-[14px] sm:text-right">
                                                        {h.observacao}
                                                    </p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            );
                        })}

                    {!carregando && usandoReferencia && (
                        <p className="text-center text-[13px] text-cinza-escuro/80 mt-[8px]">
                            Exibindo horários fixos de referência da paróquia. Para celebrações especiais e feriados, acompanhe os avisos paroquiais.
                        </p>
                    )}
                </section>
            </main>

            <Footer />
        </>
    );
}
