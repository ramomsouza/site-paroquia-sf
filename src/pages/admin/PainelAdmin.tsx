import { useCallback, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import SecaoArtigosAdmin, {
    type ResumoArtigosAdmin,
} from "../../components/admin/SecaoArtigosAdmin";
import SecaoHorariosAdmin, {
    type ResumoHorariosAdmin,
} from "../../components/admin/SecaoHorariosAdmin";
import SecaoPadresAdmin, {
    type ResumoPadresAdmin,
} from "../../components/admin/SecaoPadresAdmin";
import SecaoIgrejasAdmin, {
    type ResumoIgrejasAdmin,
} from "../../components/admin/SecaoIgrejasAdmin";
import SecaoEventosAdmin, {
    type ResumoEventosAdmin,
} from "../../components/admin/SecaoEventosAdmin";
import ModalAlterarSenha from "../../components/admin/ModalAlterarSenha";
import logoParoquia from "../../assets/logo.png";

type AbaAdmin = "artigos" | "eventos" | "horarios" | "padres" | "igrejas";

const ABAS_VALIDAS = new Set<string>(["artigos", "eventos", "horarios", "padres", "igrejas"]);

export default function PainelAdmin() {
    const { token, admin, logout } = useAuth();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const abaParam = searchParams.get("aba") ?? "";
    const abaAtiva: AbaAdmin = ABAS_VALIDAS.has(abaParam)
        ? (abaParam as AbaAdmin)
        : "artigos";
    const [abasMontadas, setAbasMontadas] = useState<AbaAdmin[]>([abaAtiva]);

    const abasParaRenderizar = abasMontadas.includes(abaAtiva)
        ? abasMontadas
        : [...abasMontadas, abaAtiva];

    const [resumoArtigos, setResumoArtigos] = useState<ResumoArtigosAdmin>({
        total: 0,
        publicados: 0,
        rascunhos: 0,
        destaques: 0,
    });
    const [resumoHorarios, setResumoHorarios] = useState<ResumoHorariosAdmin>({
        total: 0,
        ativos: 0,
    });
    const [resumoPadres, setResumoPadres] = useState<ResumoPadresAdmin>({
        total: 0,
        ativos: 0,
    });
    const [resumoIgrejas, setResumoIgrejas] = useState<ResumoIgrejasAdmin>({
        total: 0,
        ativas: 0,
    });
    const [resumoEventos, setResumoEventos] = useState<ResumoEventosAdmin>({
        total: 0,
        publicados: 0,
    });
    const [modalSenhaAberto, setModalSenhaAberto] = useState(false);

    const handleNaoAutorizado = useCallback(() => {
        logout();
        navigate("/admin/login");
    }, [logout, navigate]);

    function trocarAba(novaAba: AbaAdmin) {
        setAbasMontadas((atuais) =>
            atuais.includes(novaAba) ? atuais : [...atuais, novaAba]
        );
        setSearchParams({ aba: novaAba }, { replace: true });
    }

    function handleSair() {
        logout();
        navigate("/admin/login");
    }

    const abasMenu: Array<{ id: AbaAdmin; rotulo: string; icone: string }> = [
        { id: "artigos", rotulo: "Artigos", icone: "fa-regular fa-newspaper" },
        { id: "eventos", rotulo: "Eventos", icone: "fa-regular fa-calendar-days" },
        { id: "horarios", rotulo: "Horários", icone: "fa-regular fa-clock" },
        { id: "padres", rotulo: "Padres", icone: "fa-solid fa-user-tie" },
        { id: "igrejas", rotulo: "Igrejas e Capelas", icone: "fa-solid fa-church" },
    ];

    return (
        <div className="bg-branco-amarelado min-h-screen flex flex-col">
            {/* TOPO FIXO DO PAINEL ADMINISTRATIVO */}
            <header className="bg-marrom-escuro text-branco shadow-md sticky top-0 z-40">
                <div className="max-w-[1150px] mx-auto px-[20px] py-[14px] flex flex-wrap items-center justify-between gap-[14px]">
                    <div className="flex items-center gap-[14px]">
                        <img
                            src={logoParoquia}
                            alt="Logo da Paróquia"
                            className="h-[46px] w-[46px] rounded-full bg-white object-contain p-[2px]"
                        />
                        <div>
                            <h1 className="text-[20px] md:text-[22px] font-bold leading-tight">
                                Painel Administrativo
                            </h1>
                            <p className="text-[12px] text-branco/75">
                                {admin
                                    ? `${admin.nome} • ${admin.email}`
                                    : "Paróquia Santuário São Fidélis"}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-[10px]">
                        <button
                            type="button"
                            onClick={() => setModalSenhaAberto(true)}
                            className="px-[14px] py-[8px] rounded-[8px] border border-branco/25 text-branco text-[14px] font-bold hover:bg-branco/10 transition-colors inline-flex items-center gap-[7px] cursor-pointer"
                        >
                            <i className="fa-solid fa-key text-[12px]"></i>
                            Alterar senha
                        </button>
                        <Link
                            to="/"
                            className="px-[14px] py-[8px] rounded-[8px] border border-branco/25 text-branco text-[14px] font-bold hover:bg-branco/10 transition-colors inline-flex items-center gap-[7px]"
                        >
                            <i className="fa-solid fa-arrow-up-right-from-square text-[12px]"></i>
                            Ver site
                        </Link>
                        <button
                            type="button"
                            onClick={handleSair}
                            className="px-[14px] py-[8px] rounded-[8px] bg-mostarda text-marrom-escuro text-[14px] font-bold hover:bg-marrom-claro hover:text-branco transition-colors inline-flex items-center gap-[7px] cursor-pointer"
                        >
                            <i className="fa-solid fa-right-from-bracket text-[13px]"></i>
                            Sair
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-[1150px] w-full mx-auto px-[20px] py-[30px] flex-1 flex flex-col gap-[24px]">
                {/* 5 CARDS DE RESUMO E TROCA RÁPIDA DE SEÇÃO */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-[14px]">
                    <button
                        type="button"
                        onClick={() => trocarAba("artigos")}
                        className={`text-left p-[18px] rounded-[12px] bg-branco shadow-[0_4px_14px_rgba(0,0,0,0.05)] transition-all cursor-pointer flex items-center justify-between gap-[10px] ${
                            abaAtiva === "artigos"
                                ? "ring-2 ring-mostarda border-l-[6px] border-mostarda"
                                : "border-l-[6px] border-marrom-claro/40 opacity-85 hover:opacity-100"
                        }`}
                    >
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-marrom-claro">
                                Publicações
                            </span>
                            <p className="text-marrom-escuro text-[22px] font-bold mt-[2px]">
                                {resumoArtigos.publicados}{" "}
                                <span className="text-[13px] font-normal text-cinza-escuro">
                                    no ar
                                </span>
                            </p>
                            <p className="text-[12px] text-cinza-escuro mt-[2px]">
                                {resumoArtigos.rascunhos} rascunhos
                            </p>
                        </div>
                        <div className="w-[42px] h-[42px] rounded-full bg-branco-amarelado flex items-center justify-center text-marrom-escuro text-[18px] flex-shrink-0">
                            <i className="fa-regular fa-newspaper"></i>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => trocarAba("eventos")}
                        className={`text-left p-[18px] rounded-[12px] bg-branco shadow-[0_4px_14px_rgba(0,0,0,0.05)] transition-all cursor-pointer flex items-center justify-between gap-[10px] ${
                            abaAtiva === "eventos"
                                ? "ring-2 ring-mostarda border-l-[6px] border-mostarda"
                                : "border-l-[6px] border-marrom-claro/40 opacity-85 hover:opacity-100"
                        }`}
                    >
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-marrom-claro">
                                Agenda
                            </span>
                            <p className="text-marrom-escuro text-[22px] font-bold mt-[2px]">
                                {resumoEventos.publicados}{" "}
                                <span className="text-[13px] font-normal text-cinza-escuro">
                                    no ar
                                </span>
                            </p>
                            <p className="text-[12px] text-cinza-escuro mt-[2px]">
                                {resumoEventos.total} cadastrados
                            </p>
                        </div>
                        <div className="w-[42px] h-[42px] rounded-full bg-branco-amarelado flex items-center justify-center text-marrom-escuro text-[18px] flex-shrink-0">
                            <i className="fa-regular fa-calendar-days"></i>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => trocarAba("horarios")}
                        className={`text-left p-[18px] rounded-[12px] bg-branco shadow-[0_4px_14px_rgba(0,0,0,0.05)] transition-all cursor-pointer flex items-center justify-between gap-[10px] ${
                            abaAtiva === "horarios"
                                ? "ring-2 ring-mostarda border-l-[6px] border-mostarda"
                                : "border-l-[6px] border-marrom-claro/40 opacity-85 hover:opacity-100"
                        }`}
                    >
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-marrom-claro">
                                Horários
                            </span>
                            <p className="text-marrom-escuro text-[22px] font-bold mt-[2px]">
                                {resumoHorarios.ativos}{" "}
                                <span className="text-[13px] font-normal text-cinza-escuro">
                                    ativos
                                </span>
                            </p>
                            <p className="text-[12px] text-cinza-escuro mt-[2px]">
                                {resumoHorarios.total} cadastrados
                            </p>
                        </div>
                        <div className="w-[42px] h-[42px] rounded-full bg-branco-amarelado flex items-center justify-center text-marrom-escuro text-[18px] flex-shrink-0">
                            <i className="fa-regular fa-clock"></i>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => trocarAba("padres")}
                        className={`text-left p-[18px] rounded-[12px] bg-branco shadow-[0_4px_14px_rgba(0,0,0,0.05)] transition-all cursor-pointer flex items-center justify-between gap-[10px] ${
                            abaAtiva === "padres"
                                ? "ring-2 ring-mostarda border-l-[6px] border-mostarda"
                                : "border-l-[6px] border-marrom-claro/40 opacity-85 hover:opacity-100"
                        }`}
                    >
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-marrom-claro">
                                Clero
                            </span>
                            <p className="text-marrom-escuro text-[22px] font-bold mt-[2px]">
                                {resumoPadres.ativos}{" "}
                                <span className="text-[13px] font-normal text-cinza-escuro">
                                    padres
                                </span>
                            </p>
                            <p className="text-[12px] text-cinza-escuro mt-[2px]">
                                Pároco e histórico
                            </p>
                        </div>
                        <div className="w-[42px] h-[42px] rounded-full bg-branco-amarelado flex items-center justify-center text-marrom-escuro text-[18px] flex-shrink-0">
                            <i className="fa-solid fa-user-tie"></i>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => trocarAba("igrejas")}
                        className={`text-left p-[18px] rounded-[12px] bg-branco shadow-[0_4px_14px_rgba(0,0,0,0.05)] transition-all cursor-pointer flex items-center justify-between gap-[10px] ${
                            abaAtiva === "igrejas"
                                ? "ring-2 ring-mostarda border-l-[6px] border-mostarda"
                                : "border-l-[6px] border-marrom-claro/40 opacity-85 hover:opacity-100"
                        }`}
                    >
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-marrom-claro">
                                Comunidades
                            </span>
                            <p className="text-marrom-escuro text-[22px] font-bold mt-[2px]">
                                {resumoIgrejas.ativas}{" "}
                                <span className="text-[13px] font-normal text-cinza-escuro">
                                    igrejas
                                </span>
                            </p>
                            <p className="text-[12px] text-cinza-escuro mt-[2px]">
                                Matriz e capelas
                            </p>
                        </div>
                        <div className="w-[42px] h-[42px] rounded-full bg-branco-amarelado flex items-center justify-center text-marrom-escuro text-[18px] flex-shrink-0">
                            <i className="fa-solid fa-church"></i>
                        </div>
                    </button>
                </section>

                {/* BARRA DE ABAS */}
                <nav
                    aria-label="Seções do painel administrativo"
                    className="flex flex-wrap gap-[8px] border-b border-marrom-claro/30 pb-[2px]"
                >
                    {abasMenu.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => trocarAba(item.id)}
                            className={`px-[18px] py-[11px] rounded-t-[10px] font-bold text-[15px] inline-flex items-center gap-[8px] transition-colors cursor-pointer ${
                                abaAtiva === item.id
                                    ? "bg-marrom-escuro text-branco"
                                    : "bg-branco/70 text-marrom-escuro hover:bg-branco"
                            }`}
                        >
                            <i className={item.icone}></i>
                            {item.rotulo}
                        </button>
                    ))}
                </nav>

                {/* SEÇÕES MONTADAS SOB DEMANDA (e mantidas montadas após visitadas para preservar rascunhos) */}
                {abasParaRenderizar.includes("artigos") && (
                    <div className={abaAtiva === "artigos" ? "block" : "hidden"}>
                        <SecaoArtigosAdmin
                            token={token}
                            onNaoAutorizado={handleNaoAutorizado}
                            onResumoChange={setResumoArtigos}
                        />
                    </div>
                )}

                {abasParaRenderizar.includes("eventos") && (
                    <div className={abaAtiva === "eventos" ? "block" : "hidden"}>
                        <SecaoEventosAdmin
                            token={token}
                            onNaoAutorizado={handleNaoAutorizado}
                            onResumoChange={setResumoEventos}
                        />
                    </div>
                )}

                {abasParaRenderizar.includes("horarios") && (
                    <div className={abaAtiva === "horarios" ? "block" : "hidden"}>
                        <SecaoHorariosAdmin
                            token={token}
                            onNaoAutorizado={handleNaoAutorizado}
                            onResumoChange={setResumoHorarios}
                        />
                    </div>
                )}

                {abasParaRenderizar.includes("padres") && (
                    <div className={abaAtiva === "padres" ? "block" : "hidden"}>
                        <SecaoPadresAdmin
                            token={token}
                            onNaoAutorizado={handleNaoAutorizado}
                            onResumoChange={setResumoPadres}
                        />
                    </div>
                )}

                {abasParaRenderizar.includes("igrejas") && (
                    <div className={abaAtiva === "igrejas" ? "block" : "hidden"}>
                        <SecaoIgrejasAdmin
                            token={token}
                            onNaoAutorizado={handleNaoAutorizado}
                            onResumoChange={setResumoIgrejas}
                        />
                    </div>
                )}
            </main>

            <ModalAlterarSenha
                aberto={modalSenhaAberto}
                onFechar={() => setModalSenhaAberto(false)}
                token={token}
                onNaoAutorizado={handleNaoAutorizado}
            />
        </div>
    );
}
