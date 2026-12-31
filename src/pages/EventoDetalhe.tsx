import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { buscarEventoPorSlug } from "../api/eventos";
import type { EventoDetalhe } from "../types/evento";

function formatarDataHora(iso: string): string {
    const formatado = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(iso));
    return formatado.charAt(0).toUpperCase() + formatado.slice(1);
}

export default function EventoDetalhe() {
    const { slug } = useParams<{ slug: string }>();
    const [resultado, setResultado] = useState<{
        slug: string;
        evento: EventoDetalhe | null;
        erro: string | null;
    } | null>(null);

    const respostaAtual = slug && resultado?.slug === slug ? resultado : null;
    const carregando = Boolean(slug) && !respostaAtual;
    const evento = respostaAtual?.evento ?? null;
    const erro = !slug ? "Evento não encontrado." : (respostaAtual?.erro ?? null);

    useEffect(() => {
        if (!slug) return;
        let cancelado = false;

        buscarEventoPorSlug(slug)
            .then((dados) => {
                if (!cancelado) {
                    setResultado({ slug, evento: dados, erro: null });
                }
            })
            .catch((err) => {
                if (!cancelado) {
                    setResultado({
                        slug,
                        evento: null,
                        erro:
                            err instanceof Error
                                ? err.message
                                : "Não foi possível carregar o evento.",
                    });
                }
            });

        return () => {
            cancelado = true;
        };
    }, [slug]);

    return (
        <div className="bg-branco-amarelado min-h-screen flex flex-col">
            <Header />

            <main className="max-w-[900px] w-full mx-auto px-[20px] py-[40px] flex-1">
                <Link
                    to="/eventos"
                    className="inline-flex items-center gap-[8px] text-marrom-escuro font-bold text-[14px] hover:text-marrom-claro mb-[24px]"
                >
                    <i className="fa-solid fa-arrow-left"></i>
                    Voltar para a Agenda
                </Link>

                {carregando ? (
                    <p className="text-marrom-escuro text-[18px] py-[40px] text-center">
                        Carregando evento...
                    </p>
                ) : erro || !evento ? (
                    <div className="bg-branco p-[36px] rounded-[14px] text-center shadow-sm">
                        <h1 className="text-marrom-escuro text-[24px] font-bold">
                            {erro ?? "Evento não encontrado."}
                        </h1>
                        <Link
                            to="/eventos"
                            className="inline-block mt-[18px] px-[20px] py-[10px] rounded-[8px] bg-marrom-escuro text-branco font-bold"
                        >
                            Ver todos os eventos
                        </Link>
                    </div>
                ) : (
                    <article className="bg-branco rounded-[16px] overflow-hidden shadow-[0_8px_28px_rgba(51,25,5,0.08)]">
                        {evento.imagemCapa && (
                            <img
                                src={evento.imagemCapa}
                                alt={evento.titulo}
                                className="w-full h-[300px] md:h-[380px] object-cover"
                            />
                        )}

                        <div className="p-[28px] md:p-[40px] flex flex-col gap-[22px]">
                            <header>
                                <span className="inline-block px-[12px] py-[4px] rounded-full bg-mostarda/35 text-marrom-escuro text-[12px] font-bold uppercase tracking-wider mb-[10px]">
                                    Evento Paroquial
                                </span>
                                <h1 className="text-marrom-escuro text-[30px] md:text-[38px] font-bold leading-tight">
                                    {evento.titulo}
                                </h1>
                            </header>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px] bg-branco-amarelado p-[18px] rounded-[12px] border border-marrom-claro/20">
                                <div className="flex items-start gap-[10px]">
                                    <i className="fa-regular fa-calendar-check text-mostarda text-[18px] mt-[3px]"></i>
                                    <div>
                                        <span className="block text-[12px] font-bold uppercase text-marrom-claro">
                                            Início
                                        </span>
                                        <p className="text-marrom-escuro text-[14px] font-medium">
                                            {formatarDataHora(evento.inicio)}
                                        </p>
                                    </div>
                                </div>

                                {evento.fim && (
                                    <div className="flex items-start gap-[10px]">
                                        <i className="fa-regular fa-clock text-mostarda text-[18px] mt-[3px]"></i>
                                        <div>
                                            <span className="block text-[12px] font-bold uppercase text-marrom-claro">
                                                Término
                                            </span>
                                            <p className="text-marrom-escuro text-[14px] font-medium">
                                                {formatarDataHora(evento.fim)}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {evento.local && (
                                    <div className="flex items-start gap-[10px] sm:col-span-2">
                                        <i className="fa-solid fa-location-dot text-mostarda text-[18px] mt-[3px]"></i>
                                        <div>
                                            <span className="block text-[12px] font-bold uppercase text-marrom-claro">
                                                Local
                                            </span>
                                            <p className="text-marrom-escuro text-[14px] font-medium">
                                                {evento.local}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="text-cinza-escuro text-[16px] leading-relaxed whitespace-pre-line">
                                {evento.descricao}
                            </div>

                            {evento.artigos.length > 0 && (
                                <section className="pt-[18px] border-t border-marrom-claro/25">
                                    <h2 className="text-marrom-escuro text-[22px] font-bold mb-[14px]">
                                        Notícias relacionadas
                                    </h2>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
                                        {evento.artigos.map((artigo) => (
                                            <Link
                                                key={artigo.id}
                                                to={`/artigos/${artigo.slug}`}
                                                className="p-[14px] rounded-[10px] bg-branco-amarelado/80 border border-marrom-claro/20 hover:border-mostarda transition-colors"
                                            >
                                                <h3 className="text-marrom-escuro font-bold text-[16px]">
                                                    {artigo.titulo}
                                                </h3>
                                                {artigo.resumo && (
                                                    <p className="text-cinza-escuro text-[13px] line-clamp-2 mt-[4px]">
                                                        {artigo.resumo}
                                                    </p>
                                                )}
                                            </Link>
                                        ))}
                                    </div>
                                </section>
                            )}
                        </div>
                    </article>
                )}
            </main>

            <Footer />
        </div>
    );
}
