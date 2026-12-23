import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { data, oggiInItalia } from "./rete";
import { STATI, type Bozza, type Scheda } from "./rete-tipi";

const Risposta = z.object({
  aggiornamenti: z.array(
    z.object({
      persona: z.string().describe("Il nome della persona come detto nel racconto"),
      schede: z
        .array(z.number().int())
        .describe("Numeri delle schede che possono corrispondere, la più probabile per prima. Vuoto se nessuna."),
      data_contatto: z
        .string()
        .nullable()
        .describe("YYYY-MM-DD del contatto avvenuto, null se non c'è stato un contatto"),
      stato: z.enum(STATI).nullable(),
      prossimo_passo: z.string().nullable(),
      data_prossimo_passo: z.string().nullable().describe("YYYY-MM-DD, solo se il racconto indica una data"),
      nota: z.string().nullable().describe("Al massimo 1800 caratteri"),
    })
  ),
});

const ISTRUZIONI = `Trasformi i racconti veloci dei soci di Venturo, fatti dopo una call o un incontro, in aggiornamenti per le schede della loro rete di contatti. Un socio rivede ogni aggiornamento prima che venga salvato.

Il racconto è quasi sempre dettato al telefono: i nomi di persone e aziende possono essere trascritti male, la punteggiatura può mancare.

Crea un solo aggiornamento per ogni persona della rete di cui il racconto dà notizie. Se il racconto non riguarda nessuna persona, restituisci una lista vuota.

Scheda: cerca nell'elenco per nome e azienda, tollerando errori di trascrizione, nomi parziali e soprannomi. Se il racconto indica chiaramente una sola persona, dai un solo numero. Se più schede sono plausibili (per esempio due persone con lo stesso nome e nessuna azienda citata), dalle tutte, fino a quattro. Se nessuna corrisponde, lascia la lista vuota: non scegliere una scheda vaga.

Data del contatto: il giorno in cui si sono sentiti o visti. Se il contatto è raccontato come appena avvenuto senza una data, è oggi. Un appuntamento futuro non è un contatto avvenuto.

Stato: indicalo solo se il racconto lo rende chiaro. Se lo stato attuale è "Proposta inviata" o "Opportunità in corso", una semplice call non lo cambia: serve che il racconto dica che la situazione è cambiata.

Prossimo passo: solo se il racconto lo dice, in una frase breve. La data solo se è indicata, anche in forma relativa ("giovedì", "tra due settimane"). Con un'indicazione vaga come "dopo l'Epifania" lascia la data vuota e scrivi l'indicazione nel prossimo passo.

Nota: quello che vale la pena ricordare della conversazione, con le parole del socio, sistemando solo refusi, ripetizioni ed esitazioni del parlato. Non aggiungere interpretazioni, giudizi o dettagli che non ha detto. Non ripetere il prossimo passo.`;

export const raccontoAttivo = () => Boolean(process.env.ANTHROPIC_API_KEY?.trim());

export async function interpretaRacconto(racconto: string, schede: Scheda[]): Promise<Bozza[]> {
  const oggi = oggiInItalia();
  const giorno = new Intl.DateTimeFormat("it-IT", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${oggi}T12:00:00Z`)
  );
  const elenco = schede
    .map((s, i) => `${i + 1}. ${s.nome} | ${s.azienda || "-"} | ${s.stato ?? "-"}`)
    .join("\n");

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY?.trim(), timeout: 45_000, maxRetries: 0 });
  const risposta = await client.beta.messages.parse({
    model: "claude-opus-5-6",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(Risposta) },
    system: `${ISTRUZIONI}\n\nSchede della rete (numero. nome | azienda | stato attuale):\n${elenco}`,
    messages: [{ role: "user", content: `Oggi è ${giorno} ${oggi}.\n\n<racconto>\n${racconto}\n</racconto>` }],
  });
  if (risposta.stop_reason !== "end_turn" || !risposta.parsed_output) {
    throw new Error(`Risposta di Claude non utilizzabile: ${risposta.stop_reason}`);
  }

  return risposta.parsed_output.aggiornamenti.map((a) => ({
    persona: a.persona,
    schede: [...new Set(a.schede)].flatMap((n) => schede[n - 1]?.id ?? []).slice(0, 4),
    contatto: data(a.data_contatto) && a.data_contatto <= oggi ? a.data_contatto : null,
    stato: a.stato,
    prossimoPasso: a.prossimo_passo?.trim() || null,
    entro: data(a.data_prossimo_passo) ? a.data_prossimo_passo : null,
    nota: a.nota?.trim() ?? "",
  }));
}
