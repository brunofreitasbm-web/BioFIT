export interface DeepSeekChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface DeepSeekChatOptions {
  model?: "deepseek-chat";
  temperature?: number;
  max_tokens?: number;
  apiKey?: string;
}

const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";

function resolverChave(chaveInformada?: string): string | null {
  const informada = chaveInformada?.trim();
  return informada || process.env.DEEPSEEK_API_KEY || null;
}

// Chamada comum às duas rotas: valida a chave, posta e converte erro HTTP em exceção.
async function chamarDeepSeek(messages: DeepSeekChatMessage[], options: DeepSeekChatOptions, stream: boolean): Promise<Response> {
  const apiKey = resolverChave(options.apiKey);
  if (!apiKey) {
    throw new Error(
      "Chave da API DeepSeek não configurada. Defina DEEPSEEK_API_KEY no arquivo .env.local ou informe nas configurações do Coach.",
    );
  }

  const response = await fetch(DEEPSEEK_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: options.model ?? "deepseek-chat",
      messages,
      temperature: options.temperature ?? 0.4,
      max_tokens: options.max_tokens ?? 1200,
      stream,
    }),
  });

  if (!response.ok) {
    let erroTexto = "";
    try {
      const errJson = await response.json();
      erroTexto = errJson.error?.message || JSON.stringify(errJson);
    } catch {
      erroTexto = await response.text();
    }
    throw new Error(`Erro na API DeepSeek (${response.status}): ${erroTexto}`);
  }
  return response;
}

// Stream de texto puro: extrai o delta.content de cada evento SSE.
export async function createDeepSeekStream({
  messages,
  options = {},
}: {
  messages: DeepSeekChatMessage[];
  options?: DeepSeekChatOptions;
}): Promise<ReadableStream<Uint8Array>> {
  const response = await chamarDeepSeek(messages, options, true);
  if (!response.body) {
    throw new Error("Resposta da API DeepSeek sem corpo de dados (body).");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith(":")) continue;

            if (trimmed === "data: [DONE]") {
              controller.close();
              return;
            }

            if (trimmed.startsWith("data: ")) {
              try {
                const delta = JSON.parse(trimmed.slice(6)).choices?.[0]?.delta?.content;
                if (delta) controller.enqueue(encoder.encode(delta));
              } catch {
                // Linha JSON incompleta, ignora e segue o buffer
              }
            }
          }
        }

        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });
}

export async function callDeepSeekSync({
  messages,
  options = {},
}: {
  messages: DeepSeekChatMessage[];
  options?: DeepSeekChatOptions;
}): Promise<string> {
  const response = await chamarDeepSeek(messages, options, false);
  const json = await response.json();
  return json.choices?.[0]?.message?.content ?? "";
}
