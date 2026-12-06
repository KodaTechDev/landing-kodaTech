import type { ReactNode } from "react";
import { Reveal } from "@/components/Reveal";
import { Shield, Clock, CheckCircle2 } from "lucide-react";

/**
 * Sección de contacto (HTML estático). El formulario es una isla aparte (ContactForm)
 * que se pasa como `form` desde la página .astro para que solo él cargue JavaScript.
 */
const Contact = ({ form }: { form: ReactNode }) => {
  return (
    <section id="contact" className="py-20 md:py-28 bg-section-alt">
      <div className="container mx-auto px-6">
        <div className="max-w-4xl mx-auto grid md:grid-cols-5 gap-12 md:gap-16 items-start">
          {/* Left: persuasion column */}
          <Reveal
            as="div"
            y={20}
            duration={0.7}
            className="md:col-span-2"
          >
            <span className="text-[0.8125rem] font-semibold tracking-widest uppercase text-accent">Empieza hoy</span>
            <h2 className="mt-3 text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight text-balance">
              Hablemos de cómo automatizar tu negocio
            </h2>
            <p className="mt-4 text-muted-foreground text-[1.0625rem] leading-relaxed">
              En una consulta de 30 minutos analizamos tu operación y te mostramos qué se puede automatizar primero.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="text-koda-cyan shrink-0 mt-0.5" />
                <p className="text-[0.9375rem] md:text-base text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Diagnóstico gratuito</strong> — Identificamos tus mayores oportunidades de mejora
                </p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="text-koda-cyan shrink-0 mt-0.5" />
                <p className="text-[0.9375rem] md:text-base text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Sin compromiso</strong> — No hay contrato ni obligación. Solo una conversación
                </p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="text-koda-cyan shrink-0 mt-0.5" />
                <p className="text-[0.9375rem] md:text-base text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Respuesta en 24h</strong> — Te contactamos al día siguiente con una propuesta inicial
                </p>
              </div>
            </div>
          </Reveal>

          {/* Right: form */}
          <Reveal
            as="div"
            y={20}
            delay={0.15}
            duration={0.7}
            className="md:col-span-3"
          >
            <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border shadow-sm">
              {form}

              <div className="mt-4 flex items-center justify-center gap-5 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Clock size={14} /> 24h respuesta
                </span>
                <span className="flex items-center gap-1.5">
                  <Shield size={14} /> Sin compromiso
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default Contact;
