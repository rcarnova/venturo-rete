"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TASTIERA = "Puoi sempre usare il microfono della tastiera.";

const ERRORI: Record<string, string> = {
  "not-allowed": `Il microfono è bloccato: consentilo nelle impostazioni del browser per questo sito. ${TASTIERA}`,
  "service-not-allowed": `Qui il browser non può trascrivere la voce: su iPhone e Mac serve Siri attiva. ${TASTIERA}`,
  "audio-capture": `Non trovo un microfono. ${TASTIERA}`,
  "no-speech": "Non ho sentito niente. Tocca Parla e riprova.",
  network: `La trascrizione del browser non risponde. ${TASTIERA}`,
};

/** Unisce i pezzi riconosciuti. Chrome su Android ripete ogni volta la frase dall'inizio: vale l'ultima versione. */
function unisci(pezzi: string[], ripete: boolean): string {
  const buoni: string[] = [];
  for (const pezzo of pezzi.map((p) => p.trim()).filter(Boolean)) {
    const prima = buoni[buoni.length - 1];
    if (ripete && prima && pezzo.toLowerCase().startsWith(prima.toLowerCase())) buoni.pop();
    buoni.push(pezzo);
  }
  return buoni.join(" ");
}

/** Trascrive la voce con il riconoscimento del browser: nessun audio passa dal nostro server. */
export function useMicrofono(onTesto: (testo: string) => void) {
  const [disponibile, setDisponibile] = useState(false);
  const [ascolto, setAscolto] = useState(false);
  const [avviso, setAvviso] = useState("");
  const sessione = useRef<any>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  /** Chiude subito: quello che arriva dopo da questa sessione viene ignorato. */
  const chiudi = useCallback(() => {
    clearTimeout(timer.current);
    const r = sessione.current;
    sessione.current = null;
    setAscolto(false);
    if (r) {
      try {
        r.abort();
      } catch {}
    }
  }, []);

  useEffect(() => {
    const w = window as any;
    // Aperta come icona dalla Home dell'iPhone, WebKit espone l'API ma non trascrive (bug 225298).
    const iconaIphone = (navigator as any).standalone === true;
    setDisponibile(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition) && !iconaIphone);
    const nascosta = () => document.hidden && chiudi();
    document.addEventListener("visibilitychange", nascosta);
    return () => {
      document.removeEventListener("visibilitychange", nascosta);
      chiudi();
    };
  }, [chiudi]);

  /** Va chiamata direttamente dal tocco: Safari non avvia il microfono altrimenti. */
  function parla(prima: string) {
    chiudi();
    setAvviso("");
    const w = window as any;
    // Safari è inaffidabile se si riusa la stessa sessione: se ne crea una per tocco.
    const r = new (w.SpeechRecognition ?? w.webkitSpeechRecognition)();
    const base = prima.trimEnd();
    const android = /Android/i.test(navigator.userAgent);
    r.lang = "it-IT";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e: any) => {
      if (sessione.current !== r) return;
      clearTimeout(timer.current);
      setAvviso("");
      // Safari a volte non segna mai un risultato come definitivo: si tiene sempre l'ultimo testo.
      const detto = unisci(Array.from(e.results as any[], (x) => x[0].transcript), android);
      if (detto) onTesto(base ? `${base} ${detto}` : detto);
    };
    r.onerror = (e: any) => {
      if (sessione.current !== r || e.error === "aborted") return;
      setAvviso(ERRORI[e.error] ?? `Non riesco ad ascoltare. ${TASTIERA}`);
    };
    r.onend = () => {
      if (sessione.current === r) chiudi();
    };
    sessione.current = r;
    try {
      r.start();
      setAscolto(true);
      timer.current = setTimeout(() => setAvviso(`Non sento ancora niente. ${TASTIERA}`), 8000);
    } catch {
      chiudi();
      setAvviso(`Non riesco ad ascoltare. ${TASTIERA}`);
    }
  }

  /** Smette di ascoltare e aspetta un attimo le ultime parole; Safari a volte non avvisa di aver finito. */
  function ferma() {
    clearTimeout(timer.current);
    setAvviso("");
    try {
      sessione.current?.stop();
    } catch {}
    timer.current = setTimeout(chiudi, 1500);
  }

  return { disponibile, ascolto, avviso, parla, ferma, chiudi };
}
