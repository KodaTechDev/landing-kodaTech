import { Reveal } from "@/components/Reveal";
import { MessageCircle, Bot, Cog, Layers, Globe, Smartphone, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const solutions = [
  {
    icon: MessageCircle,
    title: "Automatización de WhatsApp",
    result: "Vende sin esperar respuesta",
    description: "Respuestas, catálogo y pedidos automáticos con IA, conectados a tu inventario y tus pagos.",
  },
  {
    icon: Bot,
    title: "Agentes de IA para empresas",
    result: "IA que trabaja en tu operación",
    description: "Agentes de IA que trabajan dentro de tus procesos, con el contexto de tu negocio, no por separado.",
  },
  {
    icon: Cog,
    title: "Automatización de procesos",
    result: "Menos horas en tareas manuales",
    description: "Reemplazamos tareas manuales repetitivas por flujos automáticos. Tu equipo deja de copiar datos entre sistemas y se enfoca en crecer el negocio.",
  },
  {
    icon: Layers,
    title: "Sistemas administrativos e inventario",
    result: "Todo conectado, datos en tiempo real",
    description: "Herramientas que unifican tus procesos internos: inventario, pedidos, facturación, reportes. Un sistema, cero silos.",
  },
  {
    icon: Globe,
    title: "Plataformas web y portales de clientes",
    result: "Control total de tu operación",
    description: "Sistemas web construidos alrededor de cómo tu negocio realmente funciona, con dashboards, reportes y gestión en un solo lugar. Tus clientes consultan, piden y dan seguimiento por su cuenta.",
  },
  {
    icon: Smartphone,
    title: "Aplicaciones móviles",
    result: "Tu negocio en el bolsillo",
    description: "Apps para que tu equipo y clientes interactúen con tus servicios desde cualquier lugar, sin depender de WhatsApp.",
  },
];

/** `contactHref`: destino del botón (en otras páginas, "/#contact"). */
const Solutions = ({ contactHref = "#contact" }: { contactHref?: string }) => {
  return (
    <section id="solutions" className="py-20 md:py-28 bg-section-alt">
      <div className="container mx-auto px-6">
        <Reveal
          as="div"
          y={20}
          duration={0.7}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <span className="text-[0.8125rem] font-semibold tracking-widest uppercase text-koda-cyan">Nuestros servicios</span>
          <h2 className="mt-3 text-3xl md:text-[2.625rem] font-extrabold tracking-tight text-foreground leading-tight text-balance">
            Software que resuelve problemas reales de tu negocio
          </h2>
          <p className="mt-4 text-muted-foreground text-[1.0625rem] md:text-lg leading-relaxed">
            No vendemos tecnología por venderla. Cada solución está diseñada para generar un impacto medible en tu operación.
          </p>
        </Reveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {solutions.map((s, i) => (
            <Reveal
              key={s.title}
              as="div"
              y={20}
              delay={0.1 + i * 0.1}
              duration={0.6}
              className="group relative p-6 rounded-2xl bg-card border border-slate-200/90 hover:border-slate-300 hover:shadow-md transition-[border-color,box-shadow] duration-300"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center group-hover:bg-primary/12 transition-colors shrink-0">
                  <s.icon className="text-primary" size={19} />
                </div>
                <span className="text-[0.8125rem] sm:text-sm font-semibold text-koda-cyan tracking-wide uppercase leading-snug">{s.result}</span>
              </div>
              <h3 className="text-[1.0625rem] font-bold text-foreground mb-2">{s.title}</h3>
              <p className="text-muted-foreground leading-relaxed text-[0.9375rem] md:text-base">{s.description}</p>
            </Reveal>
          ))}
        </div>

        <Reveal
          as="div"
          delay={0.3}
          duration={0.7}
          className="mt-12 text-center"
        >
          <Button
            asChild
            size="lg"
            className="h-12 px-8 gap-2 font-semibold bg-accent hover:bg-accent/90 text-white shadow-lg shadow-accent/20 hover:translate-y-[-1px] transition-all duration-200"
          >
            <a href={contactHref} data-cta="agendar-consulta" data-cta-location="servicios">
              Quiero automatizar mi operación <ArrowRight size={16} />
            </a>
          </Button>
        </Reveal>
      </div>
    </section>
  );
};

export default Solutions;
