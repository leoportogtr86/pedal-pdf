# PedalPDF — especificação técnica e de produto

Pesquisa: 01/12/2026. Nome provisório. Aplicação web local-first para leitura de partituras, cifras e PDFs com controle por pedais MIDI. Público: músicos, estudantes e profissionais que precisam navegar sem usar as mãos.

## 1. Objetivos e limites
- Abrir arquivos locais sem upload, navegar por páginas com footswitches, teclado, mouse e toque.
- Priorizar Chrome/Edge desktop (Windows, macOS, Linux); verificar Firefox e permissões. Safari/iOS não possuem suporte Web MIDI nativo geral; oferecer teclado e visualizador, não prometer USB MIDI nesses ambientes.
- USB com cabo de dados é a primeira opção. BLE MIDI apenas se o sistema expuser uma porta MIDI ao navegador; pareamento e drivers são externos ao aplicativo. PWA não elimina limitações do navegador.
- Sem servidor, login, telemetria, modificação de firmware ou envio de MIDI no MVP. Não alterar timbres automaticamente.

## 2. Pesquisa e decisões de stack
| Camada | Escolha | Justificativa |
|---|---|---|
| Runtime de desenvolvimento | Node LTS compatível com todas as dependências, npm | Apenas desenvolvimento/build; verificar engines e fixar versão em .nvmrc |
| Interface | React + TypeScript strict + Vite | SPA estática e modular, menor complexidade que SSR |
| PDF | pdfjs-dist (Mozilla PDF.js) | Renderização própria em canvas, worker separado, controle determinístico da página |
| MIDI | Web MIDI API nativa | Recepção direta, sem abstração externa obrigatória |
| Estado | Zustand | Estado serializável de UI e navegação; não guardar objetos de hardware no store |
| Estilo | Tailwind CSS + lucide-react | Interface responsiva e ícones |
| Persistência | IndexedDB/Dexie | Perfis, documentos Blob e biblioteca; introduzir biblioteca após MVP |
| Offline | vite-plugin-pwa / Workbox | Cache de app shell e assets, após MVP |
| Testes | Vitest, Testing Library, Playwright | Domínio, integração e E2E com dispositivos simulados |
| Qualidade | ESLint, Prettier, npm lockfile | Reprodutibilidade |

Usar versões estáveis compatíveis verificadas no momento da implementação, sem inventar números. Não usar iframe do leitor PDF nativo: seu estado não é controlável de forma confiável. WebMIDI.js é alternativa, não requisito. Next.js, backend e Electron são desnecessários nesta etapa. Vite serve localhost para desenvolvimento; produção exige HTTPS. Se usar WSL, abrir o navegador no Windows e deixar que o sistema host reconheça o MIDI.

## 3. Compatibilidade e investigação de hardware
| Dispositivo | Evidência | Situação |
|---|---|---|
| Cube Baby | Editor oficial e projetos comunitários de USB MIDI/protocolo proprietário | Não confirmado que A/B/C emitam eventos espontâneos |
| Blackbox | USB/BLE MIDI e comunicação SysEx documentada pela comunidade | Recepção de PC/CC não prova transmissão; validar versão e modo |
| MK-300 | USB MIDI e documentação de mapeamento; fonte secundária relata envio PC/CC | Validar cada footswitch e modo; não assumir códigos |
| Chocolate/Plus | Controlador MIDI dedicado | Candidato de referência, ainda precisa de teste físico |
| Controladores genéricos | Note On/Off, CC e PC padronizados | Compatíveis se sistema expuser porta de entrada e eventos adequados |

Teste físico P0 para cada dispositivo: anotar modelo, revisão, firmware, SO, navegador e transporte. Fechar editor oficial/DAW se houver conflito; conectar cabo de dados; verificar porta de entrada, autorização e eventos. Pressionar A/B/C ou FS1–FS4 individualmente 10 vezes, repetindo o mesmo botão, soltar, manter pressionado, alternar modos, testar desconexão/reconexão. Registrar bytes hexadecimais, canal, tipo, timestamps e mudanças de preset. Testar se o pedal altera o som durante a navegação. Se nenhum evento espontâneo, marcar não confirmado/incompatível no modo testado; não declarar sucesso por haver porta MIDI. Não fazer downgrade nem gravar firmware. Investigar leitura passiva SysEx somente em fase futura e com consentimento; polling de estado só se protocolo de leitura estiver validado, sem escritas e sem prometer detecção de presses que não alterem estado. Caso impossível, recomendar controlador MIDI dedicado ou HID teclado. Não inventar mapas de fabricante.

