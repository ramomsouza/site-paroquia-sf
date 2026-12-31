import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { listarEventos } from "../api/eventos";
import type { Evento } from "../types/evento";

function formatarDataEvento(iso: string): string {
    return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    }).format(new Date(iso));
}

function formatarHoraEvento(iso: string): string {
    return new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(iso));
}

function obterDiaMes(iso: string): { dia: string; mes: string } {
    const data = new Date(iso);
    const dia = String(data.getDate()).padStart(2, "0");
    const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" })
        .format(data)
        .replace(".", "")
        .toUpperCase();
    return { dia, mes };
}

export default function Eventos() {
    const [eventos, setEventos] = useState<Evento[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);
    const [abaPeriodo, setAbaPeriodo] = useState<"proximos" | "todos">("proximos");
    const [agora] = useState(() => Date.now());

    useEffect(() => {
        let cancelado = false;

        listarEventos()
            .then((lista) => {
                if (!cancelado) setEventos(lista);
            })
            .catch((err) => {
                if (!cancelado) {
                    setErro(
                        err instanceof Error
                            ? err.message
                            : "Não foi possível carregar os eventos."
                    );
                }
            })
            .finally(() => {
                if (!cancelado) setCarregando(false);
            });

        return () => {
            cancelado = true;
        };
    }, []);

    const eventosFiltrados = useMemo(() => {
        if (abaPeriodo === "todos") return eventos;
        return eventos.filter((ev) => {
            const referencia = ev.fim
                ? new Date(ev.fim).getTime()
                : new Date(ev.inicio).getTime();
            return referencia >= agora;
        });
    }, [eventos, abaPeriodo, agora]);

    return (
        <div className="bg-branco-amarelado min-h-screen flex flex-col">
            <Header />

            <section className="bg-gradient-to-b from-marrom-escuro to-marrom-claro py-[80px] px-[20px] text-center shadow-md">
                <span className="text-mostarda font-bold uppercase tracking-widest text-[13px]">
                    Agenda Paroquial
                </span>
                <h1 className="text-branco text-[36px] md:text-[48px] font-bold mt-[6px] [text-shadow:1px_1px_3px_rgba(0,0,0,0.3)]">
                    Eventos da Paróquia
                </h1>
                <p className="text-branco-amarelado text-[18px] md:text-[20px] max-w-[680px] mx-auto mt-[12px]">
                    Acompanhe festas do padroeiro, retiros, quermesses, encontros de catequese e demais celebrações especiais do Santuário São Fidélis.
                </p>
            </section>

            <main className="max-w-[1150px] w-full mx-auto px-[20px] py-[40px] flex-1">
                <div className="text-center mb-[32px]">
                    <div className="inline-flex items-center gap-[8px] bg-branco p-[6px] rounded-full shadow-sm border border-marrom-claro/20">
                        <button
                            type="button"
                            onClick={() => setAbaPeriodo("proximos")}
                            className={`px-[18px] py-[8px] rounded-full text-[14px] font-bold transition-colors cursor-pointer ${
                                abaPeriodo === "proximos"
                                    ? "bg-marrom-escuro text-branco"
                                    : "text-marrom-escuro hover:bg-branco-amarelado"
                            }`}
                        >
                            Próximos eventos
                        </button>
                        <button
                            type="button"
                            onClick={() => setAbaPeriodo("todos")}
                            className={`px-[18px] py-[8px] rounded-full text-[14px] font-bold transition-colors cursor-pointer ${
                                abaPeriodo === "todos"
                                    ? "bg-marrom-escuro text-branco"
                                    : "text-marrom-escuro hover:bg-branco-amarelado"
                            }`}
                        >
                            Todos ({eventos.length})
                        </button>
                    </div>
                </div>

                {carregando ? (
                    <p className="text-center text-marrom-escuro text-[18px] py-[40px]">
                        Carregando agenda...
                    </p>
                ) : erro ? (
                    <div className="bg-red-50 border-l-[4px] border-red-600 text-red-800 p-[20px] rounded-[10px] text-center">
                        {erro}
                    </div>
                ) : eventosFiltrados.length === 0 ? (
                    <div className="bg-branco rounded-[14px] p-[40px] text-center shadow-[0_4px_15px_rgba(0,0,0,0.05)]">
                        <i className="fa-regular fa-calendar text-[38px] text-marrom-claro mb-[12px]"></i>
                        <h2 className="text-marrom-escuro text-[22px] font-bold">
                            Nenhum evento agendado neste período
                        </h2>
                        <p className="text-cinza-escuro mt-[6px]">
                            Volte em breve para conferir a próxima programação da paróquia.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[24px]">
                        {eventosFiltrados.map((evento) => {
                            const { dia, mes } = obterDiaMes(evento.inicio);
                            return (
                                <Link
                                    key={evento.id}
                                    to={`/eventos/${evento.slug}`}
                                    className="group bg-branco rounded-[14px] overflow-hidden shadow-[0_6px_18px_rgba(51,25,5,0.06)] hover:shadow-[0_10px_28px_rgba(51,25,5,0.12)] transition-all flex flex-col"
                                >
                                    <div className="relative h-[200px] bg-marrom-escuro/10 overflow-hidden">
                                        {evento.imagemCapa ? (
                                            <img
                                                src={evento.imagemCapa}
                                                alt={evento.titulo}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-marrom-escuro text-mostarda">
                                                <i className="fa-regular fa-calendar-days text-[48px]"></i>
                                            </div>
                                        )}

                                        <div className="absolute top-[12px] left-[12px] bg-branco text-marrom-escuro rounded-[10px] px-[12px] py-[8px] text-center shadow-md leading-tight">
                                            <span className="block text-[20px] font-bold">
                                                {dia}
                                            </span>
                                            <span className="block text-[11px] font-bold text-marrom-claro">
                                                {mes}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-[20px] flex-1 flex flex-col gap-[10px]">
                                        <h2 className="text-marrom-escuro text-[20px] font-bold leading-snug group-hover:text-marrom-claro transition-colors">
                                            {evento.titulo}
                                        </h2>

                                        <div className="flex flex-col gap-[4px] text-[13px] text-cinza-escuro">
                                            <p className="inline-flex items-center gap-[7px]">
                                                <i className="fa-regular fa-clock text-mostarda"></i>
                                                {formatarDataEvento(evento.inicio)} às{" "}
                                                {formatarHoraEvento(evento.inicio)}
                                            </p>
                                            {evento.local && (
                                                <p className="inline-flex items-center gap-[7px]">
                                                    <i className="fa-solid fa-location-dot text-mostarda"></i>
                                                    {evento.local}
                                                </p>
                                            )}
                                        </div>

                                        <p className="text-cinza-escuro text-[14px] line-clamp-3 mt-[2px]">
                                            {evento.descricao}
                                        </p>

                                        <span className="mt-auto pt-[8px] text-[14px] font-bold text-marrom-escuro inline-flex items-center gap-[6px]">
                                            Ver detalhes
                                            <i className="fa-solid fa-arrow-right text-[12px] group-hover:translate-x-1 transition-transform"></i>
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}
