import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { buscarArtigoPorSlug } from "../api/artigos";
import { formatarData } from "../utils/formatarData";
import { CLASSES_CONTEUDO_ARTIGO } from "../utils/estiloConteudoArtigo";
import { CATEGORIAS_PADRAO, type Artigo } from "../types/artigo";

const ROTULOS_POR_VALOR = Object.fromEntries(
    CATEGORIAS_PADRAO.map((c) => [c.valor, c.rotulo])
);

export default function ArticleDetail() {
    const { slug } = useParams<{ slug: string }>();
    const [resultado, setResultado] = useState<{
        slug: string;
        artigo: Artigo | null;
        erro: string | null;
    } | null>(null);

    const respostaAtual = slug && resultado?.slug === slug ? resultado : null;
    const carregando = Boolean(slug) && !respostaAtual;
    const artigo = respostaAtual?.artigo ?? null;
    const erro = respostaAtual?.erro ?? null;

    useEffect(() => {
        if (!slug) return;
        let cancelado = false;

        buscarArtigoPorSlug(slug)
            .then((dados) => {
                if (!cancelado) {
                    setResultado({ slug, artigo: dados, erro: null });
                }
            })
            .catch((err) => {
                if (!cancelado) {
                    setResultado({
                        slug,
                        artigo: null,
                        erro: err instanceof Error ? err.message : "Erro ao carregar artigo.",
                    });
                }
            });

        return () => {
            cancelado = true;
        };
    }, [slug]);

    return (
        <>
            <Header />

            <main className="bg-branco-amarelado min-h-screen pb-[80px]">
                <section className="max-w-[800px] mx-auto pt-[50px] px-[20px]">

                    <nav className="text-marrom-claro text-[14px] mb-[30px]">
                        <Link to="/" className="hover:text-mostarda">Início</Link>
                        {" / "}
                        <Link to="/artigos" className="hover:text-mostarda">Artigos</Link>
                        {artigo && (
                            <>
                                {" / "}
                                <span className="text-marrom-escuro">{artigo.titulo}</span>
                            </>
                        )}
                    </nav>

                    {carregando && (
                        <p className="text-center text-marrom-escuro py-[60px]">Carregando artigo...</p>
                    )}

                    {erro && !carregando && (
                        <div className="text-center py-[60px]">
                            <p className="text-marrom-escuro mb-[20px]">{erro}</p>
                            <Link to="/artigos" className="text-mostarda font-bold underline">
                                Voltar para artigos
                            </Link>
                        </div>
                    )}

                    {artigo && !carregando && (
                        <article className="bg-branco p-[30px] md:p-[50px] rounded-[10px] shadow-[0_4px_15px_rgba(0,0,0,0.05)] mb-[50px]">

                            <span className="text-marrom-claro text-[14px] font-bold uppercase tracking-widest mb-[15px] block">
                                {ROTULOS_POR_VALOR[artigo.categoria] ?? artigo.categoria} · Publicado em {formatarData(artigo.dataPublicacao)}
                            </span>

                            <h1 className="text-marrom-escuro text-[32px] md:text-[42px] font-bold mb-[25px] leading-tight">
                                {artigo.titulo}
                            </h1>

                            {artigo.imagemCapa && (
                                <img
                                    src={artigo.imagemCapa}
                                    alt={artigo.titulo}
                                    className="w-full max-h-[420px] object-cover rounded-[8px] mb-[35px]"
                                />
                            )}

                            {/*
                              O conteúdo vem em HTML (editor rico do admin).
                              IMPORTANTE: sanitizar esse HTML no backend antes de salvar
                              (lib "sanitize-html"), já que ele é injetado direto no DOM aqui.
                            */}
                            <div
                                className={CLASSES_CONTEUDO_ARTIGO}
                                dangerouslySetInnerHTML={{ __html: artigo.conteudo }}
                            />
                        </article>
                    )}
                </section>
            </main>

            <Footer />
        </>
    );
}