import { useEffect, useState, type FormEvent } from "react";
import { alterarSenha } from "../../api/auth";

interface ModalAlterarSenhaProps {
    aberto: boolean;
    onFechar: () => void;
    token: string | null;
    onNaoAutorizado: () => void;
}

export default function ModalAlterarSenha({
    aberto,
    onFechar,
    token,
    onNaoAutorizado,
}: ModalAlterarSenhaProps) {
    if (!aberto) return null;

    return (
        <FormularioAlterarSenha
            onFechar={onFechar}
            token={token}
            onNaoAutorizado={onNaoAutorizado}
        />
    );
}

function FormularioAlterarSenha({
    onFechar,
    token,
    onNaoAutorizado,
}: Omit<ModalAlterarSenhaProps, "aberto">) {
    const [senhaAtual, setSenhaAtual] = useState("");
    const [novaSenha, setNovaSenha] = useState("");
    const [confirmarNovaSenha, setConfirmarNovaSenha] = useState("");
    const [mostrarSenhas, setMostrarSenhas] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const [sucesso, setSucesso] = useState<string | null>(null);

    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape" && !salvando) {
                onFechar();
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [salvando, onFechar]);

    useEffect(() => {
        if (!sucesso) return;
        const timer = window.setTimeout(() => {
            onNaoAutorizado();
        }, 1600);
        return () => window.clearTimeout(timer);
    }, [sucesso, onNaoAutorizado]);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setErro(null);
        setSucesso(null);

        if (!senhaAtual) {
            setErro("Informe sua senha atual.");
            return;
        }
        if (novaSenha.length < 8) {
            setErro("A nova senha deve ter pelo menos 8 caracteres.");
            return;
        }
        if (novaSenha.length > 72) {
            setErro("A nova senha pode ter no máximo 72 caracteres.");
            return;
        }
        if (novaSenha === senhaAtual) {
            setErro("A nova senha deve ser diferente da senha atual.");
            return;
        }
        if (novaSenha !== confirmarNovaSenha) {
            setErro("A confirmação da nova senha não confere.");
            return;
        }
        if (!token) {
            onNaoAutorizado();
            return;
        }

        setSalvando(true);
        try {
            await alterarSenha(token, senhaAtual, novaSenha);
            setSenhaAtual("");
            setNovaSenha("");
            setConfirmarNovaSenha("");
            setSucesso("Senha alterada com sucesso! Faça login novamente com a nova senha.");
        } catch (err) {
            const mensagem =
                err instanceof Error ? err.message : "Não foi possível alterar a senha.";
            if (mensagem === "Não autorizado") {
                onNaoAutorizado();
                return;
            }
            setErro(mensagem);
        } finally {
            setSalvando(false);
        }
    }

    const tipoCampo = mostrarSenhas ? "text" : "password";

    return (
        <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-[20px]"
            onClick={() => {
                if (!salvando) onFechar();
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-alterar-senha"
        >
            <div
                className="w-full max-w-[460px] bg-branco rounded-[12px] shadow-[0_12px_32px_rgba(0,0,0,0.2)] border-t-[5px] border-mostarda p-[26px] md:p-[32px]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-[12px] mb-[20px]">
                    <div>
                        <h2
                            id="titulo-modal-alterar-senha"
                            className="text-marrom-escuro text-[22px] font-bold flex items-center gap-[9px]"
                        >
                            <i className="fa-solid fa-key text-mostarda text-[18px]"></i>
                            Alterar senha
                        </h2>
                        <p className="text-cinza-escuro text-[14px] mt-[4px]">
                            Informe sua senha atual e escolha uma nova senha com pelo menos 8 caracteres.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onFechar}
                        disabled={salvando}
                        aria-label="Fechar"
                        className="text-cinza-escuro/70 hover:text-marrom-escuro text-[20px] leading-none p-[4px] cursor-pointer disabled:opacity-50"
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
                    <label className="flex flex-col gap-[6px]">
                        <span className="text-marrom-escuro font-bold text-[14px]">
                            Senha atual
                        </span>
                        <input
                            type={tipoCampo}
                            value={senhaAtual}
                            onChange={(e) => setSenhaAtual(e.target.value)}
                            autoComplete="current-password"
                            required
                            disabled={salvando || Boolean(sucesso)}
                            placeholder="••••••••"
                            className="w-full px-[14px] py-[11px] rounded-[8px] border border-cinza-escuro/20 bg-branco-amarelado/30 focus:outline-none focus:border-mostarda focus:ring-2 focus:ring-mostarda/20 transition-all text-marrom-escuro placeholder:text-cinza-escuro/50 disabled:opacity-60"
                        />
                    </label>

                    <label className="flex flex-col gap-[6px]">
                        <span className="text-marrom-escuro font-bold text-[14px]">
                            Nova senha
                        </span>
                        <input
                            type={tipoCampo}
                            value={novaSenha}
                            onChange={(e) => setNovaSenha(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
                            required
                            disabled={salvando || Boolean(sucesso)}
                            placeholder="Mínimo de 8 caracteres"
                            className="w-full px-[14px] py-[11px] rounded-[8px] border border-cinza-escuro/20 bg-branco-amarelado/30 focus:outline-none focus:border-mostarda focus:ring-2 focus:ring-mostarda/20 transition-all text-marrom-escuro placeholder:text-cinza-escuro/50 disabled:opacity-60"
                        />
                    </label>

                    <label className="flex flex-col gap-[6px]">
                        <span className="text-marrom-escuro font-bold text-[14px]">
                            Confirmar nova senha
                        </span>
                        <input
                            type={tipoCampo}
                            value={confirmarNovaSenha}
                            onChange={(e) => setConfirmarNovaSenha(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
                            required
                            disabled={salvando || Boolean(sucesso)}
                            placeholder="Repita a nova senha"
                            className="w-full px-[14px] py-[11px] rounded-[8px] border border-cinza-escuro/20 bg-branco-amarelado/30 focus:outline-none focus:border-mostarda focus:ring-2 focus:ring-mostarda/20 transition-all text-marrom-escuro placeholder:text-cinza-escuro/50 disabled:opacity-60"
                        />
                    </label>

                    <label className="inline-flex items-center gap-[8px] text-[13px] text-cinza-escuro cursor-pointer select-none w-fit">
                        <input
                            type="checkbox"
                            checked={mostrarSenhas}
                            onChange={(e) => setMostrarSenhas(e.target.checked)}
                            disabled={salvando}
                            className="accent-marrom-escuro"
                        />
                        Mostrar senhas
                    </label>

                    {erro && (
                        <div className="bg-red-50 border-l-[4px] border-red-500 text-red-700 p-[12px] rounded-[5px] text-[14px] flex items-center gap-[10px]">
                            <i className="fa-solid fa-circle-exclamation flex-shrink-0"></i>
                            <p>{erro}</p>
                        </div>
                    )}

                    {sucesso && (
                        <div className="bg-green-50 border-l-[4px] border-green-600 text-green-800 p-[12px] rounded-[5px] text-[14px] flex items-center gap-[10px]">
                            <i className="fa-solid fa-circle-check flex-shrink-0"></i>
                            <p>{sucesso}</p>
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-[10px] pt-[8px]">
                        <button
                            type="button"
                            onClick={onFechar}
                            disabled={salvando}
                            className="px-[16px] py-[10px] rounded-[8px] border border-cinza-escuro/25 text-marrom-escuro text-[14px] font-bold hover:bg-branco-amarelado transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {sucesso ? "Fechar" : "Cancelar"}
                        </button>
                        {!sucesso && (
                            <button
                                type="submit"
                                disabled={salvando}
                                className="px-[18px] py-[10px] rounded-[8px] bg-marrom-escuro text-branco text-[14px] font-bold hover:bg-marrom-claro transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-[8px]"
                            >
                                {salvando ? (
                                    <>
                                        <i className="fa-solid fa-spinner animate-spin"></i>
                                        Salvando...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa-solid fa-check"></i>
                                        Salvar nova senha
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