## 4. Arquitetura
```mermaid
flowchart TD
  W[Web MIDI] --> N[Normalizador]
  S[Simulador] --> N
  N --> M[MIDI Learn e matcher]
  M --> A[Dispatcher de ações]
  K[Teclado e UI] --> A
  A --> V[Estado do leitor]
  V --> P[PDF.js worker e canvas]
  A --> L[Biblioteca e setlists - fase 2]
  M --> D[Persistência local]
```

Separar domínio puro, infraestrutura, casos de uso e UI. Não introduzir classes ou DI framework sem necessidade.
```
src/
  app/                 # composição e providers
  domain/midi/         # tipos, parser, regras de matching e debounce
  domain/viewer/       # ações e limites de navegação
  application/         # dispatcher, learn, lifecycle
  infrastructure/midi/ # WebMidiAdapter, SimulatorAdapter
  infrastructure/pdf/  # PdfJsEngine, worker setup
  infrastructure/storage/ # perfis e repositórios Dexie
  features/viewer/     # canvas, toolbar, modo palco
  features/midi/       # dispositivos, learn, monitor
  features/library/    # fase 2
  shared/              # componentes acessíveis
  tests/
e2e/
docs/hardware/
```

## 5. Contratos de entrada e ação
```ts
type Action = 'NEXT_PAGE' | 'PREVIOUS_PAGE' | 'FIRST_PAGE' | 'LAST_PAGE'
  | 'SCROLL_UP' | 'SCROLL_DOWN' | 'TOGGLE_STAGE_MODE' | 'ZOOM_IN' | 'ZOOM_OUT';
type MidiKind = 'noteOn' | 'noteOff' | 'cc' | 'pc';
interface MidiEvent {
  portId: string; timestamp: number; kind: MidiKind;
  channel: number; number: number; value?: number; raw: readonly number[];
}
interface InputAdapter {
  start(): Promise<void>;
  subscribe(fn: (event: MidiEvent) => void): () => void;
  stop(): void;
}
interface Mapping {
  id: string; portId: string; channel: number | 'any';
  kind: MidiKind; number: number; action: Action;
  trigger: 'any' | 'exact' | 'rising' | 'falling' | 'toggle';
  value?: number; threshold?: number; debounceMs: number;
}
```
Canal interno 0–15, UI 1–16; dados 0–127. PC tem dois bytes e number é programa; CC tem três; Note On velocity zero equivale a Note Off. Validar tamanho e status; ignorar clock, active sensing, pitch bend e SysEx no matcher MVP. Usar timestamp monotônico, debounce por binding, padrão sugerido 100 ms ajustável de 0 a 500. Não deduplicar permanentemente PC repetido. Em modo rising, disparar só na transição para cima do limiar, rearmar ao receber valor baixo; estado inicial conhecido por política documentada. Toggle: disparar em cada mudança válida, não confundir com press/release. Oferecer exact e any para CC que não envia release, com aviso. Note On por padrão ignora Note Off. Tratar conflito de mapeamentos determinísticamente: impedir duplicata ou exigir resolução. Não executar ação durante learn. Resetar estado de triggers após reconexão e alterações de perfil.

Exemplos de bytes sintéticos, não são códigos das pedaleiras: B0 14 7F = CC20 canal 1 valor127; B0 14 00 = release; C0 05 = PC5 canal1; 90 3C 64 = Note On 60; 90 3C 00 = Note Off equivalente.

