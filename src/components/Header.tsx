import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import logo from '../assets/logo.png';

const LINK_DESKTOP_BASE =
    'text-[15px] xl:text-[16px] font-medium transition-all duration-300 py-[5px] whitespace-nowrap hover:[text-shadow:0px_4px_12px_rgba(255,255,255,0.6)]';

export default function Header() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const scrollTimeoutRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (scrollTimeoutRef.current !== null) {
                window.clearTimeout(scrollTimeoutRef.current);
            }
        };
    }, []);

    const toggleMenu = () => {
        setIsMenuOpen((aberto) => !aberto);
    };

    const handleScrollToSection = (sectionId: string) => {
        setIsMenuOpen(false);
        if (scrollTimeoutRef.current !== null) {
            window.clearTimeout(scrollTimeoutRef.current);
        }
        scrollTimeoutRef.current = window.setTimeout(() => {
            const element = document.getElementById(sectionId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
            }
        }, 120);
    };

    const classeNavDesktop = ({ isActive }: { isActive: boolean }) =>
        `${LINK_DESKTOP_BASE} ${isActive ? 'text-mostarda' : 'text-white'}`;

    const classeNavMobile = ({ isActive }: { isActive: boolean }) =>
        `text-[18px] font-medium ${isActive ? 'text-mostarda' : 'text-white'}`;

    return (
        <header className="bg-[#331905] text-white p-0 sticky top-0 z-[1000] w-full shadow-md">
            <div className="max-w-[1400px] h-[92px] mx-auto px-5 grid grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_auto] items-center gap-4">
                {/* 1. Logo */}
                <div className="flex items-center justify-self-start">
                    <Link to="/" onClick={() => setIsMenuOpen(false)}>
                        <img
                            src={logo}
                            alt="Logo Paróquia São Fidélis"
                            className="h-[72px] w-auto rounded-full bg-white"
                        />
                    </Link>
                </div>

                {/* 2. Menu Central (Desktop >= 1024px evita estouro em tablets) */}
                <nav
                    aria-label="Navegação principal"
                    className="hidden lg:flex items-center justify-self-center"
                >
                    <ul className="list-none flex items-center gap-[18px] xl:gap-[26px] m-0 p-0">
                        <li><NavLink to="/" end className={classeNavDesktop}>Home</NavLink></li>
                        <li><Link to="/" onClick={() => handleScrollToSection('comunidades')} className={`${LINK_DESKTOP_BASE} text-white`}>Nossas Igrejas</Link></li>
                        <li><Link to="/" onClick={() => handleScrollToSection('dizimo')} className={`${LINK_DESKTOP_BASE} text-white`}>Dízimo</Link></li>
                        <li><NavLink to="/servicos" className={classeNavDesktop}>Serviços</NavLink></li>
                        <li><NavLink to="/horarios" className={classeNavDesktop}>Horários</NavLink></li>
                        <li><NavLink to="/eventos" className={classeNavDesktop}>Eventos</NavLink></li>
                        <li><NavLink to="/padres" className={classeNavDesktop}>Padres</NavLink></li>
                        <li><NavLink to="/artigos" className={classeNavDesktop}>Artigos</NavLink></li>
                        <li><NavLink to="/intencoes" className={classeNavDesktop}>Intenções</NavLink></li>
                        <li><NavLink to="/contatos" className={classeNavDesktop}>Contato</NavLink></li>
                    </ul>
                </nav>

                {/* 3. Redes Sociais */}
                <div className="hidden lg:flex items-center gap-[15px] justify-self-end">
                    <a href="https://www.facebook.com/paroquiasantuariosaofidelis/" target="_blank" rel="noopener noreferrer" aria-label="Facebook da Paróquia" className="text-[20px] text-white transition-all duration-300 hover:[text-shadow:0px_4px_12px_rgba(255,255,255,0.6)]"><i className="fa-brands fa-facebook-f"></i></a>
                    <a href="https://www.instagram.com/paroquiasantuariosaofidelis/" target="_blank" rel="noopener noreferrer" aria-label="Instagram da Paróquia" className="text-[20px] text-white transition-all duration-300 hover:[text-shadow:0px_4px_12px_rgba(255,255,255,0.6)]"><i className="fa-brands fa-instagram"></i></a>
                    <a href="https://www.youtube.com/@ParoquiaSantuarioSaoFidelis" target="_blank" rel="noopener noreferrer" aria-label="YouTube da Paróquia" className="text-[20px] text-white transition-all duration-300 hover:[text-shadow:0px_4px_12px_rgba(255,255,255,0.6)]"><i className="fa-brands fa-youtube"></i></a>
                </div>

                {/* 4. Botão Mobile */}
                <button
                    type="button"
                    aria-label={isMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
                    aria-expanded={isMenuOpen}
                    onClick={toggleMenu}
                    className="lg:hidden text-[24px] cursor-pointer justify-self-end p-2 text-white"
                >
                    <i className={`fa-solid ${isMenuOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
                </button>
            </div>

            {/* 5. MENU MOBILE DROPDOWN */}
            <div
                className={`lg:hidden w-full bg-[#331905] border-t border-[#A48267] overflow-hidden transition-all duration-300 ease-in-out ${
                    isMenuOpen ? 'max-h-[700px] py-5' : 'max-h-0'
                }`}
            >
                <ul className="flex flex-col items-center gap-4 m-0 p-0 list-none">
                    <li><NavLink to="/" end onClick={() => setIsMenuOpen(false)} className={classeNavMobile}>Home</NavLink></li>
                    <li><Link to="/" onClick={() => handleScrollToSection('comunidades')} className="text-[18px] font-medium text-white">Nossas Igrejas</Link></li>
                    <li><Link to="/" onClick={() => handleScrollToSection('dizimo')} className="text-[18px] font-medium text-white">Dízimo</Link></li>
                    <li><NavLink to="/servicos" onClick={() => setIsMenuOpen(false)} className={classeNavMobile}>Serviços</NavLink></li>
                    <li><NavLink to="/horarios" onClick={() => setIsMenuOpen(false)} className={classeNavMobile}>Horários</NavLink></li>
                    <li><NavLink to="/eventos" onClick={() => setIsMenuOpen(false)} className={classeNavMobile}>Eventos</NavLink></li>
                    <li><NavLink to="/padres" onClick={() => setIsMenuOpen(false)} className={classeNavMobile}>Padres</NavLink></li>
                    <li><NavLink to="/artigos" onClick={() => setIsMenuOpen(false)} className={classeNavMobile}>Artigos</NavLink></li>
                    <li><NavLink to="/intencoes" onClick={() => setIsMenuOpen(false)} className={classeNavMobile}>Intenções</NavLink></li>
                    <li><NavLink to="/contatos" onClick={() => setIsMenuOpen(false)} className={classeNavMobile}>Contato</NavLink></li>

                    <li className="flex gap-[20px] mt-2 pt-4 border-t border-[#A48267] w-[60%] justify-center">
                        <a href="https://www.facebook.com/paroquiasantuariosaofidelis/" target="_blank" rel="noopener noreferrer" aria-label="Facebook da Paróquia" className="text-[22px] text-white"><i className="fa-brands fa-facebook-f"></i></a>
                        <a href="https://www.instagram.com/paroquiasantuariosaofidelis/" target="_blank" rel="noopener noreferrer" aria-label="Instagram da Paróquia" className="text-[22px] text-white"><i className="fa-brands fa-instagram"></i></a>
                        <a href="https://www.youtube.com/@ParoquiaSantuarioSaoFidelis" target="_blank" rel="noopener noreferrer" aria-label="YouTube da Paróquia" className="text-[22px] text-white"><i className="fa-brands fa-youtube"></i></a>
                    </li>
                </ul>
            </div>
        </header>
    );
}
