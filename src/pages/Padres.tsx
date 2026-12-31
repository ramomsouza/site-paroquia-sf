import { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { listarPadres } from "../api/padres";
import { PADRES_REFERENCIA, type PadrePublico } from "../types/padre";
import imgPlaceholder from "../assets/outras/temp.png";

function resolverFotoPadre(padre: PadrePublico): string {
    if (padre.foto) return padre.foto;
    const ref = PADRES_REFERENCIA.find(
        (p) => p.nome.toLowerCase() === padre.nome.toLowerCase()
    );
    return ref?.foto || imgPlaceholder;
}

export default function Padres() {
    const [padres, setPadres] = useState<PadrePublico[] | null>(null);

    useEffect(() => {
        let cancelado = false;

        listarPadres()
            .then((lista) => {
                if (cancelado) return;
                setPadres(lista.length > 0 ? lista : PADRES_REFERENCIA);
            })
            .catch(() => {
                if (!cancelado) setPadres(PADRES_REFERENCIA);
            });

        return () => {
            cancelado = true;
        };
    }, []);

    return (
        <>
            <Header />

            <main className="bg-branco-amarelado min-h-screen pb-[80px]">
                {/* CABEÇALHO DA PÁGINA (Hero) */}
                <section className="bg-gradient-to-b from-marrom-escuro to-marrom-claro py-[80px] px-[20px] text-center shadow-md">
                    <h1 className="text-branco text-[36px] md:text-[48px] font-bold mb-[15px] [text-shadow:1px_1px_3px_rgba(0,0,0,0.3)]">
                        Nossos Párocos
                    </h1>
                    <p className="text-branco-amarelado text-[18px] md:text-[22px] max-w-[800px] mx-auto">
                        Conheça os sacerdotes que dedicaram suas vidas para guiar, pastorear e fortalecer a fé da nossa comunidade ao longo da história do Santuário.
                    </p>
                </section>

                {/* LISTA DE CARDS DOS PADRES */}
                <section className="py-[60px] px-[20px] max-w-[1000px] mx-auto flex flex-col gap-[45px]">
                    {!padres ? (
                        <p className="text-center text-marrom-escuro">
                            Carregando sacerdotes...
                        </p>
                    ) : (
                        padres.map((padre) => (
                            <article
                                key={padre.id}
                                className={`bg-branco rounded-[12px] shadow-[0_4px_15px_rgba(0,0,0,0.1)] overflow-hidden flex flex-col md:flex-row items-center border-l-[6px] transition-transform duration-300 hover:-translate-y-1 ${
                                    padre.parocoAtual
                                        ? "border-mostarda ring-2 ring-mostarda/40"
                                        : "border-marrom-claro"
                                }`}
                            >
                                {/* Foto do Padre */}
                                <div className="w-full md:w-[340px] h-[380px] md:h-[400px] flex-shrink-0 p-[12px] md:pr-0">
                                    <img
                                        src={resolverFotoPadre(padre)}
                                        alt={padre.nome}
                                        className="w-full h-full object-cover rounded-[14px] md:rounded-[20px]"
                                    />
                                </div>

                                {/* Texto sobre o Padre */}
                                <div className="p-[28px] md:p-[40px] text-center md:text-left w-full">
                                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-[8px] mb-[8px]">
                                        <span className="text-marrom-claro font-bold text-[14px] uppercase tracking-wider">
                                            {padre.periodo}
                                        </span>
                                        {padre.parocoAtual && (
                                            <span className="px-[10px] py-[2px] rounded-full bg-mostarda text-marrom-escuro text-[11px] font-bold uppercase tracking-wide">
                                                Liderança Atual
                                            </span>
                                        )}
                                    </div>

                                    <h2 className="text-marrom-escuro text-[30px] md:text-[34px] font-bold mb-[15px]">
                                        {padre.nome}
                                    </h2>

                                    <div className="w-[60px] h-[3px] bg-mostarda mb-[20px] mx-auto md:mx-0"></div>

                                    <p className="text-cinza-escuro text-[18px] leading-relaxed mb-[20px] whitespace-pre-line">
                                        {padre.descricao}
                                    </p>

                                    {padre.citacao && (
                                        <p className="text-marrom-escuro font-bold italic">
                                            {padre.citacao}
                                        </p>
                                    )}

                                    {padre.informacaoExtra && (
                                        <div className="mt-[26px] pt-[18px] border-t border-marrom-claro/20">
                                            <p className="text-cinza-escuro text-[16px]">
                                                {padre.informacaoExtra}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </article>
                        ))
                    )}
                </section>
            </main>

            <Footer />
        </>
    );
}
