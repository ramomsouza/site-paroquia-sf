import { Link } from "react-router-dom";
import Footer from "../../components/Footer";
import Header from "../../components/Header";

import imgAntiga from "../../assets/matriz/matriz1.png";
import imgFlorenca from "../../assets/matriz/florenca.png";
import imgMatriz from "../../assets/matriz/foto-matriz.jpg";
import imgRoma from "../../assets/matriz/roma.jpg";
import imgSaoFidelis from "../../assets/sao-fidelis/sao_fidelis_rosto.png";
import imgMatriz2 from "../../assets/matriz/foto-matriz-2.jpg";

const MARCOS_HISTORICOS = [
    {
        ano: "1782",
        titulo: "Primeira Festa",
        descricao:
            "Em 24 de abril, celebrou-se pela primeira vez a festa em honra a São Fidélis.",
    },
    {
        ano: "1799–1809",
        titulo: "Templo Monumental",
        descricao:
            "Construção da Igreja Matriz pelos frades capuchinhos e indígenas; aberta ao culto em 23 de abril de 1809.",
    },
    {
        ano: "1845–1852",
        titulo: "Elevação a Matriz",
        descricao:
            "Restauração após o relatório de Niemeyer Bellegarde e elevação à categoria de Matriz.",
    },
    {
        ano: "1962",
        titulo: "Grande Reforma",
        descricao:
            "Recuperação das abóbadas e instalação de vitrais e azulejos sob orientação do Dr. Ruy Seixas.",
    },
    {
        ano: "2002",
        titulo: "Tombamento",
        descricao:
            "Reconhecida e tombada como patrimônio cultural pelo Inepac.",
    },
    {
        ano: "2022",
        titulo: "Santuário Diocesano",
        descricao:
            "Em 24 de abril, foi oficialmente elevada à categoria de Santuário Diocesano.",
    },
];

