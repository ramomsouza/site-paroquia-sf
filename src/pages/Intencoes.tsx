import { Link } from "react-router-dom";
import Footer from "../components/Footer";
import Header from "../components/Header";

export default function Intencoes() {
    return (
        <>
            <Header />

            <main className="bg-branco-amarelado min-h-screen pb-[80px]">
                
                {/* CABEÇALHO (Hero) */}
                <section className="bg-gradient-to-b from-marrom-escuro to-marrom-claro py-[80px] px-[20px] text-center shadow-md">
                    <h1 className="text-branco text-[36px] md:text-[48px] font-bold mb-[15px] [text-shadow:1px_1px_3px_rgba(0,0,0,0.3)]">
                        Intenções de Missa
                    </h1>
                    <p className="text-branco-amarelado text-[18px] md:text-[22px] max-w-[800px] mx-auto">
                        Coloque as suas intenções no altar do Senhor. Saiba como registrar seus pedidos para as nossas celebrações.
                    </p>
                </section>

                
                <section className="max-w-[800px] mx-auto px-[20px] mt-[60px]">
                    
                    <div className="bg-branco p-[30px] md:p-[40px] rounded-[10px] shadow-[0_5px_15px_rgba(0,0,0,0.1)] border-t-[4px] border-mostarda">
                        
                        <div className="text-center mb-[30px]">
                            <i className="fa-solid fa-scroll text-[40px] text-marrom-claro mb-[15px]"></i>
                            <h2 className="text-marrom-escuro text-[24px] font-bold mb-[10px]">
                                Como Marcar sua Intenção
                            </h2>
                            <p className="text-cinza-escuro text-[16px]">
                                Pedimos que registre as suas intenções com pelo menos <strong className="text-marrom-escuro">24 horas de antecedência</strong> do horário da missa desejada para que a nossa secretaria possa organizar a liturgia.
                            </p>
                        </div>

                        <div className="bg-branco-amarelado border-l-[5px] border-mostarda p-[20px] rounded-[8px] mb-[30px] flex flex-col sm:flex-row items-start gap-[15px] shadow-sm">
                            <i className="fa-solid fa-circle-info text-mostarda text-[24px] mt-[2px] flex-shrink-0"></i>
                            <div>
                                <h3 className="text-marrom-escuro text-[17px] font-bold mb-[5px]">
                                    Atenção: não recebemos intenções pelo WhatsApp
                                </h3>
                                <p className="text-cinza-escuro text-[15px] leading-relaxed">
                                    Para evitar desencontros e garantir que todos os pedidos sejam organizados corretamente na liturgia, o registro das intenções é feito <strong className="text-marrom-escuro">exclusivamente de forma presencial</strong>.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-[20px] mb-[30px]">
                            <div className="bg-branco-amarelado p-[24px] rounded-[8px] border-t-[4px] border-marrom-claro flex flex-col gap-[10px]">
                                <div className="flex items-center gap-[10px] text-marrom-escuro">
                                    <i className="fa-solid fa-church text-marrom-claro text-[22px]"></i>
                                    <h3 className="text-[18px] font-bold">Secretaria Paroquial</h3>
                                </div>
                                <p className="text-cinza-escuro text-[15px] leading-relaxed">
                                    Praça Guilherme Tito de Azevedo, s/n - Centro, São Fidélis - RJ
                                </p>
                                <div className="text-cinza-escuro text-[14px] pt-[8px] border-t border-marrom-claro/20 space-y-[4px]">
                                    <p>
                                        <strong className="text-marrom-claro">Seg a Sex:</strong> 8h às 12h e 14h às 17h
                                    </p>
                                    <p>
                                        <strong className="text-marrom-claro">Sábados:</strong> 8h às 11h30
                                    </p>
                                </div>
                            </div>

                            <div className="bg-branco-amarelado p-[24px] rounded-[8px] border-t-[4px] border-marrom-claro flex flex-col gap-[10px]">
                                <div className="flex items-center gap-[10px] text-marrom-escuro">
                                    <i className="fa-solid fa-hands-praying text-marrom-claro text-[22px]"></i>
                                    <h3 className="text-[18px] font-bold">Antes das Missas</h3>
                                </div>
                                <p className="text-cinza-escuro text-[15px] leading-relaxed">
                                    Você também pode registrar sua intenção presencialmente na Igreja Matriz ou nas capelas, procurando a equipe de acolhida ou a sacristia com antecedência antes do início da celebração.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-[15px] pt-[20px] border-t border-marrom-claro/20">
                            <Link
                                to="/horarios"
                                className="bg-marrom-escuro text-branco py-[12px] px-[24px] rounded-[6px] font-bold text-[15px] transition-colors duration-300 hover:bg-marrom-claro inline-flex items-center gap-[8px]"
                            >
                                <i className="fa-regular fa-clock"></i>
                                Ver horários das missas
                            </Link>
                            <Link
                                to="/contatos"
                                className="bg-mostarda text-marrom-escuro py-[12px] px-[24px] rounded-[6px] font-bold text-[15px] transition-colors duration-300 hover:bg-marrom-claro hover:text-branco inline-flex items-center gap-[8px]"
                            >
                                <i className="fa-solid fa-location-dot"></i>
                                Ver localização da Secretaria
                            </Link>
                        </div>
                    </div>

                </section>
                
            </main>

            <Footer />
        </>
    );
}