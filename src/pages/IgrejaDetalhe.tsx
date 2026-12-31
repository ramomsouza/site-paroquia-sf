import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { buscarIgrejaPorSlug } from "../api/igrejas";
import { IGREJAS_REFERENCIA, type IgrejaCompleta } from "../types/igreja";

interface IgrejaDetalheProps {
    slugFixo?: string;
}

export default function IgrejaDetalhe({ slugFixo }: IgrejaDetalheProps) {
    const params = useParams<{ slug: string }>();
    const slug = slugFixo ?? params.slug ?? "";

    const referenciaLocal = useMemo(
        () => IGREJAS_REFERENCIA.find((item) => item.slug === slug) ?? null,
        [slug]
    );

    const [resultadoApi, setResultadoApi] = useState<{
        slug: string;
        igreja: IgrejaCompleta | null;
        naoEncontrada: boolean;
    } | null>(null);

    const respostaAtual = resultadoApi?.slug === slug ? resultadoApi : null;
    const igreja = respostaAtual?.igreja ?? referenciaLocal;
    const carregando = Boolean(slug) && !respostaAtual && !referenciaLocal;
    const naoEncontrada = Boolean(respostaAtual?.naoEncontrada) && !referenciaLocal;

    useEffect(() => {
        if (!slug) return;
        let cancelado = false;

        buscarIgrejaPorSlug(slug)
            .then((dados) => {
                if (cancelado) return;
                setResultadoApi({ slug, igreja: dados, naoEncontrada: false });
            })
            .catch(() => {
                if (cancelado) return;
                setResultadoApi({ slug, igreja: null, naoEncontrada: true });
            });

        return () => {
            cancelado = true;
        };
    }, [slug]);

    if (carregando && !igreja) {
        return (
            <>
                <Header />
                <main className="bg-branco-amarelado min-h-screen flex items-center justify-center px-[20px]">
                    <p className="text-marrom-escuro text-[18px]">
                        Carregando informações da comunidade...
                    </p>
                </main>
                <Footer />
            </>
        );
    }

    if (naoEncontrada || !igreja) {
        return (
            <>
                <Header />
                <main className="bg-branco-amarelado min-h-screen flex flex-col items-center justify-center px-[20px] text-center">
                    <h1 className="text-marrom-escuro text-[32px] font-bold mb-[12px]">
                        Comunidade não encontrada
                    </h1>
                    <p className="text-cinza-escuro mb-[24px]">
                        Verifique o endereço ou conheça todas as nossas comunidades na página inicial.
                    </p>
                    <Link
                        to="/"
                        className="px-[24px] py-[12px] rounded-[8px] bg-marrom-escuro text-branco font-bold hover:bg-marrom-claro"
                    >
                        Voltar para o início
                    </Link>
                </main>
                <Footer />
            </>
        );
    }

    const fotosGaleria =
        igreja.galeria && igreja.galeria.length > 0
            ? igreja.galeria
            : igreja.imagemCapa
              ? [igreja.imagemCapa]
              : referenciaLocal?.galeria && referenciaLocal.galeria.length > 0
                ? referenciaLocal.galeria
                : referenciaLocal?.imagemCapa
                  ? [referenciaLocal.imagemCapa]
                  : [];

    const mapaEmbedSeguro =
        igreja.mapaEmbedUrl &&
        igreja.mapaEmbedUrl.startsWith("https://www.google.com/maps/embed")
            ? igreja.mapaEmbedUrl
            : null;

    const horarioTexto = igreja.horarioMissa?.trim() || "";
    const temHorarioEspecifico =
        Boolean(horarioTexto) &&
        !horarioTexto.toLowerCase().includes("verificar na agenda");

    return (
        <>
            <Header />

            <main className="bg-branco-amarelado min-h-screen pb-[80px]">
                {/* 1. CABEÇALHO DA COMUNIDADE (Hero) */}
                <section className="bg-gradient-to-b from-marrom-escuro to-marrom-claro py-[80px] px-[20px] text-center shadow-md">
                    <h1 className="text-branco text-[36px] md:text-[48px] font-bold mb-[15px] [text-shadow:1px_1px_3px_rgba(0,0,0,0.3)]">
                        {igreja.nome}
                    </h1>
                    <p className="text-branco-amarelado text-[18px] md:text-[22px] max-w-[800px] mx-auto">
                        {igreja.descricao}
                    </p>
                </section>

                {/* 2. INFORMAÇÕES, HORÁRIOS E MAPA */}
                <section className="max-w-[900px] mx-auto px-[20px] mt-[60px]">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-[30px]">
                        {/* Card de Horários */}
                        <div className="bg-branco p-[30px] rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.05)] border-t-[4px] border-mostarda flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-[5px]">
                            <i className="fa-solid fa-clock text-[40px] text-mostarda mb-[15px]"></i>
                            <h2 className="text-marrom-escuro text-[24px] font-bold mb-[10px]">
                                Horário de Missa
                            </h2>
                            <p className="text-cinza-escuro text-[18px] mb-[15px]">
                                {temHorarioEspecifico
                                    ? "Horário habitual das celebrações nesta comunidade:"
                                    : "Consulte os dias e horários atualizados na programação semanal:"}
                            </p>
                            <p className="text-marrom-escuro text-[22px] font-bold bg-mostarda/20 py-[10px] px-[20px] rounded-[5px] w-full mb-[15px] border border-mostarda/30">
                                {horarioTexto || "Verificar na Agenda Semanal"}
                            </p>
                            <Link
                                to="/horarios"
                                className="text-marrom-claro hover:text-marrom-escuro font-bold text-[14px] underline"
                            >
                                Conferir quadro semanal completo →
                            </Link>
                        </div>

                        {/* Card de Localização */}
                        <div className="bg-branco p-[30px] rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.05)] border-t-[4px] border-mostarda flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-[5px]">
                            <i className="fa-solid fa-location-dot text-[40px] text-mostarda mb-[15px]"></i>
                            <h2 className="text-marrom-escuro text-[24px] font-bold mb-[10px]">
                                Onde Estamos
                            </h2>
                            <p className="text-cinza-escuro text-[18px] mb-[15px]">
                                Venha nos visitar e viver esse momento de graça conosco!
                            </p>
                            <p className="text-marrom-escuro font-bold text-[16px] bg-branco-amarelado py-[10px] px-[20px] rounded-[5px] w-full border border-marrom-claro/20 whitespace-pre-line">
                                {igreja.endereco || "São Fidélis, RJ, 28400-000"}
                            </p>
                            {igreja.distanciaSantuario && (
                                <p className="text-marrom-claro text-[15px] mt-[15px] font-bold">
                                    📍 {igreja.distanciaSantuario}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Mapa do Google embutido (apenas URL embed oficial validada) */}
                    {mapaEmbedSeguro && (
                        <div className="mt-[30px] w-full bg-branco rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.05)] border-t-[4px] border-marrom-claro overflow-hidden">
                            <iframe
                                src={mapaEmbedSeguro}
                                className="w-full h-[350px] md:h-[450px]"
                                style={{ border: 0 }}
                                allowFullScreen
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                title={`Mapa de localização de ${igreja.nome}`}
                            ></iframe>
                        </div>
                    )}

                    {/* História / Texto complementar opcional */}
                    {igreja.historia && (
                        <div className="mt-[30px] bg-branco p-[30px] md:p-[40px] rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.05)] border-t-[4px] border-mostarda">
                            <h2 className="text-marrom-escuro text-[26px] font-bold mb-[16px]">
                                Sobre a Comunidade
                            </h2>
                            <p className="text-cinza-escuro text-[18px] leading-relaxed whitespace-pre-line">
                                {igreja.historia}
                            </p>
                        </div>
                    )}
                </section>

                {/* 3. GALERIA DE FOTOS E ORAÇÃO FINAL */}
                {(fotosGaleria.length > 0 || igreja.oracaoFinal) && (
                    <section className="max-w-[1000px] mx-auto px-[20px] mt-[40px] mb-[40px]">
                        <div className="bg-branco p-[30px] md:p-[40px] rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.05)] border-t-[4px] border-marrom-claro text-center">
                            {fotosGaleria.length > 0 && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-[20px] mb-[36px]">
                                    {fotosGaleria.map((url, idx) => {
                                        const ocuparLarguraTotal =
                                            fotosGaleria.length === 1 ||
                                            (idx === 0 && fotosGaleria.length % 2 === 1);

                                        return (
                                            <img
                                                key={`${url}-${idx}`}
                                                src={url}
                                                alt={`${igreja.nome} - Foto ${idx + 1}`}
                                                className={`w-full h-[380px] md:h-[480px] object-cover rounded-[8px] shadow-sm transition-transform duration-300 hover:scale-[1.01] object-center ${
                                                    ocuparLarguraTotal
                                                        ? "md:col-span-2"
                                                        : ""
                                                }`}
                                            />
                                        );
                                    })}
                                </div>
                            )}

                            {igreja.oracaoFinal && (
                                <div
                                    className={
                                        fotosGaleria.length > 0
                                            ? "border-t border-marrom-claro/30 pt-[30px]"
                                            : ""
                                    }
                                >
                                    <h2 className="text-marrom-escuro text-[24px] md:text-[28px] font-bold italic font-serif leading-relaxed whitespace-pre-line">
                                        {igreja.oracaoFinal}
                                    </h2>
                                </div>
                            )}
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </>
    );
}