export default function Matriz() {
    return (
        <>
            <Header />

            <main className="bg-branco-amarelado min-h-screen pb-[80px]">
                {/* 1. HERO */}
                <section className="bg-gradient-to-b from-marrom-escuro to-marrom-claro py-[80px] px-[20px] text-center shadow-md">
                    <span className="inline-block px-[14px] py-[4px] rounded-full bg-mostarda/25 text-branco-amarelado text-[12px] font-bold uppercase tracking-widest mb-[14px]">
                        Igreja Matriz • Desde 1809
                    </span>
                    <h1 className="text-branco text-[34px] md:text-[48px] font-bold mb-[16px] leading-tight [text-shadow:1px_1px_3px_rgba(0,0,0,0.3)] max-w-[900px] mx-auto">
                        Santuário Diocesano de São Fidélis de Sigmaringa
                    </h1>
                    <p className="text-branco-amarelado text-[17px] md:text-[21px] max-w-[780px] mx-auto leading-relaxed">
                        Marco zero da fundação do município e coração espiritual da paróquia há mais de dois séculos.
                    </p>
                </section>

                {/* 2. LINHA DO TEMPO */}
                <section className="max-w-[960px] mx-auto px-[20px] mt-[50px]">
                    <div className="bg-branco p-[28px] md:p-[36px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-marrom-claro">
                        <h2 className="text-marrom-escuro text-[26px] md:text-[30px] font-bold text-center mb-[26px]">
                            Marcos da Nossa História
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[16px]">
                            {MARCOS_HISTORICOS.map((marco) => (
                                <div
                                    key={marco.ano}
                                    className="p-[18px] rounded-[10px] bg-branco-amarelado/80 border border-marrom-claro/20 flex flex-col gap-[6px]"
                                >
                                    <span className="inline-block self-start px-[10px] py-[2px] rounded-full bg-marrom-escuro text-branco text-[12px] font-bold">
                                        {marco.ano}
                                    </span>
                                    <h3 className="text-marrom-escuro font-bold text-[17px]">
                                        {marco.titulo}
                                    </h3>
                                    <p className="text-cinza-escuro text-[14px] leading-relaxed">
                                        {marco.descricao}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 4. HISTÓRIA — ORIGENS */}
                <section className="max-w-[960px] mx-auto px-[20px] mt-[36px] flex flex-col gap-[30px]">
                    <article className="bg-branco p-[28px] md:p-[42px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-mostarda text-justify">
                        <p className="text-cinza-escuro text-[17px] md:text-[18px] mb-[24px] leading-relaxed">
                            O Santuário Diocesano de São Fidélis de Sigmaringa não é apenas um templo religioso, mas o marco zero da fundação e do desenvolvimento de todo o município. Com mais de dois séculos de existência, a imponente edificação guarda em suas paredes de saibro a memória da união entre monges capuchinhos, povos indígenas e os primeiros colonizadores da região norte fluminense.
                        </p>

                        <h2 className="text-marrom-escuro text-[24px] md:text-[28px] font-bold mb-[16px]">
                            As Origens: A Chegada dos Capuchinhos e os Índios Coroados
                        </h2>

                        <div className="space-y-[16px] text-cinza-escuro text-[17px] md:text-[18px] leading-relaxed">
                            <p>
                                A história da formação de São Fidélis confunde-se diretamente com a história de sua Igreja Matriz. Tudo teve início quando os frades capuchinhos italianos Frei Ângelo Maria de Lucca e Frei Vitório de Cambiasca chegaram a um local então denominado Gamboa, onde tiveram o seu primeiro contato histórico com os índios Coroados.
                            </p>
                            <p>
                                Após esse encontro pacífico, os capuchinhos solicitaram que os próprios indígenas escolhessem o local ideal para erguer o novo povoado. Os índios indicaram uma área um pouco abaixo da Gamboa, guiando os frades até o terreno onde, hoje, encontra-se o Colégio de São Fidélis.
                            </p>
                            <p>
                                Em menos de dois meses de trabalho conjunto, os frades e os índios Coroados construíram a primeira capela da região, feita de &ldquo;pau fino e fraco&rdquo; e coberta de palha. Com o mesmo material rústico, foram erguidas malocas para abrigar tanto os indígenas quanto os religiosos. Foi também nessa época, sob a orientação dos frades, que surgiram as primeiras lavouras cultivadas pelos Coroados, marcando o início do desenvolvimento agrícola local.
                            </p>
                            <p>
                                A forte relação de amizade construída pelos frades com os índios Puris e Coroados foi o pilar para a instalação da nova Aldeia. Já no ano seguinte à sua fundação, o povoado deixou de ser chamado de Gamboa para adotar definitivamente o nome de São Fidélis. Foi em 24 de abril de 1782 que se celebrou, pela primeira vez, a festa em honra ao padroeiro, criando uma tradição que perdura há mais de dois séculos.
                            </p>
                        </div>

                        <figure className="mt-[32px]">
                            <img
                                src={imgAntiga}
                                alt="Comemoração do centenário da Igreja Matriz em 1909"
                                className="w-full rounded-[10px] shadow-[0_4px_12px_rgba(0,0,0,0.1)] object-cover"
                            />
                            <figcaption className="text-center text-cinza-escuro/80 text-[14px] mt-[10px] italic">
                                Registro histórico da comemoração do centenário da Igreja Matriz em 1909.
                            </figcaption>
                        </figure>
                    </article>

                    {/* 5. CONSTRUÇÃO E ARQUITETURA (consolidado) */}
                    <article className="bg-branco p-[28px] md:p-[42px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-marrom-claro text-justify">
                        <h2 className="text-marrom-escuro text-[24px] md:text-[28px] font-bold mb-[16px]">
                            Construção e Esplendor Arquitetônico (1799 – 1809)
                        </h2>

                        <div className="space-y-[16px] text-cinza-escuro text-[17px] md:text-[18px] leading-relaxed">
                            <p>
                                À medida que o povoado crescia, iniciou-se o grandioso projeto de levantar um templo definitivo em honra ao Promártir da Ordem dos Frades Menores Capuchinhos. A obra teve início em 1799, orientada pelos monges construtores Frei Vitório de Cambiasca, Frei Ângelo Maria de Lucca e Frei Thomaz Civitta de Castella, levando cerca de dez anos para ser concluída com a força de trabalho dos indígenas e o apoio de fazendeiros da região. Quando foi aberta ao culto, em 23 de abril de 1809, a igreja contrastava com o entorno simples de cerca de 40 choupanas.
                            </p>
                            <p>
                                Erguer tal monumento no interior no início do século XIX foi um desafio logístico imenso: a obra era interrompida durante os períodos de moagem da cana-de-açúcar e sustentada por taxas cobradas sobre terras da aldeia de Santo Antônio de Guarulhos, em Campos dos Goytacazes, além da cooperação de famílias e fazendeiros vizinhos que enviavam trabalhadores, bois, mestres de obra, oleiros, serralheiros e recursos financeiros.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px] my-[28px]">
                            <div className="p-[18px] rounded-[10px] bg-branco-amarelado/80 border border-marrom-claro/20">
                                <h3 className="text-marrom-escuro font-bold text-[17px] mb-[6px]">
                                    Planta e Cúpula
                                </h3>
                                <p className="text-cinza-escuro text-[15px] leading-relaxed">
                                    Idealizada em formato de cruz e gosto toscano, foi inspirada na Basílica de São Pedro, no Vaticano, destacando-se pela imponente cúpula central pintada pelos capuchinhos.
                                </p>
                            </div>
                            <div className="p-[18px] rounded-[10px] bg-branco-amarelado/80 border border-marrom-claro/20">
                                <h3 className="text-marrom-escuro font-bold text-[17px] mb-[6px]">
                                    Campanário e Fachada
                                </h3>
                                <p className="text-cinza-escuro text-[15px] leading-relaxed">
                                    O campanário separado remete à Catedral de <em>Santa Maria del Fiore</em>, em Florença; já a fachada reflete as linhas da <em>Igreja de Jesus</em> (Il Gesù), em Roma.
                                </p>
                            </div>
                            <div className="p-[18px] rounded-[10px] bg-branco-amarelado/80 border border-marrom-claro/20">
                                <h3 className="text-marrom-escuro font-bold text-[17px] mb-[6px]">
                                    Decoração Barroca
                                </h3>
                                <p className="text-cinza-escuro text-[15px] leading-relaxed">
                                    O interior segue o barroco italianizado da época de D. João V, com colunas salomônicas, baldaquinos, esculturas leves e forros com pinturas em perspectiva ilusionista.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px] mt-[24px]">
                            <figure className="flex flex-col items-center">
                                <img
                                    src={imgFlorenca}
                                    alt="Catedral de Florença"
                                    className="w-full h-[250px] object-cover rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.1)]"
                                />
                                <figcaption className="text-center text-cinza-escuro/80 text-[14px] mt-[10px] italic">
                                    Catedral de Florença (Campanário)
                                </figcaption>
                            </figure>
                            <figure className="flex flex-col items-center">
                                <img
                                    src={imgMatriz}
                                    alt="Matriz de São Fidélis"
                                    className="w-full h-[250px] object-cover rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.1)]"
                                />
                                <figcaption className="text-center text-cinza-escuro/80 text-[14px] mt-[10px] italic">
                                    Santuário de São Fidélis (Centro)
                                </figcaption>
                            </figure>
                            <figure className="flex flex-col items-center">
                                <img
                                    src={imgRoma}
                                    alt="Igreja de Jesus em Roma"
                                    className="w-full h-[250px] object-cover rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.1)]"
                                />
                                <figcaption className="text-center text-cinza-escuro/80 text-[14px] mt-[10px] italic">
                                    Igreja de Jesus, Roma (Fachada)
                                </figcaption>
                            </figure>
                        </div>
                    </article>

                    {/* 6. RESTAURAÇÕES */}
                    <article className="bg-branco p-[28px] md:p-[42px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-mostarda text-justify">
                        <h2 className="text-marrom-escuro text-[24px] md:text-[28px] font-bold mb-[16px]">
                            O Teste do Tempo: Ruínas e Restaurações
                        </h2>
                        <div className="space-y-[16px] text-cinza-escuro text-[17px] md:text-[18px] leading-relaxed">
                            <p>
                                As técnicas de construção da época baseavam-se nos materiais disponíveis na região. Os padres utilizaram pequenas quantidades de cal e areia misturadas ao &ldquo;saibro&rdquo; — uma espécie de argila local — para fabricar a pia batismal, o altar e os robustos tijolos utilizados na execução da obra.
                            </p>
                            <p>
                                Contudo, com o passar das décadas, a estrutura sofreu desgastes. Em 1837, o Major Henrique Luiz de Niemeyer Bellegarde, engenheiro do Império em missão pela província, visitou São Fidélis e ficou encantado com a grandiosidade de um templo localizado em um lugar tão simples. Em seu relatório, Bellegarde pediu urgência e atenção do Governo Provincial, pois a &ldquo;interessante Igreja&rdquo; se encontrava em estado de abandono e em ruínas.
                            </p>
                            <p>
                                As obras de restauração decorrentes desse apelo só foram iniciadas por volta de 1845, época em que a igreja foi elevada à categoria de Matriz, sendo concluídas em 1852. Como as obras não foram radicais, a edificação logo voltou a apresentar rachaduras.
                            </p>
                            <p>
                                Foi apenas a partir de 1962 que a maior reforma estrutural já registrada foi executada, sob a orientação do Dr. Ruy Seixas. Essa intervenção garantiu a recuperação das abóbadas e incluiu a colocação de vitrais e painéis de azulejo no altar principal, em substituição à pintura de fundo. Embora tenha descaracterizado parcialmente a fachada original, foi fundamental para manter a área interna quase intacta, permitindo que a Igreja resistisse como um autêntico marco da arquitetura brasileira.
                            </p>
                        </div>
                    </article>

                    {/* 7. O PADROEIRO */}
                    <article className="bg-branco p-[28px] md:p-[42px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-marrom-claro text-justify">
                        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-[28px] items-center">
                            <div className="flex justify-center">
                                <img
                                    src={imgSaoFidelis}
                                    alt="Pintura de São Fidélis de Sigmaringa"
                                    className="w-full max-w-[260px] rounded-[12px] shadow-[0_6px_16px_rgba(0,0,0,0.12)] object-cover border-2 border-mostarda/50"
                                />
                            </div>
                            <div>
                                <h2 className="text-marrom-escuro text-[24px] md:text-[28px] font-bold mb-[14px]">
                                    O Padroeiro: São Fidélis de Sigmaringa
                                </h2>
                                <div className="space-y-[14px] text-cinza-escuro text-[17px] leading-relaxed">
                                    <p>
                                        A igreja é dedicada a São Fidélis, nascido em 1577, em Sigmaringa, na Alemanha. Após formar-se em Direito pela Universidade de Friburgo, na Suíça, exerceu o ofício em Colmar, na Alsácia, onde ficou conhecido como o &ldquo;advogado dos pobres&rdquo;, por atender gratuitamente àqueles que não podiam pagar por defesa.
                                    </p>
                                    <p>
                                        Aos 34 anos, deixou a vida secular para ingressar no convento dos Capuchinhos, tornando-se frade em 1612. Enviado pelo Papa Gregório XV à Suíça, foi assassinado em 24 de abril de 1622. Relatos históricos afirmam que, mesmo ferido, o mártir ajoelhou-se e perdoou seus assassinos antes de morrer. Foi beatificado em 1729 e canonizado pelo Papa Bento XIV, em 26 de junho de 1746.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </article>

                    {/* 8. DE MATRIZ A SANTUÁRIO + FOTO + MAPA */}
                    <article className="bg-branco p-[28px] md:p-[42px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-mostarda text-justify">
                        <h2 className="text-marrom-escuro text-[24px] md:text-[28px] font-bold mb-[14px]">
                            De Matriz a Santuário Diocesano
                        </h2>
                        <div className="space-y-[16px] text-cinza-escuro text-[17px] md:text-[18px] leading-relaxed">
                            <p>
                                Todo esse rico percurso histórico consolidou o templo como o coração cultural e espiritual do município. Reconhecendo seu imensurável valor, o prédio foi tombado pelo Instituto Estadual do Patrimônio Cultural (Inepac) em 2002.
                            </p>
                            <p>
                                Duas décadas depois, a sua histórica vocação para o acolhimento, a romaria e a busca por aconselhamento espiritual foi reconhecida pela Igreja Católica. No dia 24 de abril de 2022, a antiga Igreja Matriz foi oficialmente elevada à categoria de Santuário Diocesano. Hoje, celebrando mais de dois séculos de história, o Santuário permanece como um monumento vivo à fé dos mártires, ao esforço coletivo dos povos formadores do Brasil e à preservação da memória nacional.
                            </p>
                        </div>

                        <div className="mt-[28px]">
                            <img
                                src={imgMatriz2}
                                alt="Santuário Diocesano de São Fidélis"
                                className="w-full rounded-[10px] shadow-[0_4px_12px_rgba(0,0,0,0.1)] object-cover"
                            />
                        </div>

                        <div className="mt-[30px] rounded-[10px] overflow-hidden border border-marrom-claro/20 shadow-sm">
                            <iframe
                                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3708.43804203303!2d-41.74987148889658!3d-21.64681098007901!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbdb307db6b488f%3A0xdbbd4bcd1b6dfe63!2zU2FudHXDoXJpbyBkZSBTw6NvIEZpZMOpbGlz!5e0!3m2!1spt-BR!2sbr!4v1774067359339!5m2!1spt-BR!2sbr"
                                width="100%"
                                height="360"
                                style={{ border: 0 }}
                                allowFullScreen
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                title="Mapa do Santuário Diocesano de São Fidélis"
                            ></iframe>
                        </div>
                    </article>

                    {/* 9. CARDS DE HORÁRIOS E LOCALIZAÇÃO */}
                    <section className="grid grid-cols-1 md:grid-cols-2 gap-[24px]">
                        <div className="bg-branco p-[30px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-mostarda flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-[4px]">
                            <i className="fa-solid fa-clock text-[38px] text-mostarda mb-[14px]"></i>
                            <h2 className="text-marrom-escuro text-[24px] font-bold mb-[10px]">
                                Horários de Celebração
                            </h2>
                            <p className="text-cinza-escuro text-[16px] mb-[18px] leading-relaxed">
                                Confira os horários atualizados de missas, confissões, adoração ao Santíssimo e atendimento da secretaria.
                            </p>
                            <Link
                                to="/horarios"
                                className="mt-auto px-[22px] py-[11px] rounded-[8px] bg-mostarda/20 border border-mostarda/40 text-marrom-escuro font-bold text-[15px] hover:bg-mostarda hover:text-marrom-escuro transition-colors"
                            >
                                Ver quadro semanal completo →
                            </Link>
                        </div>

                        <div className="bg-branco p-[30px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-mostarda flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-[4px]">
                            <i className="fa-solid fa-location-dot text-[38px] text-mostarda mb-[14px]"></i>
                            <h2 className="text-marrom-escuro text-[24px] font-bold mb-[10px]">
                                Onde Estamos
                            </h2>
                            <p className="text-cinza-escuro text-[16px] mb-[16px]">
                                Venha nos visitar e viver um momento de oração e graça no Santuário!
                            </p>
                            <p className="mt-auto text-marrom-escuro font-bold text-[16px] bg-branco-amarelado py-[11px] px-[20px] rounded-[8px] w-full border border-marrom-claro/20">
                                Praça Guilherme Tito de Azevedo, s/n - Centro, São Fidélis - RJ
                            </p>
                        </div>
                    </section>

                    {/* 10. ORAÇÃO FINAL E ATALHOS */}
                    <section className="bg-branco p-[30px] md:p-[40px] rounded-[12px] shadow-[0_4px_12px_rgba(0,0,0,0.05)] border-t-[4px] border-marrom-claro text-center">
                        <p className="text-marrom-escuro text-[22px] md:text-[26px] font-bold italic font-serif leading-relaxed mb-[8px]">
                            “São Fidélis de Sigmaringa, mártir da fé e advogado dos pobres, rogai por nós!”
                        </p>
                        <p className="text-cinza-escuro text-[14px] mb-[26px]">
                            Continue conhecendo a vida da nossa paróquia:
                        </p>

                        <div className="flex flex-wrap items-center justify-center gap-[12px]">
                            <Link
                                to="/horarios"
                                className="px-[18px] py-[10px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] hover:bg-marrom-claro transition-colors inline-flex items-center gap-[8px]"
                            >
                                <i className="fa-regular fa-clock"></i>
                                Horários
                            </Link>
                            <Link
                                to="/eventos"
                                className="px-[18px] py-[10px] rounded-[8px] bg-marrom-escuro text-branco font-bold text-[14px] hover:bg-marrom-claro transition-colors inline-flex items-center gap-[8px]"
                            >
                                <i className="fa-regular fa-calendar-days"></i>
                                Eventos
                            </Link>
                            <Link
                                to="/padres"
                                className="px-[18px] py-[10px] rounded-[8px] bg-mostarda/30 text-marrom-escuro border border-mostarda/50 font-bold text-[14px] hover:bg-mostarda transition-colors inline-flex items-center gap-[8px]"
                            >
                                <i className="fa-solid fa-user-tie"></i>
                                Padres
                            </Link>
                            <Link
                                to="/intencoes"
                                className="px-[18px] py-[10px] rounded-[8px] bg-mostarda/30 text-marrom-escuro border border-mostarda/50 font-bold text-[14px] hover:bg-mostarda transition-colors inline-flex items-center gap-[8px]"
                            >
                                <i className="fa-solid fa-hands-praying"></i>
                                Intenções
                            </Link>
                        </div>
                    </section>
                </section>
            </main>

            <Footer />
        </>
    );
}
