import { useEffect, useState, type FormEvent } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ArticleCard from "../components/ArticleCard";
import { listarArtigos, listarCategorias } from "../api/artigos";
import { formatarData } from "../utils/formatarData";
import {
    CATEGORIAS_PADRAO,
    type ArtigoResumo,
    type CategoriaArtigo,
    type CategoriaOption,
} from "../types/artigo";

export default function Article() {
    const [artigos, setArtigos] = useState<ArtigoResumo[]>([]);
    const [categorias, setCategorias] = useState<CategoriaOption[]>(CATEGORIAS_PADRAO);
    const [categoriaSelecionada, setCategoriaSelecionada] = useState<CategoriaArtigo | "">("");
    const [campoBusca, setCampoBusca] = useState("");
    const [buscaAtiva, setBuscaAtiva] = useState("");
    const [pagina, setPagina] = useState(1);
    const [total, setTotal] = useState(0);
    const [filtroCarregado, setFiltroCarregado] = useState<string>("");
    const [chaveCarregada, setChaveCarregada] = useState<string | null>(null);
    const [erroApi, setErroApi] = useState<{ chave: string; mensagem: string } | null>(null);
    const [erroValidacao, setErroValidacao] = useState<string | null>(null);

    const filtroAtual = `${categoriaSelecionada}|${buscaAtiva}`;
    const chaveAtual = `${pagina}|${filtroAtual}`;
    const carregando = chaveCarregada !== chaveAtual;
    const erro = erroValidacao ?? (erroApi?.chave === chaveAtual ? erroApi.mensagem : null);
    const artigosVisiveis = filtroCarregado === filtroAtual ? artigos : [];

    useEffect(() => {
        listarCategorias()
            .then(setCategorias)
            .catch(() => {
                // Mantém CATEGORIAS_PADRAO caso a API ainda esteja iniciando
            });
    }, []);

    useEffect(() => {
        let cancelado = false;

        listarArtigos({
            pagina,
            categoria: categoriaSelecionada || undefined,
            busca: buscaAtiva || undefined,
        })
            .then((data) => {
                if (cancelado) return;
                setArtigos((atuais) => (pagina === 1 ? data.artigos : [...atuais, ...data.artigos]));
                setTotal(data.total);
                setFiltroCarregado(filtroAtual);
                setErroApi(null);
                setChaveCarregada(chaveAtual);
            })
            .catch((err) => {
                if (cancelado) return;
                if (pagina === 1) {
                    setArtigos([]);
                    setTotal(0);
                    setFiltroCarregado(filtroAtual);
                }
                setErroApi({
                    chave: chaveAtual,
                    mensagem: err instanceof Error ? err.message : "Erro ao carregar artigos.",
                });
                setChaveCarregada(chaveAtual);
            });

        return () => {
            cancelado = true;
        };
    }, [pagina, categoriaSelecionada, buscaAtiva, chaveAtual, filtroAtual]);

    function handleSelecionarCategoria(cat: CategoriaArtigo | "") {
        setErroValidacao(null);
        setCategoriaSelecionada(cat);
        setPagina(1);
    }

    function handleBuscar(e: FormEvent) {
        e.preventDefault();
        const texto = campoBusca.trim();
        if (texto.length === 1) {
            setErroValidacao("Digite pelo menos 2 letras para buscar.");
            return;
        }
        setErroValidacao(null);
        setBuscaAtiva(texto);
        setPagina(1);
    }

    function limparFiltros() {
        setErroValidacao(null);
        setCategoriaSelecionada("");
        setCampoBusca("");
        setBuscaAtiva("");
        setPagina(1);
    }

    const temFiltroAtivo = Boolean(categoriaSelecionada || buscaAtiva);
    const temMaisParaCarregar = !erro && artigosVisiveis.length < total;

    return (
        <>
            <Header />

            <main className="bg-branco-amarelado min-h-screen pb-[80px]">

                {/* CABEÇALHO DA PÁGINA */}
                <section className="bg-gradient-to-b from-marrom-escuro to-marrom-claro text-branco text-center py-[80px] px-[20px]">
                    <div className="max-w-[800px] mx-auto">
                        <h1 className="text-[40px] md:text-[48px] font-bold mb-[15px] [text-shadow:1px_1px_3px_rgba(0,0,0,0.3)]">
                            Artigos e Reflexões
                        </h1>
                        <p className="text-[20px] text-branco/90">
                            Textos, formações e mensagens inspiradoras para fortalecer a sua fé e aproximar você de Deus.
                        </p>
                    </div>
                </section>

                {/* FILTROS E BUSCA */}
                <section className="max-w-[800px] mx-auto mt-[40px] px-[20px] flex flex-col gap-[20px]">
                    <form onSubmit={handleBuscar} className="flex flex-col sm:flex-row gap-[10px]">
                        <input
                            type="search"
                            value={campoBusca}
                            onChange={(e) => setCampoBusca(e.target.value)}
                            placeholder="Buscar por título ou resumo..."
                            className="flex-1 px-[16px] py-[12px] rounded-[8px] border border-marrom-claro/30 bg-branco text-cinza-escuro focus:outline-none focus:border-mostarda"
                        />
                        <button
                            type="submit"
                            className="px-[24px] py-[12px] rounded-[8px] bg-marrom-escuro text-branco font-bold transition-colors duration-300 hover:bg-marrom-claro cursor-pointer"
                        >
                            Buscar
                        </button>
                        {temFiltroAtivo && (
                            <button
                                type="button"
                                onClick={limparFiltros}
                                className="px-[18px] py-[12px] rounded-[8px] border border-marrom-escuro/30 text-marrom-escuro font-bold transition-colors duration-300 hover:bg-marrom-escuro/10 cursor-pointer"
                            >
                                Limpar
                            </button>
                        )}
                    </form>

                    <div className="flex flex-wrap gap-[10px]">
                        <button
                            type="button"
                            onClick={() => handleSelecionarCategoria("")}
                            className={`px-[16px] py-[8px] rounded-full text-[14px] font-bold transition-colors cursor-pointer ${
                                categoriaSelecionada === ""
                                    ? "bg-marrom-escuro text-branco"
                                    : "bg-branco text-marrom-escuro border border-marrom-claro/30 hover:bg-mostarda/30"
                            }`}
                        >
                            Todas
                        </button>

                        {categorias.map((cat) => (
                            <button
                                key={cat.valor}
                                type="button"
                                onClick={() => handleSelecionarCategoria(cat.valor)}
                                className={`px-[16px] py-[8px] rounded-full text-[14px] font-bold transition-colors cursor-pointer ${
                                    categoriaSelecionada === cat.valor
                                        ? "bg-marrom-escuro text-branco"
                                        : "bg-branco text-marrom-escuro border border-marrom-claro/30 hover:bg-mostarda/30"
                                }`}
                            >
                                {cat.rotulo}
                            </button>
                        ))}
                    </div>
                </section>

                {/* LISTA DE ARTIGOS */}
                <section className="max-w-[800px] mx-auto mt-[35px] px-[20px] flex flex-col gap-[30px]">

                    {erro && (
                        <p className="text-center text-red-700 font-medium">{erro}</p>
                    )}

                    {!erro && carregando && artigosVisiveis.length === 0 && (
                        <p className="text-center text-marrom-escuro">Carregando artigos...</p>
                    )}

                    {!erro && !carregando && artigosVisiveis.length === 0 && (
                        <p className="text-center text-marrom-escuro">
                            {temFiltroAtivo
                                ? "Nenhum artigo encontrado com esses filtros."
                                : "Nenhum artigo publicado ainda."}
                        </p>
                    )}

                    {artigosVisiveis.map((artigo) => (
                        <ArticleCard
                            key={artigo.id}
                            titulo={artigo.titulo}
                            descricao={artigo.resumo ?? ""}
                            data={formatarData(artigo.dataPublicacao)}
                            linkUrl={`/artigos/${artigo.slug}`}
                            imagem={artigo.imagemCapa}
                            categoria={artigo.categoria}
                            destaque={artigo.destaque}
                        />
                    ))}

                    {temMaisParaCarregar && !carregando && (
                        <button
                            onClick={() => setPagina((p) => p + 1)}
                            className="self-center mt-[10px] px-[35px] py-[14px] rounded-[8px] bg-marrom-escuro text-branco font-bold transition-colors duration-300 hover:bg-marrom-claro cursor-pointer"
                        >
                            Carregar mais artigos
                        </button>
                    )}

                    {carregando && artigosVisiveis.length > 0 && (
                        <p className="text-center text-marrom-claro">Carregando mais...</p>
                    )}
                </section>
            </main>

            <Footer />
        </>
    );
}
