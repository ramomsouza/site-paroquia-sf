import { useEffect, useMemo, useState, type FormEvent } from "react";
import ImportadorGoogleAgenda from "./ImportadorGoogleAgenda";
import {
    atualizarHorario,
    criarHorario,
    criarHorariosEmLote,
    excluirHorario,
    listarTodosHorariosAdmin,
} from "../../api/horarios";
import {
    HORARIOS_REFERENCIA_PAROQUIA,
    ICONES_TIPO_HORARIO,
    LOCAIS_PAROQUIA,
    NOMES_CURTOS_DIAS_SEMANA,
    NOMES_DIAS_SEMANA,
    ROTULOS_TIPO_HORARIO,
    TIPOS_HORARIO,
    type HorarioAdmin,
    type TipoHorario,
} from "../../types/horario";

export interface ResumoHorariosAdmin {
    total: number;
    ativos: number;
}

interface SecaoHorariosAdminProps {
    token: string | null;
    onNaoAutorizado: () => void;
    onResumoChange?: (resumo: ResumoHorariosAdmin) => void;
}

export default function SecaoHorariosAdmin({
    token,
    onNaoAutorizado,
    onResumoChange,
}: SecaoHorariosAdminProps) {
    const [horarios, setHorarios] = useState<HorarioAdmin[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [importando, setImportando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

    // Estado do formulário (criação em 1 ou vários dias OU edição de 1 item)
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [tipo, setTipo] = useState<TipoHorario>("MISSA");
    const [diasSelecionados, setDiasSelecionados] = useState<number[]>([0]);
    const [horaInicio, setHoraInicio] = useState("08:00");
    const [horaFim, setHoraFim] = useState("");
    const [local, setLocal] = useState("");
    const [observacao, setObservacao] = useState("");

    // Filtros da listagem
    const [filtroDia, setFiltroDia] = useState<number | "">("");
    const [filtroTipo, setFiltroTipo] = useState<TipoHorario | "">("");

    async function carregar() {
        if (!token) return onNaoAutorizado();
        setCarregando(true);
        setErro(null);

        try {
            const lista = await listarTodosHorariosAdmin(token);
            setHorarios(lista);
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao carregar horários.");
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

        listarTodosHorariosAdmin(token)
            .then((lista) => {
                if (!cancelado) setHorarios(lista);
            })
            .catch((err) => {
                if (cancelado) return;
                if (err instanceof Error && err.message === "Não autorizado") {
                    onNaoAutorizado();
                    return;
                }
                setErro(err instanceof Error ? err.message : "Erro ao carregar horários.");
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
            total: horarios.length,
            ativos: horarios.filter((h) => h.ativo).length,
        });
    }, [horarios, onResumoChange]);

    function alternarDiaNoFormulario(dia: number) {
        if (editandoId) {
            setDiasSelecionados([dia]);
            return;
        }
        setDiasSelecionados((atuais) =>
            atuais.includes(dia)
                ? atuais.filter((d) => d !== dia)
                : [...atuais, dia].sort((a, b) => a - b)
        );
    }

    function iniciarEdicao(item: HorarioAdmin) {
        setEditandoId(item.id);
        setTipo(item.tipo);
        setDiasSelecionados([item.diaSemana]);
        setHoraInicio(item.horaInicio);
        setHoraFim(item.horaFim ?? "");
        setLocal(item.local ?? "");
        setObservacao(item.observacao ?? "");
        setErro(null);
        setMensagemSucesso(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function cancelarEdicao() {
        setEditandoId(null);
        setTipo("MISSA");
        setDiasSelecionados([0]);
        setHoraInicio("08:00");
        setHoraFim("");
        setLocal("");
        setObservacao("");
        setErro(null);
    }

    async function handleSalvar(e: FormEvent) {
        e.preventDefault();
        if (!token) return onNaoAutorizado();

        if (diasSelecionados.length === 0) {
            setErro("Selecione pelo menos um dia da semana.");
            return;
        }
        if (horaFim.trim() && horaFim.trim() <= horaInicio) {
            setErro("A hora de término deve ser depois da hora de início.");
            return;
        }

        setSalvando(true);
        setErro(null);
        setMensagemSucesso(null);

        try {
            if (editandoId) {
                await atualizarHorario(
                    editandoId,
                    {
                        tipo,
                        diaSemana: diasSelecionados[0],
                        horaInicio,
                        horaFim: horaFim.trim() || null,
                        local: local.trim() || null,
                        observacao: observacao.trim() || null,
                    },
                    token
                );
                setMensagemSucesso("Horário atualizado com sucesso.");
                cancelarEdicao();
            } else if (diasSelecionados.length === 1) {
                await criarHorario(
                    {
                        tipo,
                        diaSemana: diasSelecionados[0]!,
                        horaInicio,
                        horaFim: horaFim.trim() || null,
                        local: local.trim() || null,
                        observacao: observacao.trim() || null,
                        ativo: true,
                    },
                    token
                );
                setMensagemSucesso("Horário adicionado.");
                setHoraFim("");
                setObservacao("");
            } else {
                const lote = diasSelecionados.map((dia) => ({
                    tipo,
                    diaSemana: dia,
                    horaInicio,
                    horaFim: horaFim.trim() || null,
                    local: local.trim() || null,
                    observacao: observacao.trim() || null,
                    ativo: true,
                }));
                await criarHorariosEmLote(lote, token);
                setMensagemSucesso(`${lote.length} horários adicionados de uma vez.`);
                setHoraFim("");
                setObservacao("");
            }

            await carregar();
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao salvar horário.");
        } finally {
            setSalvando(false);
        }
    }

    async function handleImportarPadrao() {
        if (!token) return onNaoAutorizado();
        if (
            horarios.length > 0 &&
            !window.confirm(
                "Já existem horários cadastrados. Deseja adicionar também os horários base do site?"
            )
        ) {
            return;
        }

        setImportando(true);
        setErro(null);
        setMensagemSucesso(null);

        try {
            const existentes = new Set(
                horarios.map(
                    (h) => `${h.tipo}|${h.diaSemana}|${h.horaInicio}|${(h.local ?? "").trim().toLowerCase()}`
                )
            );
            const novos = HORARIOS_REFERENCIA_PAROQUIA.filter(
                (h) =>
                    !existentes.has(
                        `${h.tipo}|${h.diaSemana}|${h.horaInicio}|${(h.local ?? "").trim().toLowerCase()}`
                    )
            );

            if (novos.length === 0) {
                setMensagemSucesso("Todos os horários base da paróquia já estavam cadastrados.");
                return;
            }

            await criarHorariosEmLote(novos, token);
            setMensagemSucesso(`${novos.length} horário(s) base importado(s) com sucesso!`);
            await carregar();
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(
                err instanceof Error
                    ? err.message
                    : "Não foi possível importar os horários."
            );
        } finally {
            setImportando(false);
        }
    }

    async function handleAlternarAtivo(horario: HorarioAdmin) {
        if (!token) return onNaoAutorizado();
        setErro(null);

        try {
            const atualizado = await atualizarHorario(
                horario.id,
                { ativo: !horario.ativo },
                token
            );
            setHorarios((lista) =>
                lista.map((item) => (item.id === horario.id ? atualizado : item))
            );
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao atualizar horário.");
        }
    }

    async function handleExcluir(id: string) {
        if (!token) return onNaoAutorizado();
        if (!window.confirm("Deseja realmente excluir este horário?")) return;
        setErro(null);

        try {
            await excluirHorario(id, token);
            setHorarios((lista) => lista.filter((item) => item.id !== id));
            if (editandoId === id) cancelarEdicao();
        } catch (err) {
            if (err instanceof Error && err.message === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(err instanceof Error ? err.message : "Erro ao excluir horário.");
        }
    }

    const horariosAgrupados = useMemo(() => {
        const filtrados = horarios.filter((h) => {
            if (filtroDia !== "" && h.diaSemana !== filtroDia) return false;
            if (filtroTipo !== "" && h.tipo !== filtroTipo) return false;
            return true;
        });

        return NOMES_DIAS_SEMANA.map((nome, diaSemana) => ({
            diaSemana,
            nome,
            itens: filtrados
                .filter((h) => h.diaSemana === diaSemana)
                .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)),
        })).filter((g) => g.itens.length > 0);
    }, [horarios, filtroDia, filtroTipo]);

    return (
        <div className="flex flex-col gap-[24px]">
            {/* IMPORTADOR DIRETO DO GOOGLE AGENDA */}
            <ImportadorGoogleAgenda
                token={token}
                horariosExistentes={horarios}
                onNaoAutorizado={onNaoAutorizado}
                onImportacaoConcluida={async (msg) => {
                    setMensagemSucesso(msg);
                    await carregar();
                }}
            />

            {/* FORMULÁRIO DE CRIAÇÃO / EDIÇÃO */}
            <form
                onSubmit={handleSalvar}
                className="bg-branco p-[28px] md:p-[36px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] border-t-[5px] border-mostarda flex flex-col gap-[18px]"
            >
                <div className="flex flex-wrap items-center justify-between gap-[12px]">
                    <div>
                        <h2 className="text-marrom-escuro text-[22px] font-bold">
                            {editandoId ? "Editar Horário" : "Adicionar Horário Semanal"}
                        </h2>
                        <p className="text-cinza-escuro text-[14px]">
                            Os horários ativos aparecem automaticamente no carrossel da Home e na página de horários.
                        </p>
                    </div>
                </div>

                {/* Tipo */}
                <div className="flex flex-col gap-[8px]">
                    <span className="text-marrom-escuro font-bold">Tipo de horário</span>
                    <div className="flex flex-wrap gap-[8px]">
                        {TIPOS_HORARIO.map((t) => (
                            <button
                                key={t.valor}
                                type="button"
                                onClick={() => setTipo(t.valor)}
                                className={`px-[14px] py-[8px] rounded-[8px] text-[14px] font-bold inline-flex items-center gap-[7px] transition-colors cursor-pointer ${
                                    tipo === t.valor
                                        ? "bg-marrom-escuro text-branco"
                                        : "bg-branco-amarelado text-marrom-escuro hover:bg-mostarda/30"
                                }`}
                            >
                                <i className={t.icone}></i>
                                {t.rotulo}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Dias da Semana */}
                <div className="flex flex-col gap-[8px]">
                    <div className="flex flex-wrap items-center justify-between gap-[8px]">
                        <span className="text-marrom-escuro font-bold">
                            {editandoId
                                ? "Dia da semana"
                                : "Dias da semana (pode marcar vários de uma vez)"}
                        </span>
                        {!editandoId && (
                            <div className="flex gap-[8px] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => setDiasSelecionados([1, 2, 3, 4, 5])}
                                    className="px-[8px] py-[3px] rounded bg-branco-amarelado text-marrom-escuro font-bold hover:bg-mostarda/30 cursor-pointer"
                                >
                                    Seg a Sex
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDiasSelecionados([0, 6])}
                                    className="px-[8px] py-[3px] rounded bg-branco-amarelado text-marrom-escuro font-bold hover:bg-mostarda/30 cursor-pointer"
                                >
                                    Fim de semana
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-[8px]">
                        {NOMES_CURTOS_DIAS_SEMANA.map((rotulo, idx) => {
                            const marcado = diasSelecionados.includes(idx);
                            return (
                                <button
                                    key={rotulo}
                                    type="button"
                                    onClick={() => alternarDiaNoFormulario(idx)}
                                    className={`px-[14px] py-[9px] rounded-[8px] text-[14px] font-bold transition-colors cursor-pointer ${
                                        marcado
                                            ? "bg-mostarda text-marrom-escuro shadow-sm"
                                            : "bg-branco-amarelado text-cinza-escuro hover:bg-mostarda/20"
                                    }`}
                                >
                                    {rotulo}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Hora início e Hora fim */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[16px]">
                    <label className="flex flex-col gap-[6px]">
                        <span className="text-marrom-escuro font-bold">Hora início</span>
                        <input
                            type="time"
                            value={horaInicio}
                            onChange={(e) => setHoraInicio(e.target.value)}
                            required
                            className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                        />
                    </label>

                    <label className="flex flex-col gap-[6px]">
                        <span className="text-marrom-escuro font-bold">
                            Hora fim <span className="font-normal text-gray-500">(opcional)</span>
                        </span>
                        <input
                            type="time"
                            value={horaFim}
                            onChange={(e) => setHoraFim(e.target.value)}
                            className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                        />
                    </label>
                </div>

                {/* Local / Comunidade */}
                <label className="flex flex-col gap-[6px]">
                    <span className="text-marrom-escuro font-bold">
                        Comunidade / Local{" "}
                        <span className="font-normal text-gray-500">(opcional)</span>
                    </span>
                    <input
                        list="locais-paroquia"
                        value={local}
                        onChange={(e) => setLocal(e.target.value)}
                        maxLength={150}
                        placeholder="Selecione ou digite (ex: Matriz São Fidélis)"
                        className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                    />
                    <datalist id="locais-paroquia">
                        {LOCAIS_PAROQUIA.map((nomeLocal) => (
                            <option key={nomeLocal} value={nomeLocal} />
                        ))}
                    </datalist>
                    <div className="flex flex-wrap gap-[6px] mt-[2px]">
                        {["Matriz São Fidélis", "Secretaria Paroquial"].map((atalho) => (
                            <button
                                key={atalho}
                                type="button"
                                onClick={() => setLocal(atalho)}
                                className="text-[12px] px-[9px] py-[3px] rounded-full bg-branco-amarelado text-marrom-escuro hover:bg-mostarda/30 cursor-pointer"
                            >
                                {atalho}
                            </button>
                        ))}
                    </div>
                </label>

                <label className="flex flex-col gap-[6px]">
                    <span className="text-marrom-escuro font-bold">
                        Observação <span className="font-normal text-gray-500">(opcional)</span>
                    </span>
                    <input
                        value={observacao}
                        onChange={(e) => setObservacao(e.target.value)}
                        maxLength={300}
                        placeholder="Ex: Missa com crianças, 1ª sexta-feira do mês..."
                        className="px-[14px] py-[10px] rounded-[8px] border border-gray-300 focus:outline-none focus:border-mostarda"
                    />
                </label>

                {erro && <p className="text-red-600 text-[14px] font-medium">{erro}</p>}
                {mensagemSucesso && (
                    <p className="text-green-700 text-[14px] font-medium">
                        {mensagemSucesso}
                    </p>
                )}

                <div className="flex flex-wrap gap-[12px]">
                    <button
                        type="submit"
                        disabled={salvando}
                        className="flex-1 py-[12px] px-[20px] rounded-[8px] bg-marrom-escuro text-branco font-bold transition-colors duration-300 hover:bg-marrom-claro disabled:opacity-60 cursor-pointer"
                    >
                        {salvando
                            ? "Salvando..."
                            : editandoId
                              ? "Salvar alterações"
                              : diasSelecionados.length > 1
                                ? `Adicionar em ${diasSelecionados.length} dias`
                                : "Adicionar horário"}
                    </button>

                    {editandoId && (
                        <button
                            type="button"
                            onClick={cancelarEdicao}
                            className="py-[12px] px-[20px] rounded-[8px] border border-marrom-escuro/30 text-marrom-escuro font-bold hover:bg-marrom-escuro/10 cursor-pointer"
                        >
                            Cancelar edição
                        </button>
                    )}
                </div>
            </form>

            {/* LISTA DE HORÁRIOS CADASTRADOS */}
            <section className="bg-branco p-[26px] md:p-[32px] rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] flex flex-col gap-[20px]">
                <div className="flex flex-wrap items-center justify-between gap-[12px]">
                    <h3 className="text-marrom-escuro text-[20px] font-bold">
                        Horários cadastrados ({horarios.length})
                    </h3>

                    <button
                        type="button"
                        disabled={importando}
                        onClick={handleImportarPadrao}
                        className="px-[14px] py-[8px] rounded-[8px] bg-mostarda/35 text-marrom-escuro font-bold text-[13px] hover:bg-mostarda/60 disabled:opacity-60 cursor-pointer"
                    >
                        {importando ? "Importando..." : "Importar horários base do site"}
                    </button>
                </div>

                {horarios.length > 0 && (
                    <div className="flex flex-wrap gap-[10px]">
                        <select
                            aria-label="Filtrar por dia da semana"
                            value={filtroDia}
                            onChange={(e) =>
                                setFiltroDia(
                                    e.target.value === "" ? "" : Number(e.target.value)
                                )
                            }
                            className="px-[12px] py-[8px] rounded-[8px] border border-gray-300 bg-branco text-[14px]"
                        >
                            <option value="">Todos os dias</option>
                            {NOMES_DIAS_SEMANA.map((nome, idx) => (
                                <option key={nome} value={idx}>
                                    {nome}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filtrar por tipo de horário"
                            value={filtroTipo}
                            onChange={(e) =>
                                setFiltroTipo(e.target.value as TipoHorario | "")
                            }
                            className="px-[12px] py-[8px] rounded-[8px] border border-gray-300 bg-branco text-[14px]"
                        >
                            <option value="">Todos os tipos</option>
                            {TIPOS_HORARIO.map((t) => (
                                <option key={t.valor} value={t.valor}>
                                    {t.rotulo}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {carregando ? (
                    <p className="text-marrom-escuro">Carregando...</p>
                ) : horarios.length === 0 ? (
                    <p className="text-cinza-escuro">
                        Nenhum horário cadastrado no banco ainda. Você pode adicionar acima ou clicar em{" "}
                        <strong>"Importar horários base do site"</strong> para cadastrar a programação inicial em 1 clique.
                    </p>
                ) : horariosAgrupados.length === 0 ? (
                    <p className="text-cinza-escuro">
                        Nenhum horário corresponde aos filtros selecionados.
                    </p>
                ) : (
                    <div className="flex flex-col gap-[20px]">
                        {horariosAgrupados.map((grupo) => (
                            <div key={grupo.diaSemana}>
                                <h4 className="text-marrom-escuro font-bold text-[17px] mb-[10px] pb-[6px] border-b border-marrom-claro/20">
                                    {grupo.nome}
                                </h4>
                                <ul className="flex flex-col gap-[10px] list-none p-0 m-0">
                                    {grupo.itens.map((h) => (
                                        <li
                                            key={h.id}
                                            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-[12px] p-[14px] rounded-[8px] border ${
                                                h.ativo
                                                    ? "bg-branco-amarelado border-marrom-claro/20"
                                                    : "bg-gray-100 border-gray-300 opacity-65"
                                            }`}
                                        >
                                            <div>
                                                <p className="font-bold text-marrom-escuro flex flex-wrap items-center gap-[8px]">
                                                    <span>
                                                        {h.horaInicio}
                                                        {h.horaFim ? `–${h.horaFim}` : ""}
                                                    </span>
                                                    <span className="px-[8px] py-[1px] rounded-full bg-marrom-escuro text-branco text-[11px] uppercase inline-flex items-center gap-[4px]">
                                                        <i
                                                            className={`${ICONES_TIPO_HORARIO[h.tipo]} text-[10px]`}
                                                        ></i>
                                                        {ROTULOS_TIPO_HORARIO[h.tipo]}
                                                    </span>
                                                    {!h.ativo && (
                                                        <span className="text-[11px] uppercase text-gray-600 font-bold">
                                                            (Oculto)
                                                        </span>
                                                    )}
                                                </p>
                                                {(h.local || h.observacao) && (
                                                    <p className="text-[14px] text-cinza-escuro mt-[2px]">
                                                        {[h.local, h.observacao]
                                                            .filter(Boolean)
                                                            .join(" — ")}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-[8px]">
                                                <button
                                                    type="button"
                                                    onClick={() => iniciarEdicao(h)}
                                                    className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold bg-mostarda/40 text-marrom-escuro hover:bg-mostarda cursor-pointer"
                                                >
                                                    Editar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleAlternarAtivo(h)}
                                                    className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold border border-marrom-escuro/30 text-marrom-escuro hover:bg-marrom-escuro/10 cursor-pointer"
                                                >
                                                    {h.ativo ? "Ocultar" : "Ativar"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleExcluir(h.id)}
                                                    className="px-[12px] py-[6px] rounded-[6px] text-[13px] font-bold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                                >
                                                    Excluir
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