## 6. MIDI Learn e monitor
1. Clicar Conectar MIDI, verificar secure context e API, solicitar navigator.requestMIDIAccess({sysex:false}).
2. Enumerar inputs, exibir fabricante/nome, id e estado, selecionar uma ou mais portas explicitamente; abrir porta se necessário.
3. Inscrever handlers midimessage; ouvir statechange, reenumerar e remover handlers de portas antigas. Não multiplicar listeners em React StrictMode.
4. Escolher ação, clicar Aprender, pressionar pedal. Capturar primeiro evento elegível da porta selecionada; mostrar bytes e tipo, pedir confirmação e permitir ajuste de trigger. Timeout 15 s e cancelar. Não navegar durante captura.
5. Salvar perfil e testar; oferecer apagar/editar/exportar/importar JSON versionado e validado. IDs podem mudar entre sessões; usar fabricante/nome como sugestão, pedir confirmação se ambíguo.
6. Monitor com pausa, limpar, copiar/exportar JSON/CSV, limite de 500 eventos (ring buffer), filtros por dispositivo/canal/tipo, timestamp e HEX; não enviar logs a terceiros.
7. Mensagens claras para API ausente, permissão recusada, porta desconectada, porta sem eventos. Leitor continua funcionando.

## 7. Motor PDF
- File input e drag/drop; aceitar PDF, validar assinatura/parse e exibir erros amigáveis. Limite inicial configurável de 100 MiB, informar usuário.
- Usar getDocument({data: Uint8Array}), worker da mesma versão via Vite (ex.: import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'; validar caminho na versão instalada e configurar GlobalWorkerOptions.workerSrc). Empacotar recursos necessários, sem CDN.
- Obter numPages; páginas 1..N; clamp em todos os comandos; primeira/última sem wrap padrão. Estado atual da página não depende do canvas. Resetar página/scroll ao trocar arquivo. Lidar com PDF protegido via callback onPassword e cancelamento; não persistir senha.
- Canvas em DPR controlado (máx. inicial 2, orçamento de pixels); usar getViewport, ajustar largura/altura e resize observer; suportar rotação e zoom. Evitar renderizar todo documento; cancelar RenderTask anterior e impedir commit atrasado com generation token. Não renderizar concorrente no mesmo canvas. Liberar worker/documento/canvas/URLs ao trocar arquivo.
- Pré-renderizar próxima/anterior em cache pequeno (máximo 3 páginas incluindo atual; limitar memória) após MVP estável. Cache invalidado por zoom/rotação/documento. Medir tempo em PDFs grandes; não prometer latência sem teste.
- Modo página única no MVP; rolagem incremental dentro da página quando zoom exigir. Duas páginas e rolagem contínua virtualizada posteriormente.
- Segurança: manter PDF.js atualizado, não executar ações JavaScript embutidas; não abrir URLs externas automaticamente. Considerar isEvalSupported:false quando compatível. Canvas não é texto acessível: controles acessíveis no MVP, camada textual e seleção em fase 2.

## 8. Interface e uso em palco
Tema escuro neutro, alto contraste; documentos brancos por padrão (não inverter cifras indiscriminadamente). Tela principal com abrir PDF, nome, conexão MIDI, página atual/total, zoom, ajuste à largura/altura, rotação, anterior/próxima, modo palco. Painel lateral com dispositivos, perfis, MIDI Learn e monitor. Em modo palco esconder controles secundários, mostrar indicador discreto de conexão e página. Botões grandes e acessíveis; Esc sai do modo palco; setas/PgUp/PgDn/Space conforme configuração, ignorar atalhos em campos editáveis. Fullscreen API requer ativação de usuário e pode falhar via MIDI; usar TOGGLE_STAGE_MODE em CSS como alternativa e botão explícito para fullscreen nativo. Wake Lock opcional, solicitar após gesto e reativar quando visível, liberar ao sair. Sem promessa de eventos em aba suspensa ou tela bloqueada.

## 9. Biblioteca e offline — fase 2
Dexie schema versionado: documents(id,name,blob,size,pageCount,createdAt,lastOpenedAt,lastPage); profiles(id,name,deviceHint,mappings,schemaVersion); setlists(id,name,entries[],updatedAt); settings(key,value). IDs UUID; entries contêm documentId, título, página inicial e ordem. Transações, migrações, erros de quota, exclusão com confirmação, referências de setlist tratadas explicitamente. Solicitar storage.persist quando apropriado; não prometer que navegador jamais apague dados. Exportar/importar perfis e backup da biblioteca, sem enviar arquivos. Service worker precache do shell, worker PDF, fontes e assets necessários; testar offline após primeira carga online; não cachear PDFs do usuário por HTTP, usar IndexedDB. Atualizações do app só com confirmação fora do modo palco. PWA não concede permissões MIDI extras.

## 10. Roadmap
- P0: spike com PDF de três páginas, monitor e simulador; executar matriz física manual.
- P1 MVP: leitor robusto, ações, adaptador MIDI, learn, perfis persistentes, modo palco, teclado e monitor; tratamento de erros, testes e documentação.
- P2: biblioteca, setlists, próximos/anterior documento, marcadores, PWA offline, recuperação de última página, cache de páginas e backup.
- P3: rolagem automática com controle de velocidade, duplo toque/pressão longa apenas se eventos permitirem, comandos por pedal de expressão com limiares, telas duplas, protocolos proprietários somente após captura reproduzível.
- P4 opcional: saída MIDI para selecionar timbres por música, sempre com confirmação/configuração explícita, proteção contra loop MIDI; eventual bridge local Node ou app desktop se necessário. Bridge não resolve pedal que não transmite informação alguma; autenticar e limitar acesso a loopback, documentar riscos. Fora do MVP.

## 11. Critérios de aceite e testes
- PDF local de 3 páginas abre e navega 1→2→3, nunca 0 ou 4. PDF de uma página e documento inválido tratados.
- MIDI simulado PC repetido com intervalo acima do debounce avança uma página por evento; Note On + Off avança uma vez; CC rising press/release avança uma vez, rearmando; ruído/realtime ignorado; portas/canais diferentes não acionam.
- Learn não navega, permite cancelar, persistir e recarregar mapeamento, detectar conflitos e testar.
- Permissão negada ou API ausente não impede uso do PDF; hotplug não duplica handlers; desmontagem remove listeners; StrictMode testado.
- Troca rápida de página/documento não mostra canvas antigo; zoom/rotação sem perda de estado; cancelar senha funciona.
- Playwright: usar fake InputAdapter injetado no ambiente de teste, sem exigir hardware; não tratar fake como validação real. Fixture PDF criada no projeto e sem direitos de terceiros.
- Medir alvo p95 de despacho lógico abaixo de 50 ms em ambiente de referência; medir renderização separadamente; registrar hardware, tamanho de PDF e resultados reais. Nenhum benchmark inventado.
- Testar build, lint, typecheck, unit e E2E. Verificar navegação por teclado, foco, contraste e mobile responsivo. Teste físico conforme seção 3 registrado como pendente até execução real.

## 12. Comandos e entrega
Scripts npm: dev, build, preview, lint, typecheck, test, test:e2e. README em PT-BR com instalação, conexão, troubleshooting, compatibilidade, limitações, arquitetura, configuração de deploy HTTPS estático e teste físico. Commit lockfile; .gitignore para node_modules, dist, logs e dados. Não versionar PDFs pessoais. Sem dependências de APIs pagas ou chaves.

## 13. Referências consultadas
- MDN Web MIDI API: https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API
- MDN requestMIDIAccess: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/requestMIDIAccess
- W3C Web MIDI: https://www.w3.org/TR/webmidi/
- Chrome permissions: https://developer.chrome.com/blog/web-midi-permission-prompt
- Can I use: https://caniuse.com/midi
- Mozilla PDF.js: https://mozilla.github.io/pdf.js/getting_started/
- PDF.js repo: https://github.com/mozilla/pdf.js
- Vite PWA: https://github.com/vite-pwa/vite-plugin-pwa
- M-VAVE downloads oficiais: https://www.m-vave.com/download
- MK-300 oficial: https://www.m-vave.com/product?id=mk-300
- Cube Baby oficial: https://www.cuvave.com/product?id=cube-baby
- Cube Baby editor comunitário: https://github.com/MrGariZack/cubecontrol-app
- Blackbox protocolo comunitário: https://github.com/jvsobrinho/mvave-blackbox-ble/blob/main/docs/usb_sysex_protocol.md
- MK-300 protocolo comunitário: https://github.com/jpfaria/mvave/blob/main/docs/protocol.md
- MK-300 fonte secundária: https://www.cuvave.com.br/blog/m-vave-mk-300-review

Fontes comunitárias são indícios, não certificação de compatibilidade. Nenhuma pedaleira foi testada fisicamente nesta pesquisa.
