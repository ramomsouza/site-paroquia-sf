import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import imgPlaceholder from "../assets/outras/temp.png";

import Footer from "../components/Footer";
import Header from "../components/Header";
import ChurchCard from "../components/ChurchCards";
import HorariosSemanaCarousel from "../components/HorariosSemanaCarousel";

import { listarPadres } from "../api/padres";
import { listarIgrejas } from "../api/igrejas";
import { PADRES_REFERENCIA, type PadrePublico } from "../types/padre";
import {
    IGREJAS_REFERENCIA,
    obterUrlPaginaIgreja,
    type IgrejaResumoCard,
} from "../types/igreja";

function resolverCapaIgreja(ig: IgrejaResumoCard): string {
    if (ig.imagemCapa) return ig.imagemCapa;
    const ref = IGREJAS_REFERENCIA.find((item) => item.slug === ig.slug);
    return ref?.imagemCapa || imgPlaceholder;
}

function resolverFotoParoco(padre: PadrePublico): string {
    if (padre.foto) return padre.foto;
    const ref = PADRES_REFERENCIA.find(
        (p) => p.nome.toLowerCase() === padre.nome.toLowerCase()
    );
    return ref?.foto || imgPlaceholder;
}

export default function Home() {
    const [parocoAtual, setParocoAtual] = useState<PadrePublico>(
        PADRES_REFERENCIA[0]!
    );
    const [igrejas, setIgrejas] = useState<IgrejaResumoCard[]>(IGREJAS_REFERENCIA);

    useEffect(() => {
        let cancelado = false;

        listarPadres()
            .then((lista) => {
                if (cancelado || lista.length === 0) return;
                const atual = lista.find((p) => p.parocoAtual) ?? lista[0]!;
                setParocoAtual(atual);
            })
            .catch(() => {
                // Mantém dados padrão do pároco atual
            });

        listarIgrejas()
            .then((lista) => {
                if (cancelado || lista.length === 0) return;
                setIgrejas(lista);
            })
            .catch(() => {
                // Mantém as 12 igrejas de referência
            });

        return () => {
            cancelado = true;
        };
    }, []);

    const scrollToComunidades = () => {
        const element = document.getElementById("comunidades");
        if (element) {
            element.scrollIntoView({ behavior: "smooth" });
        }
    };

    const scrollToDizimo = () => {
        const element = document.getElementById("dizimo");
        if (element) {
            element.scrollIntoView({ behavior: "smooth" });
        }
    };

    return (
        <>
            <Header />

            <main className="bg-branco-amarelado min-h-screen">
                {/* SEÇÃO HERO */}
                <section className="bg-gradient-to-b from-marrom-escuro to-marrom-claro text-branco text-center py-[100px] px-[20px]">
                    <div className="max-w-[1200px] mx-auto">
                        <h1 className="text-[40px] md:text-[56px] mb-[20px] text-branco [text-shadow:1px_1px_3px_rgba(0,0,0,0.3)] leading-tight">
                            Paróquia Santuário de São Fidélis de Sigmaringa
                        </h1>
                        <p className="text-[20px] mb-[40px]">
                            Um marco de fé, história e devoção às margens do Rio Paraíba do Sul.
                        </p>
                        <div className="flex flex-wrap justify-center gap-4">
                            <button
                                onClick={scrollToComunidades}
                                className="bg-mostarda text-marrom-escuro py-[12px] px-[30px] text-[18px] font-bold rounded-[5px] inline-block transition-colors duration-300 hover:bg-marrom-claro hover:text-branco cursor-pointer"
                            >
                                Conheça Nossas Comunidades
                            </button>
                            <button
                                onClick={scrollToDizimo}
                                className="bg-mostarda text-marrom-escuro py-[12px] px-[30px] text-[18px] font-bold rounded-[5px] inline-block transition-colors duration-300 hover:bg-marrom-claro hover:text-branco cursor-pointer"
                            >
                                Faça Sua Devolução
                            </button>
                            <Link
                                to="/intencoes"
                                className="bg-mostarda text-marrom-escuro py-[12px] px-[30px] text-[18px] font-bold rounded-[5px] inline-block transition-colors duration-300 hover:bg-marrom-claro hover:text-branco"
                            >
                                Intenções de Missa
                            </Link>
                        </div>
                    </div>
                </section>

                {/* SEÇÃO HORÁRIOS DA SEMANA (CARROSSEL HORIZONTAL) */}
                <HorariosSemanaCarousel />

                {/* SEÇÃO NOSSA HISTÓRIA E DEVOÇÃO */}
                <section className="bg-branco py-[60px] px-[20px] text-center max-w-[900px] my-[40px] mx-auto rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.05)]">
                    <div className="flex flex-col items-center">
                        <h2 className="text-marrom-escuro text-[32px] mb-[20px]">
                            Nossa História e Devoção
                        </h2>
                        <p className="text-cinza-escuro text-[18px] mb-[15px]">
                            A Igreja Matriz de São Fidélis de Sigmaringa teve sua construção iniciada em 1799 e foi concluída em 1809 pelos frades capuchinhos. Com linhas arquitetônicas de reflexo italiano e gosto toscano em sua construção em cruz, o monumental templo chama a atenção pela grandiosidade de sua cúpula e carrega mais de dois séculos de fé em nossa cidade.
                        </p>
                        <div className="w-full max-w-[700px] mt-[30px] rounded-[10px] overflow-hidden shadow-md">
                            <iframe
                                className="w-full aspect-video border-0"
                                src="https://www.youtube-nocookie.com/embed/LrU9ixrYcHw?si=GetzsE__RAL8xNg3"
                                title="Vídeo institucional do Santuário Diocesano de São Fidélis"
                                loading="lazy"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                referrerPolicy="strict-origin-when-cross-origin"
                                allowFullScreen
                            ></iframe>
                        </div>
                    </div>
                </section>

                {/* SEÇÃO NOSSO PÁROCO (DINÂMICA) */}
                <section className="py-[60px] px-[20px] max-w-[900px] mx-auto">
                    <div className="bg-branco rounded-[10px] shadow-[0_4px_15px_rgba(0,0,0,0.1)] overflow-hidden flex flex-col md:flex-row items-center border-l-[6px] border-mostarda">
                        <div className="w-full md:w-[350px] h-[400px] flex-shrink-0">
                            <img
                                src={resolverFotoParoco(parocoAtual)}
                                alt={parocoAtual.nome}
                                className="pl-[10px] py-[10px] pr-[10px] md:pr-0 w-full h-full object-cover rounded-[22px]"
                            />
                        </div>

                        <div className="p-[30px] md:p-[40px] text-center md:text-left">
                            <span className="text-marrom-claro font-bold text-[14px] uppercase tracking-wider mb-2 block">
                                Liderança Espiritual
                            </span>
                            <h2 className="text-marrom-escuro text-[32px] font-bold mb-[15px]">
                                {parocoAtual.nome}
                            </h2>
                            <div className="w-[60px] h-[3px] bg-mostarda mb-[20px] mx-auto md:mx-0"></div>
                            <p className="text-cinza-escuro text-[18px] leading-relaxed mb-[20px]">
                                {parocoAtual.descricao}
                            </p>
                            {parocoAtual.citacao && (
                                <p className="text-marrom-escuro font-bold italic">
                                    {parocoAtual.citacao}
                                </p>
                            )}

                            <div className="mt-[26px] pt-[18px] border-t border-marrom-claro/20 flex flex-col sm:flex-row sm:items-center justify-between gap-[10px]">
                                {parocoAtual.informacaoExtra && (
                                    <p className="text-cinza-escuro text-[15px]">
                                        {parocoAtual.informacaoExtra}
                                    </p>
                                )}
                                <Link
                                    to="/padres"
                                    className="text-marrom-escuro hover:text-mostarda font-bold text-[14px] whitespace-nowrap underline"
                                >
                                    Ver todos os párocos →
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* SEÇÃO COMUNIDADES (DINÂMICA) */}
                <section
                    id="comunidades"
                    className="py-[60px] px-[20px] max-w-[1200px] mx-auto text-center"
                >
                    <h2 className="text-marrom-escuro text-[32px] mb-[40px]">
                        Nossas Igrejas
                    </h2>
                    <div className="flex justify-center gap-[30px] flex-wrap">
                        {igrejas.map((ig) => (
                            <ChurchCard
                                key={ig.id}
                                imageUrl={resolverCapaIgreja(ig)}
                                imageText={`Foto de ${ig.nome}`}
                                title={ig.nome}
                                description={ig.resumoCard}
                                linkUrl={obterUrlPaginaIgreja(ig.slug)}
                            />
                        ))}
                    </div>
                </section>

                {/* SEÇÃO DÍZIMO */}
                <section id="dizimo" className="py-[60px] px-[20px] text-center">
                    <div className="max-w-[800px] mx-auto bg-branco p-[40px] rounded-[10px] shadow-[0_5px_15px_rgba(0,0,0,0.5)]">
                        <h2 className="text-marrom-claro text-[32px] mb-[20px]">
                            Devolução do Dízimo
                        </h2>
                        <p className="text-cinza-escuro text-[18px]">
                            Sua contribuição ajuda a manter nossa igreja e nossos projetos sociais vivos. Seja um dizimista fiel!
                        </p>
                        <div className="mt-[30px] bg-branco-amarelado p-[20px] rounded-[5px] border-l-[5px] border-mostarda">
                            <p className="text-[18px] text-cinza-escuro mb-[10px]">
                                <strong className="text-marrom-escuro">PIX (CNPJ):</strong>{" "}
                                30.408.116/0024-11
                            </p>
                            <p className="text-[18px] text-cinza-escuro">
                                <strong className="text-marrom-escuro">Banco:</strong>{" "}
                                Banco do Brasil{" "}
                                <span className="text-marrom-claro mx-[5px]">|</span>
                                <strong className="text-marrom-escuro"> Ag:</strong> 0454{" "}
                                <span className="text-marrom-claro mx-[5px]">|</span>
                                <strong className="text-marrom-escuro"> Cc:</strong>{" "}
                                32573-0
                            </p>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </>
    );
}
