import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/toaster";
import { Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

/** Isla de Astro: formulario de contacto (único bloque de la sección que necesita JavaScript). */
const ContactForm = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      company: formData.get("company") as string,
      message: formData.get("message") as string,
    };

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error("Error al enviar");

      // Conversión para Analytics (src/scripts/analytics.ts). Sin datos personales.
      window.dispatchEvent(new Event("kt:lead"));

      toast({
        title: "¡Solicitud recibida!",
        description: "Te contactaremos en menos de 24 horas.",
      });
      (e.target as HTMLFormElement).reset();
    } catch {
      toast({
        title: "Error",
        description: "No se pudo enviar. Intenta de nuevo o escríbenos a contacto@kodatech.dev.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} method="post" action="/api/contact" className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-sm font-semibold">Nombre</Label>
            <Input id="name" name="name" placeholder="Tu nombre" required maxLength={100} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-sm font-semibold">Email</Label>
            <Input id="email" name="email" type="email" placeholder="tu@empresa.com" required maxLength={255} className="h-10" />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="company" className="text-sm font-semibold">Empresa</Label>
          <Input id="company" name="company" placeholder="Nombre de tu empresa" maxLength={100} className="h-10" />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="message" className="text-sm font-semibold">¿Qué proceso quieres mejorar?</Label>
          <Textarea
            id="message"
            name="message"
            placeholder="Ejemplo: Gestiono pedidos por WhatsApp y necesito un sistema para organizarlos y darles seguimiento..."
            required
            maxLength={1000}
            className="min-h-[100px] resize-none"
          />
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full h-12 gap-2 text-[0.938rem] font-semibold bg-accent hover:bg-accent/90 text-white shadow-lg shadow-accent/20 hover:translate-y-[-1px] transition-all duration-200"
          disabled={loading}
        >
          {loading ? "Enviando..." : "Solicitar consulta gratuita"} <Send size={15} />
        </Button>
      </form>
      <Toaster />
    </>
  );
};

export default ContactForm;
